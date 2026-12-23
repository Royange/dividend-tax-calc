/**
 * 로냥랩 배당·백테스트용 Yahoo Finance 차트 중계 Worker
 * --------------------------------------------------------------
 * - Cloudflare Workers 대시보드에 "그대로 복사·붙여넣기" 하는 단일 파일 (외부 의존성 없음)
 * - 시세 예: GET https://<worker>.workers.dev/?symbol=SCHD&range=5y&interval=1wk
 * - 시세 응답: { symbol, currency, name, exchange, range, timestamps, closes, adjcloses, dividends }
 * - 검색 예: GET https://<worker>.workers.dev/?search=JE
 * - 검색 응답: { query, results: [{ symbol, name, exchange, type, currency? }] }
 * - Yahoo Finance chart API(v8/finance/chart)와 종목 검색 API(v1/finance/search)를 중계하며 결과를 1시간 캐시합니다.
 *
 * 쿼리 파라미터
 *   symbol   : 영문·숫자·점(.)·하이픈(-)·캐럿(^), 최대 15자 (예: SCHD, QQQ, 005930.KS, 360750.KS, ^GSPC)
 *   range    : 1y | 3y | 5y | 10y | max   (기본 5y)
 *   interval : 1mo | 1wk | 1d             (기본 1mo)
 *   search   : 종목 자동완성 검색어 1~30자 (영문·숫자·한글·공백·점·하이픈·캐럿). 있으면 symbol 대신 검색 모드
 */

const ALLOWED_ORIGINS = [
  "https://ronyanglab.com",
  "http://ronyanglab.com",
  "https://royange.github.io",
  "http://localhost",
  "http://127.0.0.1",
];

const ALLOWED_RANGES = ["1y", "3y", "5y", "10y", "max"];
const ALLOWED_INTERVALS = ["1mo", "1wk", "1d"];
const SYMBOL_PATTERN = /^[A-Za-z0-9.\-^]{1,15}$/;
const SEARCH_PATTERN = /^[A-Za-z0-9.\-^가-힣ㄱ-ㅎㅏ-ㅣ\s]{1,30}$/;
const SEARCH_MAX_RESULTS = 8;
const SEARCH_QUOTES_COUNT = 8;
// 검색 결과에서 쓸 만한 유형 우선순위 (선물·옵션·환율·암호화폐 등은 제외)
const SEARCH_TYPE_PRIORITY = { EQUITY: 0, ETF: 0, MUTUALFUND: 1, INDEX: 2 };

const CACHE_TTL_SECONDS = 3600;
const CACHE_PREFIX = "https://cache.ronyanglab.internal/ychart";
const UPSTREAM_HOSTS = [
  "https://query1.finance.yahoo.com",
  "https://query2.finance.yahoo.com",
];
const UPSTREAM_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

/* ------------------------------------------------------------------ */
/* CORS                                                                */
/* ------------------------------------------------------------------ */

function isOriginAllowed(origin) {
  if (!origin) return true; // 브라우저 밖(서버·curl) 요청
  if (ALLOWED_ORIGINS.indexOf(origin) !== -1) return true;
  // 로컬 개발 서버는 포트가 달라도 허용 (http://localhost:8000, http://127.0.0.1:5500 ...)
  if (/^http:\/\/localhost(:\d{1,5})?$/.test(origin)) return true;
  if (/^http:\/\/127\.0\.0\.1(:\d{1,5})?$/.test(origin)) return true;
  return false;
}

