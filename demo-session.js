/*
 * 로냥랩 배당 연구소 — v44-16 샘플 체험 세션 헬퍼 (window.RLDemoSession)
 * ----------------------------------------------------------------------------
 * home.html의 [샘플로 체험하기]는 샘플 3종목(SCHD 100 · JEPI 50 · O 30)을
 * localStorage `rl_portfolio_v1`(demoPreview: true)에 넣어 다른 탭과 같은 체험을 보여 줍니다.
 * 샘플 체험은 "지금 열린 탭(세션)"에서만 유효해야 합니다.
 *
 *  - 샘플 체험을 시작하면 sessionStorage `rl_demo_session_v1` = "1" 표시
 *  - 페이지 진입 시(reconcile): rl_portfolio_v1이 "순수 샘플"(demoPreview === true &&
 *    샘플 3종목 그대로 && 별칭/메모 없음)인데 세션 표시가 없으면
 *      → 앱/브라우저를 닫았다 다시 연 것(또는 예전 버그로 남은 샘플)
 *      → rl_portfolio_v1 · rl_demo_preview_v1 를 자동 삭제
 *  - 사용자가 종목·수량·계좌·별칭을 바꿔 순수 샘플이 아니게 된 포트폴리오는 절대 지우지 않음
 *      (demoPreview 가 없거나 종목 구성이 다르면 포트폴리오는 그대로 두고 체험 표시만 정리)
 *  - 같은 세션 안에서는 체험 배너를 띄워 언제든 [체험 끝내기]로 한 번에 비울 수 있게 함
 *
 * 사용 페이지: home · portfolio · calendar · index · allocate · goal · fire · ranking · compare · backtest
 *   → 본문 스크립트보다 먼저 이 파일을 불러오기만 하면 됩니다(불러오는 즉시 reconcile 실행).
 */