function corsHeaders(origin) {
  const headers = {
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function jsonResponse(body, status, origin, extraHeaders) {
  const headers = Object.assign(
    { "Content-Type": "application/json; charset=utf-8" },
    corsHeaders(origin),
    extraHeaders || {}
  );
  return new Response(JSON.stringify(body), { status: status, headers: headers });
}

function errorResponse(status, code, message, origin) {
  return jsonResponse(
    { error: message, code: code },
    status,
    origin,
    { "Cache-Control": "no-store" }
  );
}

/* ------------------------------------------------------------------ */
/* 쿼리 검증                                                           */
/* ------------------------------------------------------------------ */

function validateQuery(url) {
  const params = url.searchParams;
  const symbol = String(params.get("symbol") || "").trim().toUpperCase();
  const range = String(params.get("range") || "5y").trim().toLowerCase();
  const interval = String(params.get("interval") || "1mo").trim().toLowerCase();

  if (!symbol) {
    return {
      error: 400,
      code: "missing_symbol",
      message: "symbol 쿼리 파라미터가 필요합니다. 예: ?symbol=SCHD&range=5y&interval=1mo",
    };
  }
  if (!SYMBOL_PATTERN.test(symbol)) {
    return {
      error: 400,
      code: "invalid_symbol",
      message:
        "종목 티커 형식이 올바르지 않습니다. 영문·숫자·점(.)·하이픈(-)·캐럿(^)만, 최대 15자까지 가능합니다 (예: SCHD, QQQ, 005930.KS).",
    };
  }
  if (ALLOWED_RANGES.indexOf(range) === -1) {
    return {
      error: 400,
      code: "invalid_range",
      message: "range는 1y, 3y, 5y, 10y, max 중 하나여야 합니다.",
    };
  }
  if (ALLOWED_INTERVALS.indexOf(interval) === -1) {
    return {
      error: 400,
      code: "invalid_interval",
      message: "interval은 1mo, 1wk, 1d 중 하나여야 합니다.",
    };
  }
  if (range === "max" && interval === "1d") {
    return {
      error: 400,
      code: "invalid_combo",
      message: "range=max에는 interval=1d를 함께 쓸 수 없습니다. 1wk 또는 1mo를 사용해 주세요.",
    };
  }
  return { symbol: symbol, range: range, interval: interval };
}

function validateSearchQuery(url) {
  const raw = String(url.searchParams.get("search") || "");
  const query = raw.trim().replace(/\s+/g, " ");

  if (!query) {
    return {
      error: 400,
      code: "missing_query",
      message: "search 쿼리 파라미터가 필요합니다. 예: ?search=JE",
    };
  }
  if (query.length > 30) {
    return {
      error: 400,
      code: "invalid_query",
      message: "검색어는 1~30자까지 입력할 수 있습니다.",
    };
  }
  if (!SEARCH_PATTERN.test(query)) {
    return {
      error: 400,
      code: "invalid_query",
      message: "검색어에는 영문·숫자·한글·공백·점(.)·하이픈(-)·캐럿(^)만 사용할 수 있습니다.",
    };
  }
  return { query: query };
}

/* ------------------------------------------------------------------ */
/* Yahoo Finance 호출                                                  */
/* ------------------------------------------------------------------ */

async function fetchYahooChart(symbol, range, interval) {
  const query =
    "range=" + encodeURIComponent(range) +
    "&interval=" + encodeURIComponent(interval) +
    "&events=div";

  let lastStatus = 0;
  let networkError = null;

  for (let i = 0; i < UPSTREAM_HOSTS.length; i++) {
    const url =
      UPSTREAM_HOSTS[i] +
      "/v8/finance/chart/" +
      encodeURIComponent(symbol) +
      "?" +
      query;

    try {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          "User-Agent": UPSTREAM_USER_AGENT,
          "Accept": "application/json,text/plain,*/*",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });

      lastStatus = res.status;
      const text = await res.text();

      if (res.ok) {
        try {
          return { ok: true, status: 200, data: JSON.parse(text) };
        } catch (e) {
          return {
            ok: false,
            status: 502,
            code: "upstream_bad_json",
            message: "Yahoo Finance 응답을 해석할 수 없습니다. 잠시 후 다시 시도해 주세요.",
          };
        }
      }

      if (res.status === 404) {
        return {
          ok: false,
          status: 404,
          code: "not_found",
          message:
            "종목을 찾을 수 없습니다. 티커를 확인해 주세요 (예: SCHD, QQQ, 005930.KS, 360750.KS).",
        };
      }
      if (res.status === 429) {
        return {
          ok: false,
          status: 429,
          code: "rate_limited",
          message: "Yahoo Finance 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.",
        };
      }
      // 그 밖의 상태 코드는 두 번째 호스트로 한 번 더 시도합니다.
    } catch (e) {
      networkError = e;
    }
  }

  if (networkError) {
    return {
      ok: false,
      status: 502,
      code: "upstream_unreachable",
      message: "Yahoo Finance에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    };
  }
  return {
    ok: false,
    status: 502,
    code: "upstream_error",
    message: "Yahoo Finance 응답 오류(HTTP " + lastStatus + ")입니다. 잠시 후 다시 시도해 주세요.",
  };
}

async function fetchYahooSearch(searchQuery) {
  const query =
    "q=" + encodeURIComponent(searchQuery) +
    "&quotesCount=" + SEARCH_QUOTES_COUNT +
    "&newsCount=0&enableFuzzyQuery=false";

  let lastStatus = 0;
  let networkError = null;

  for (let i = 0; i < UPSTREAM_HOSTS.length; i++) {
    const url = UPSTREAM_HOSTS[i] + "/v1/finance/search?" + query;

    try {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          "User-Agent": UPSTREAM_USER_AGENT,
          "Accept": "application/json,text/plain,*/*",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });

      lastStatus = res.status;
      const text = await res.text();

      if (res.ok) {
        try {
          return { ok: true, status: 200, data: JSON.parse(text) };
        } catch (e) {
          return {
            ok: false,
            status: 502,
            code: "upstream_bad_json",
            message: "Yahoo Finance 검색 응답을 해석할 수 없습니다. 잠시 후 다시 시도해 주세요.",
          };
        }
      }

      // 한글 등 Yahoo 검색이 지원하지 않는 질의는 400("Invalid Search Query")을 돌려줍니다.
      // 오류 대신 빈 결과로 응답해 화면에서 "일치하는 종목 없음"으로 처리되게 합니다.
      if (res.status === 400 && /invalid search query/i.test(text)) {
        return { ok: true, status: 200, data: { quotes: [] } };
      }
      if (res.status === 429) {
        return {
          ok: false,
          status: 429,
          code: "rate_limited",
          message: "Yahoo Finance 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.",
        };
      }
      // 그 밖의 상태 코드는 두 번째 호스트로 한 번 더 시도합니다.
    } catch (e) {
      networkError = e;
    }
  }

  if (networkError) {
    return {
      ok: false,
      status: 502,
      code: "upstream_unreachable",
      message: "Yahoo Finance에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    };
  }
  return {
    ok: false,
    status: 502,
    code: "upstream_error",
    message: "Yahoo Finance 검색 응답 오류(HTTP " + lastStatus + ")입니다. 잠시 후 다시 시도해 주세요.",
  };
}