(function (root) {
  "use strict";

  var PORTFOLIO_KEY = "rl_portfolio_v1";
  var FLAG_KEY = "rl_demo_preview_v1";
  var SESSION_KEY = "rl_demo_session_v1";
  var SAMPLE = [
    { symbol: "SCHD", shares: 100, acct: "general" },
    { symbol: "JEPI", shares: 50, acct: "general" },
    { symbol: "O", shares: 30, acct: "general" }
  ];

  function normAcct(a) {
    a = String(a == null ? "" : a).trim().toLowerCase();
    return (a === "isa" || a === "pension" || a === "irp") ? a : "general";
  }
  function sigOf(it) {
    it = it || {};
    var sym = String(it.symbol || "").trim().toUpperCase();
    var sh = Math.floor(Number(it.shares) || 0);
    if (!isFinite(sh) || sh < 0) sh = 0;
    return sym + "|" + sh + "|" + normAcct(it.acct);
  }
  function sortedSigs(items) {
    var out = [];
    if (!Array.isArray(items)) return out;
    for (var i = 0; i < items.length; i++) out.push(sigOf(items[i]));
    out.sort();
    return out;
  }
  var SAMPLE_SIGS = sortedSigs(SAMPLE);
  function sameList(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function readJSON(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function removeKey(key) { try { localStorage.removeItem(key); } catch (e) {} }

  /* true | false | null(sessionStorage 사용 불가) */
  function sessionGet() {
    try { return sessionStorage.getItem(SESSION_KEY) === "1"; } catch (e) { return null; }
  }
  function sessionMark() {
    try { sessionStorage.setItem(SESSION_KEY, "1"); return true; } catch (e) { return false; }
  }
  function sessionClear() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
  }

  /* 순수 샘플 포트폴리오인가 — 종목·수량·계좌가 샘플 그대로이고 별칭(메모)도 손대지 않았을 때만 true */
  function isPureDemoPortfolio(p) {
    if (!p || !Array.isArray(p.items) || p.demoPreview !== true) return false;
    if (p.items.length !== SAMPLE.length) return false;
    for (var i = 0; i < p.items.length; i++) {
      var it = p.items[i] || {};
      if (String(it.memo == null ? "" : it.memo).trim() !== "") return false;
    }
    return sameList(sortedSigs(p.items), SAMPLE_SIGS);
  }

  /* 지금 이 탭(세션)에서 샘플 체험이 진행 중인가 */
  function isActive() {
    if (!isPureDemoPortfolio(readJSON(PORTFOLIO_KEY))) return false;
    var sess = sessionGet();
    if (sess === null) {
      var flag = readJSON(FLAG_KEY);
      return !!(flag && flag.active === true);
    }
    return sess === true;
  }

  /* 페이지 진입 시 정리 — 반환: "active" | "cleared" | "kept" | "none" */
  function reconcile() {
    var flag = readJSON(FLAG_KEY);
    var pf = readJSON(PORTFOLIO_KEY);
    var pure = isPureDemoPortfolio(pf);
    var sess = sessionGet();
    if (pure) {
      if (sess === true) {
        /* 같은 탭 세션 안에서 진행 중인 체험 — 플래그가 비어 있으면 채워 준다 */
        if (!flag || flag.active !== true) {
          writeJSON(FLAG_KEY, {
            v: 1, active: true, startedAt: (flag && flag.startedAt) || Date.now(),
            sample: { items: sortedSigs(pf.items) }
          });
        }
        return "active";
      }
      if (sess === null) {
        /* sessionStorage 를 쓸 수 없는 브라우저: 판단할 수 없으니 함부로 지우지 않는다 */
        return (flag && flag.active === true) ? "active" : "kept";
      }
      /* 세션 표시 없음 = 앱/브라우저를 닫았다 다시 열었거나 예전 버그로 남은 샘플 → 깨끗이 삭제 */
      removeKey(PORTFOLIO_KEY);
      removeKey(FLAG_KEY);
      sessionClear();
      return "cleared";
    }
    /* 순수 샘플이 아니면 포트폴리오는 절대 건드리지 않고 체험 표시만 정리 */
    if (flag) removeKey(FLAG_KEY);
    if (sess === true) sessionClear();
    if (pf && Array.isArray(pf.items) && pf.items.length) return "kept";
    return "none";
  }

  /* [샘플로 체험하기] 시작 — 세션 표시 (v44-53: 공용 배너도 바로 갱신) */
  function startSession() {
    var ok = sessionMark();
    try { refreshBanner(); } catch (e) {}
    return ok;
  }

  /* [체험 끝내기] — 순수 샘플일 때만 포트폴리오를 비우고, 표시·세션을 모두 지운다 */
  function clearDemo() {
    var pf = readJSON(PORTFOLIO_KEY);
    if (isPureDemoPortfolio(pf)) removeKey(PORTFOLIO_KEY);
    removeKey(FLAG_KEY);
    sessionClear();
    try { refreshBanner(); } catch (e) {}
    return true;
  }

  /* 체험 중 종목을 직접 고쳐 내 포트폴리오로 확정된 경우 — 데이터는 남기고 체험 표시만 해제 */
  function promoteToUser() {
    removeKey(FLAG_KEY);
    sessionClear();
    try { refreshBanner(); } catch (e) {}
    return true;
  }

  /* ================================================================
   * v44-53: 전 화면 공용 샘플 체험 배너 ([체험 끝내기])
   *   - home/portfolio 처럼 페이지마다 따로 있던 배너를 한 곳으로 모아,
   *     calendar · index · allocate · fire · goal 등 어느 탭에서도 항상 같은 배너로 끝낼 수 있다.
   *   - [체험 끝내기] → clearDemo() 후 `rl-demo-cleared` 이벤트 발행
   *     (home/portfolio 는 그 자리에서 화면을 다시 그리고 preventDefault 로 새로고침 생략,
   *      그 외 화면은 새로고침으로 빈 상태를 깨끗이 반영)
   * ================================================================ */
  var BANNER_ID = "rlDemoBanner";
  var BANNER_CSS =
    "#rlDemoBanner{display:flex;align-items:center;gap:8px;margin:0 0 10px;padding:9px 12px;border-radius:14px;" +
    "background:var(--accent-soft,#EBF2EE);color:var(--accent-ink,#163A2B);font-size:12.5px;font-weight:700;letter-spacing:-.02em;" +
    "font-family:\"Pretendard Variable\",Pretendard,-apple-system,\"Apple SD Gothic Neo\",\"Noto Sans KR\",sans-serif}" +
    "#rlDemoBanner[hidden]{display:none}" +
    "#rlDemoBanner .rl-demo-txt{flex:1 1 auto;min-width:0}" +
    "#rlDemoBanner .rl-demo-go{color:inherit;font-weight:800;text-decoration:underline;white-space:nowrap}" +
    "#rlDemoBanner .rl-demo-end{flex:0 0 auto;border:0;background:var(--card,#fff);color:var(--accent-ink,#163A2B);" +
    "font:inherit;font-size:11.5px;font-weight:800;padding:5px 10px;border-radius:999px;cursor:pointer}" +
    "#rlDemoBanner .rl-demo-end:active{transform:scale(.97)}";

  function ensureBanner() {
    if (!root.document || !root.document.body) return null;
    var ex = root.document.getElementById(BANNER_ID);
    if (ex) return ex;
    if (!root.document.getElementById("rlDemoBannerCss")) {
      var st = root.document.createElement("style");
      st.id = "rlDemoBannerCss";
      st.textContent = BANNER_CSS;
      (root.document.head || root.document.documentElement).appendChild(st);
    }
    var b = root.document.createElement("div");
    b.id = BANNER_ID;
    b.setAttribute("role", "status");
    b.hidden = true;
    b.innerHTML = '<span class="rl-demo-txt">샘플 포트폴리오 체험 중이에요</span>' +
      '<a class="rl-demo-go" href="./portfolio.html">내 종목 넣기 →</a>' +
      '<button type="button" class="rl-demo-end">체험 끝내기</button>';
    var wrap = root.document.querySelector(".wrap") || root.document.body;
    wrap.insertBefore(b, wrap.firstChild);
    var btn = b.querySelector(".rl-demo-end");
    if (btn) btn.addEventListener("click", function () { endFromBanner(); });
    try {
      if (/portfolio\.html/i.test(root.location.pathname || "")) {
        var go = b.querySelector(".rl-demo-go");
        if (go) go.style.display = "none";
      }
    } catch (e) {}
    return b;
  }

  function refreshBanner() {
    var b = ensureBanner();
    if (!b) return;
    b.hidden = !isActive();
  }

  function endFromBanner() {
    clearDemo();
    if (root.RLPortfolio && typeof root.RLPortfolio.clearDemoIfAny === "function") {
      try { root.RLPortfolio.clearDemoIfAny(); } catch (e) {}
    }
    var handled = false;
    try {
      var ev = new CustomEvent("rl-demo-cleared", { cancelable: true });
      handled = !root.dispatchEvent(ev);
    } catch (e2) {}
    refreshBanner();
    if (!handled) { try { root.location.reload(); } catch (e3) {} }
  }

  var api = {
    PORTFOLIO_KEY: PORTFOLIO_KEY,
    FLAG_KEY: FLAG_KEY,
    SESSION_KEY: SESSION_KEY,
    reconcile: reconcile,
    isActive: isActive,
    isPureDemoPortfolio: isPureDemoPortfolio,
    startSession: startSession,
    clearDemo: clearDemo,
    promoteToUser: promoteToUser,
    readPortfolio: function () { return readJSON(PORTFOLIO_KEY); },
    readFlag: function () { return readJSON(FLAG_KEY); },
    sessionAvailable: function () { return sessionGet() !== null; },
    refreshBanner: refreshBanner,
    endFromBanner: endFromBanner
  };
  root.RLDemoSession = api;

  /* 불러오는 즉시 페이지 진입 정리 실행 (본문 스크립트가 rl_portfolio_v1을 읽기 전) */
  api.lastReconcile = (function () {
    try { return reconcile(); } catch (e) { return "none"; }
  })();
  /* v44-51: 멀티 포트폴리오 저장소(rl-portfolio.js)와 미러(rl_portfolio_v1)를 같은 상태로 맞춘다 */
  if (root.RLPortfolio && typeof root.RLPortfolio.onDemoReconcile === "function") {
    try { root.RLPortfolio.onDemoReconcile(); } catch (e) {}
  }

  /* v44-53: 공용 배너 초기화 · 다른 탭/저장소 변화/bfcache 복원 때마다 상태 동기화 */
  try {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", refreshBanner);
    else refreshBanner();
    root.addEventListener("pageshow", function (ev) { if (ev && ev.persisted) refreshBanner(); });
    root.addEventListener("rl-portfolio-change", refreshBanner);
    root.addEventListener("storage", function (ev) {
      if (ev && (ev.key === SESSION_KEY || ev.key === PORTFOLIO_KEY || ev.key === FLAG_KEY)) refreshBanner();
    });
  } catch (e0) {}
})(typeof window !== "undefined" ? window : this);