/* ------------------------------------------------------------------ */
/* 응답 슬림화 (결측치 안전 처리)                                       */
/* ------------------------------------------------------------------ */

function roundAmount(n) {
  return Math.round(n * 1e6) / 1e6;
}

function slimChart(payload, requestedSymbol, requestedRange) {
  const chart = payload && payload.chart;

  if (!chart) {
    return {
      error: true,
      notFound: false,
      code: "bad_payload",
      message: "Yahoo Finance 응답 형식이 올바르지 않습니다.",
    };
  }

  if (chart.error) {
    const description = String(chart.error.description || "");
    const code = String(chart.error.code || "");
    if (/not found|no data|delisted|invalid|bad request/i.test(description + " " + code)) {
      return {
        error: true,
        notFound: true,
        code: "not_found",
        message:
          "해당 종목 또는 기간의 시세 데이터가 없습니다. 티커를 확인해 주세요 (예: SCHD, 005930.KS).",
      };
    }
    return {
      error: true,
      notFound: false,
      code: "upstream_chart_error",
      message: "Yahoo Finance 오류: " + (description || code || "알 수 없음"),
    };
  }

  const result = chart.result && chart.result[0];
  if (!result || !Array.isArray(result.timestamp) || result.timestamp.length === 0) {
    return {
      error: true,
      notFound: true,
      code: "no_data",
      message: "해당 종목·기간의 시세 데이터가 없습니다.",
    };
  }

  const meta = result.meta || {};
  const indicators = result.indicators || {};
  const quote = (indicators.quote && indicators.quote[0]) || {};
  const adjBlock = (indicators.adjclose && indicators.adjclose[0]) || {};
  const tsIn = result.timestamp || [];
  const closeIn = quote.close || [];
  const adjIn = adjBlock.adjclose || [];

  // 1) 종가: 비어 있으면 직전 값으로 채움(forward-fill). 맨 앞부터 비어 있으면 그 구간은 버림.
  const cleanedClose = new Array(tsIn.length).fill(null);
  let lastClose = null;
  let firstValid = -1;
  for (let i = 0; i < tsIn.length; i++) {
    const c = Number(closeIn[i]);
    if (isFinite(c) && c > 0) {
      cleanedClose[i] = c;
      lastClose = c;
      if (firstValid === -1) firstValid = i;
    } else if (lastClose !== null) {
      cleanedClose[i] = lastClose;
    }
  }

  if (firstValid === -1) {
    return {
      error: true,
      notFound: true,
      code: "no_valid_close",
      message: "해당 종목·기간에 유효한 종가 데이터가 없습니다.",
    };
  }

  const timestamps = [];
  const closes = [];
  const adjcloses = [];

  for (let i = firstValid; i < tsIn.length; i++) {
    const t = Number(tsIn[i]);
    const c = cleanedClose[i];
    if (!isFinite(t) || !isFinite(c) || c <= 0) continue;

    let a = Number(adjIn[i]);
    if (!isFinite(a) || a <= 0) a = c; // adjclose가 없으면 종가로 대체

    timestamps.push(Math.round(t));
    closes.push(Math.round(c * 1e4) / 1e4);
    adjcloses.push(Math.round(a * 1e4) / 1e4);
  }

  if (timestamps.length === 0) {
    return {
      error: true,
      notFound: true,
      code: "no_valid_close",
      message: "해당 종목·기간에 유효한 종가 데이터가 없습니다.",
    };
  }

  // 2) 배당 이벤트: key는 봉 시각, date가 실제 배당락일(ex-date) → date를 우선 사용
  const dividends = [];
  const divEvents = result.events && result.events.dividends;
  if (divEvents && typeof divEvents === "object") {
    const keys = Object.keys(divEvents);
    for (let i = 0; i < keys.length; i++) {
      const item = divEvents[keys[i]] || {};
      const exDate = Number(item.date) || Number(keys[i]);
      const amount = Number(item.amount);
      if (isFinite(exDate) && isFinite(amount) && amount > 0) {
        dividends.push({ t: Math.round(exDate), amount: roundAmount(amount) });
      }
    }
  }
  dividends.sort(function (a, b) {
    return a.t - b.t;
  });

  const symbol = String(meta.symbol || requestedSymbol || "").toUpperCase();
  const currency = String(meta.currency || "USD").toUpperCase();
  const name = String(meta.longName || meta.shortName || symbol);
  const exchange = String(meta.fullExchangeName || meta.exchangeName || meta.exchange || "");

  return {
    symbol: symbol,
    currency: currency,
    name: name,
    exchange: exchange,
    range: requestedRange,
    timestamps: timestamps,
    closes: closes,
    adjcloses: adjcloses,
    dividends: dividends,
  };
}

function slimSearch(payload, requestedQuery) {
  const quotes = payload && Array.isArray(payload.quotes) ? payload.quotes : [];
  const candidates = [];

  for (let i = 0; i < quotes.length; i++) {
    const q = quotes[i] || {};
    const symbol = String(q.symbol || "").trim().toUpperCase();
    if (!symbol) continue;

    const rawType = String(q.quoteType || "").trim().toUpperCase();
    // 선물·옵션·환율·암호화폐 등 백테스트와 무관한 잡음은 뺍니다.
    if (!Object.prototype.hasOwnProperty.call(SEARCH_TYPE_PRIORITY, rawType)) continue;

    const item = {
      symbol: symbol,
      name: String(q.longname || q.shortname || q.name || symbol).trim(),
      exchange: String(q.exchDisp || q.exchange || "").trim(),
      type: rawType,
    };
    if (q.currency) item.currency = String(q.currency).toUpperCase();

    candidates.push({
      item: item,
      order: i,
      priority: SEARCH_TYPE_PRIORITY[rawType],
    });
  }

  candidates.sort(function (a, b) {
    return a.priority - b.priority || a.order - b.order;
  });

  const seen = {};
  const results = [];
  for (let i = 0; i < candidates.length && results.length < SEARCH_MAX_RESULTS; i++) {
    const item = candidates[i].item;
    if (seen[item.symbol]) continue;
    seen[item.symbol] = true;
    results.push(item);
  }

  return { query: requestedQuery, results: results };
}

/* ------------------------------------------------------------------ */
/* 종목 검색 처리 (?search=)                                            */
/* ------------------------------------------------------------------ */

async function handleSearch(url, origin, ctx) {
  const query = validateSearchQuery(url);
  if (query.error) {
    return errorResponse(query.error, query.code, query.message, origin);
  }

  const cacheKeyText = CACHE_PREFIX + "?search=" + encodeURIComponent(query.query.toLowerCase());

  let cache = null;
  let cacheKey = null;
  try {
    if (typeof caches !== "undefined" && caches.default) {
      cache = caches.default;
      cacheKey = new Request(cacheKeyText, { method: "GET" });
      const hit = await cache.match(cacheKey);
      if (hit) {
        const text = await hit.text();
        const headers = Object.assign(
          {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=" + CACHE_TTL_SECONDS,
            "X-Cache": "HIT",
          },
          corsHeaders(origin)
        );
        return new Response(text, { status: 200, headers: headers });
      }
    }
  } catch (e) {
    cache = null;
    cacheKey = null;
  }

  const upstream = await fetchYahooSearch(query.query);
  if (!upstream.ok) {
    return errorResponse(upstream.status, upstream.code, upstream.message, origin);
  }

  const slim = slimSearch(upstream.data, query.query);
  const bodyText = JSON.stringify(slim);

  if (cache && cacheKey) {
    try {
      const cacheable = new Response(bodyText, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=" + CACHE_TTL_SECONDS,
        },
      });
      const putPromise = cache.put(cacheKey, cacheable);
      if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(putPromise);
      else await putPromise;
    } catch (e) {
      // 캐시 저장 실패는 응답에 영향 없음
    }
  }

  const headers = Object.assign(
    {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=" + CACHE_TTL_SECONDS,
      "X-Cache": "MISS",
    },
    corsHeaders(origin)
  );
  return new Response(bodyText, { status: 200, headers: headers });
}

/* ------------------------------------------------------------------ */
/* Worker 본체                                                         */
/* ------------------------------------------------------------------ */

export default {
  async fetch(request, env, ctx) {
    let origin = "";
    try {
      const url = new URL(request.url);
      origin = request.headers.get("Origin") || "";

      if (!isOriginAllowed(origin)) {
        return errorResponse(403, "forbidden_origin", "허용되지 않은 출처입니다.", "");
      }

      // CORS preflight
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: corsHeaders(origin) });
      }

      if (request.method !== "GET" && request.method !== "HEAD") {
        const res = errorResponse(405, "method_not_allowed", "GET 요청만 지원합니다.", origin);
        res.headers.set("Allow", "GET, OPTIONS");
        return res;
      }

      // 종목 자동완성 검색 모드: ?search=<query>
      if (url.searchParams.has("search")) {
        return await handleSearch(url, origin, ctx);
      }

      const query = validateQuery(url);
      if (query.error) {
        return errorResponse(query.error, query.code, query.message, origin);
      }

      // 1시간 캐시 (caches.default). 캐시에는 본문만 담고 CORS 헤더는 요청마다 붙입니다.
      let cache = null;
      let cacheKey = null;
      try {
        if (typeof caches !== "undefined" && caches.default) {
          cache = caches.default;
          cacheKey = new Request(
            CACHE_PREFIX +
              "?symbol=" + encodeURIComponent(query.symbol) +
              "&range=" + query.range +
              "&interval=" + query.interval,
            { method: "GET" }
          );
          const hit = await cache.match(cacheKey);
          if (hit) {
            const text = await hit.text();
            const headers = Object.assign(
              {
                "Content-Type": "application/json; charset=utf-8",
                "Cache-Control": "public, max-age=" + CACHE_TTL_SECONDS,
                "X-Cache": "HIT",
              },
              corsHeaders(origin)
            );
            return new Response(text, { status: 200, headers: headers });
          }
        }
      } catch (e) {
        cache = null;
        cacheKey = null;
      }

      const upstream = await fetchYahooChart(query.symbol, query.range, query.interval);
      if (!upstream.ok) {
        return errorResponse(upstream.status, upstream.code, upstream.message, origin);
      }

      const slim = slimChart(upstream.data, query.symbol, query.range);
      if (slim.error) {
        const status = slim.notFound ? 404 : 502;
        return errorResponse(status, slim.code, slim.message, origin);
      }

      const bodyText = JSON.stringify(slim);

      if (cache && cacheKey) {
        try {
          const cacheable = new Response(bodyText, {
            status: 200,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "public, max-age=" + CACHE_TTL_SECONDS,
            },
          });
          const putPromise = cache.put(cacheKey, cacheable);
          if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(putPromise);
          else await putPromise;
        } catch (e) {
          // 캐시 저장 실패는 응답에 영향 없음
        }
      }

      const headers = Object.assign(
        {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=" + CACHE_TTL_SECONDS,
          "X-Cache": "MISS",
        },
        corsHeaders(origin)
      );
      return new Response(bodyText, { status: 200, headers: headers });
    } catch (err) {
      return errorResponse(
        500,
        "internal_error",
        "서버 내부 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
        isOriginAllowed(origin) ? origin : ""
      );
    }
  },
};
