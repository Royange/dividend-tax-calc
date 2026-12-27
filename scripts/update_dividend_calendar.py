#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""로냥랩 배당 연구소 v44-21 — 미국 87종 + 국내 33종 = 120종 확정 배당 일정(배당락일·기준일·지급일) 일일 수집 스크립트.

- 입력: data/etf-universe.json 의 market == "US" 종목 전체(87종)
        data/dividend-etfs.json 의 market == "KR" 국내 ETF 33종(심볼 예: 458730.KS · 0052D0.KS · 088980.KS)
- 출력: data/dividend-calendar.json
    { note, items: { "SCHD": { symbol, ticker, name, market, currency, source, updatedAt, checkedAt,
                         events: [{ exDate, recordDate, payDate, amount, status }, ...] } } }
  · exDate(배당락일) · recordDate(기준일, 모르면 null) · payDate(지급일, 공시 전이면 null) · amount(주당 배당금, USD/KRW)
  · status("confirmed" 확정 공시 | "estimated" 추정) — 이 수집기는 공시 일정만 담으므로 confirmed
  · ticker(= symbol) · market("US" | "KR") · checkedAt(ISO UTC 확인 시각)
  · 종목당 최근 MAX_EVENTS(12)건을 exDate 오름차순으로 보관
- 보존 규칙(매우 중요): 기존 항목이 공식 공시 고정이면(source 가 *_public_notice · pinned: true · 또는 그런 이벤트 포함)
  StockAnalysis KRX 가 다른 값(예: 맥쿼리인프라 380원 → 공시 350원)을 내려주더라도 절대 덮어쓰지 않고
  기존 항목을 통째로 보존한다(protected 목록에 기록 · 해당 심볼은 이번 실행에서 조회조차 하지 않음).
- 약관 주의: 미국 주식·ETF는 추후 공개 앱 재표시 허용 API로 교체 가능하도록 어댑터 구조 유지 ·
  국내 ETF 배당 일정은 StockAnalysis KRX 공개 페이지 수집 · DART(일반 주식용)와 별도로 SEIBro/운용사 공시 소스 필요 (note 필드에 함께 기재)
- 소스(무료 공개, 추가 패키지 없음 · 파이썬 표준 라이브러리만):
    1) StockAnalysis 미국 배당 내역 페이지(HTML) — 이 환경에서 87/87 실제 수집 검증됨
       https://stockanalysis.com/etf/{sym}/dividend/  (없으면 /stocks/{sym}/dividend/)
    2) StockAnalysis KRX 배당 내역 페이지(HTML) — 국내 33종
       https://stockanalysis.com/quote/krx/{6자리(또는 0052D0 등 KRX 코드)}/dividend/
    3) Nasdaq 공개 JSON API(미국만) — 실행 시작 시 1회 연결 확인(probe).
       연결되면 종목별로 함께 조회해 StockAnalysis 에 없는 예정 일정을 보강한다.
       (연결이 안 되면 이번 실행은 Nasdaq 를 건너뛰고 StockAnalysis 만으로 수집)
- 안전 처리:
    · 요청 사이 짧은 슬립 + 3개 워커 + 실패 시 1회 재시도, 타임아웃 25초
    · 조회 실패 종목은 직전 data/dividend-calendar.json 의 값을 그대로 유지(stale=true)
    · 이번 실행에서 한 종목도 못 받으면 기존 파일을 덮어쓰지 않고 종료(빌드·서비스 유지)
    · 파일은 임시 파일에 쓴 뒤 os.replace 로 원자적 교체(중간에 끊겨도 이전 파일 보존)
"""
import html
import json
import os
import random
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UNIVERSE_PATH = os.path.join(ROOT, "data", "etf-universe.json")
ETFS_PATH = os.path.join(ROOT, "data", "dividend-etfs.json")
OUT_PATH = os.path.join(ROOT, "data", "dividend-calendar.json")
KRX_URL = "https://stockanalysis.com/quote/krx/%s/dividend/"
KR_SOURCE = "stockanalysis_krx"

KST = timezone(timedelta(hours=9))
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36")
WORKERS = 3
TIMEOUT = 25
MAX_EVENTS = 12
NASDAQ_PROBE_TIMEOUT = 8
UTC = timezone.utc

# data/dividend-calendar.json meta.note 에 그대로 들어가는 약관 주의 문구 (필수)
SCHEMA_NOTE = ("미국 주식·ETF는 추후 공개 앱 재표시 허용 API로 교체 가능하도록 어댑터 구조 유지 · "
               "국내 ETF는 DART(일반 주식용)와 별도로 SEIBro/운용사 공시 소스 필요")
NOTE_KR = ("국내 33종 배당 일정은 StockAnalysis KRX 공개 페이지(quote/krx/{코드}/dividend)에서 수집 · "
           "공식 공시 고정 항목(source *_public_notice / pinned)은 다른 값이 와도 덮어쓰지 않고 보존 · "
           "국내 ETF 공식 공시 소스(SEIBro/운용사)로 교체 가능하도록 어댑터 구조 유지")

MONTHS = {m: i + 1 for i, m in enumerate(
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"])}

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


# ---------------------------------------------------------------- 유틸
def valid_ymd(s):
    if not isinstance(s, str) or not DATE_RE.match(s):
        return False
    try:
        datetime.strptime(s, "%Y-%m-%d")
        return True
    except ValueError:
        return False


def http_text(url, timeout=TIMEOUT, headers=None):
    h = {
        "User-Agent": UA,
        "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return res.status, res.geturl(), res.read().decode("utf-8", "replace")


def parse_mdy(s):
    """'Dec 9, 2026' (StockAnalysis) → '2026-12-09'"""
    m = re.match(r"([A-Z][a-z]{2})\.? (\d{1,2}), (\d{4})", str(s or "").strip())
    if not m or m.group(1) not in MONTHS:
        return None
    out = "%s-%02d-%02d" % (m.group(3), MONTHS[m.group(1)], int(m.group(2)))
    return out if valid_ymd(out) else None


def parse_mm_dd_yyyy(s):
    """'12/31/2026' (Nasdaq) → '2026-12-31'"""
    m = re.match(r"^(\d{1,2})/(\d{1,2})/(\d{4})$", str(s or "").strip())
    if not m:
        return None
    out = "%s-%02d-%02d" % (m.group(3), int(m.group(1)), int(m.group(2)))
    return out if valid_ymd(out) else None


def parse_amount(s):
    """'$0.2798' · '$1,234.56' · 0.27 → float (0 이하/실패 시 0)"""
    if isinstance(s, (int, float)):
        v = float(s)
    else:
        t = re.sub(r"[^0-9.]", "", str(s or ""))
        try:
            v = float(t) if t else 0.0
        except ValueError:
            v = 0.0
    if not (v > 0) or v > 100000:
        return 0.0
    return round(v, 6)


def clean_event(ev):
    """이벤트 1건 검증 — exDate 필수 · payDate/recordDate 는 exDate 이후만 인정 · amount > 0"""
    if not isinstance(ev, dict):
        return None
    ex = ev.get("exDate")
    if not valid_ymd(ex):
        return None
    pay = ev.get("payDate") if valid_ymd(ev.get("payDate")) else None
    if pay and pay < ex:
        pay = None
    rec = ev.get("recordDate") if valid_ymd(ev.get("recordDate")) else None
    if rec and rec < ex:
        rec = None
    amt = parse_amount(ev.get("amount"))
    if amt <= 0:
        return None
    st = ev.get("status") if ev.get("status") in ("confirmed", "estimated") else "confirmed"
    out = {"exDate": ex, "recordDate": rec, "payDate": pay, "amount": amt, "status": st}
    return out


def finalize_events(events):
    """중복 제거(exDate 기준) · 오름차순 정렬 · 최근 MAX_EVENTS 건"""
    seen = {}
    for ev in events:
        c = clean_event(ev)
        if not c:
            continue
        if c["exDate"] not in seen:
            seen[c["exDate"]] = c
    out = sorted(seen.values(), key=lambda x: x["exDate"])
    return out[-MAX_EVENTS:]


# ---------------------------------------------------------------- StockAnalysis
def parse_stockanalysis_page(h):
    """배당 내역 표(Ex-Dividend Date | Cash Amount | Record Date | Pay Date) 파싱"""
    i = h.find("Pay Date")
    if i < 0:
        return []
    tb = h.find("<tbody>", i)
    te = h.find("</tbody>", tb) if tb >= 0 else -1
    if tb < 0 or te < 0:
        return []
    events = []
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", h[tb:te], re.S):
        tds = [html.unescape(re.sub(r"<[^>]+>", "", x)).strip()
               for x in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
        if len(tds) < 4:
            continue
        ex = parse_mdy(tds[0])
        pay = parse_mdy(tds[3])
        amt = parse_amount(tds[1])
        if not ex or amt <= 0:
            continue
        events.append({"exDate": ex, "payDate": pay, "amount": amt, "recordDate": parse_mdy(tds[2])})
    return finalize_events(events)


def fetch_stockanalysis(sym):
    """etf → stocks 순서로 시도. 성공 시 (events, url), 실패 시 (None, 사유)"""
    last_err = "unknown"
    for kind in ("etf", "stocks"):
        url = "https://stockanalysis.com/%s/%s/dividend/" % (kind, sym.lower())
        try:
            st, final, h = http_text(url)
            if st == 200 and "Pay Date" in h:
                evs = parse_stockanalysis_page(h)
                if evs:
                    return evs, final
                last_err = "rows empty (%s)" % final
            else:
                last_err = "HTTP %s %s" % (st, final)
        except urllib.error.HTTPError as e:
            last_err = "HTTP %s %s" % (e.code, url)
            if e.code == 404:
                continue
        except Exception as e:  # noqa: BLE001
            last_err = "%s: %s" % (type(e).__name__, e)
            break
    return None, last_err


# ---------------------------------------------------------------- StockAnalysis KRX (국내 33종)
def fetch_stockanalysis_krx(code):
    """https://stockanalysis.com/quote/krx/{code}/dividend/ → (events, url) 또는 (None, 사유)
    표 컬럼: Ex-Dividend Date | Cash Amount("30.000 KRW") | Record Date | Pay Date — 미국 페이지와 같은 파서 사용"""
    url = KRX_URL % code
    try:
        st, final, h = http_text(url)
        if st == 200 and "Pay Date" in h:
            evs = parse_stockanalysis_page(h)
            if evs:
                return evs, final
            return None, "rows empty (%s)" % final
        return None, "HTTP %s %s" % (st, url)
    except urllib.error.HTTPError as e:
        return None, "HTTP %s %s" % (e.code, url)
    except Exception as e:  # noqa: BLE001
        return None, "%s: %s" % (type(e).__name__, e)


def fetch_krx_symbol(meta):
    """국내 1종목 수집(1회 재시도) → (sym, result, err). result = {events, source} or None."""
    sym = meta["sym"]
    code = meta["code"]
    time.sleep(random.uniform(0.1, 0.3))
    evs, err = None, None
    for attempt in range(2):
        evs, err = fetch_stockanalysis_krx(code)
        if evs:
            break
        if attempt == 0:
            time.sleep(1.2 + random.uniform(0, 0.6))
    if evs:
        return sym, {"events": evs, "source": KR_SOURCE}, None
    return sym, None, err or "no data"


def is_protected_item(it):
    """공식 공시 고정 항목(덮어쓰기 금지) — source 가 *_public_notice · pinned: true · 또는 그런 이벤트 포함"""
    if not isinstance(it, dict):
        return False
    if it.get("pinned") is True or str(it.get("source") or "").endswith("_public_notice"):
        return True
    for ev in it.get("events") or []:
        if isinstance(ev, dict) and (ev.get("pinned") is True
                                     or str(ev.get("source") or "").endswith("_public_notice")):
            return True
    return False


# ---------------------------------------------------------------- Nasdaq (선택)
def probe_nasdaq():
    """Nasdaq 공개 JSON API 연결 1회 확인. 연결+파싱 가능하면 True."""
    url = "https://api.nasdaq.com/api/quote/SCHD/dividends?assetclass=etf"
    try:
        st, _, body = http_text(url, timeout=NASDAQ_PROBE_TIMEOUT, headers={
            "Accept": "application/json, text/plain, */*",
            "Origin": "https://www.nasdaq.com",
            "Referer": "https://www.nasdaq.com/",
        })
        if st != 200:
            return False
        j = json.loads(body)
        rows = ((((j or {}).get("data") or {}).get("dividends") or {}).get("rows")) or []
        for r in rows:
            if parse_mm_dd_yyyy((r or {}).get("exOrEffDate")) and parse_amount((r or {}).get("amount")) > 0:
                return True
        return False
    except Exception:  # noqa: BLE001
        return False


def parse_nasdaq_rows(rows):
    events = []
    for r in rows or []:
        if not isinstance(r, dict):
            continue
        typ = str(r.get("type") or "").lower()
        if typ and ("cash" not in typ and "dividend" not in typ):
            continue
        ex = parse_mm_dd_yyyy(r.get("exOrEffDate"))
        pay = parse_mm_dd_yyyy(r.get("paymentDate"))
        amt = parse_amount(r.get("amount"))
        if not ex or amt <= 0:
            continue
        events.append({"exDate": ex, "payDate": pay, "amount": amt})
    return finalize_events(events)


def fetch_nasdaq(sym):
    for cls in ("etf", "stocks"):
        url = "https://api.nasdaq.com/api/quote/%s/dividends?assetclass=%s" % (sym.upper(), cls)
        try:
            st, _, body = http_text(url, timeout=NASDAQ_PROBE_TIMEOUT, headers={
                "Accept": "application/json, text/plain, */*",
                "Origin": "https://www.nasdaq.com",
                "Referer": "https://www.nasdaq.com/",
            })
            if st != 200:
                continue
            j = json.loads(body)
            rows = ((((j or {}).get("data") or {}).get("dividends") or {}).get("rows")) or []
            evs = parse_nasdaq_rows(rows)
            if evs:
                return evs
        except Exception:  # noqa: BLE001
            continue
    return None


# ---------------------------------------------------------------- 종목 수집
def fetch_symbol(meta, nasdaq_on):
    """한 종목 수집 → (sym, result, err). result = {events, source} or None."""
    sym = meta["sym"]
    time.sleep(random.uniform(0.1, 0.3))
    sa, err = None, None
    for attempt in range(2):
        sa, err = fetch_stockanalysis(sym)
        if sa:
            break
        if attempt == 0:
            time.sleep(1.2 + random.uniform(0, 0.6))

    nd = fetch_nasdaq(sym) if nasdaq_on else None

    if sa and nd:
        # StockAnalysis(검증된 소스) 우선 · Nasdaq 에만 있는 날짜(주로 공시된 예정 일정)는 보강
        have = set(e["exDate"] for e in sa)
        merged = list(sa) + [e for e in nd if e["exDate"] not in have]
        evs = finalize_events(merged)
        return sym, {"events": evs, "source": "stockanalysis+nasdaq"}, None
    if sa:
        return sym, {"events": sa, "source": "stockanalysis"}, None
    if nd:
        return sym, {"events": nd, "source": "nasdaq"}, None
    return sym, None, err or "no data"


def main():
    with open(UNIVERSE_PATH, encoding="utf-8") as f:
        universe = json.load(f)
    us_metas = [it for it in universe.get("items", []) if it.get("market") == "US"]

    # v44-21: 국내 33종 — data/dividend-etfs.json 의 market == "KR" 종목(심볼 예: 458730.KS · 0052D0.KS · 088980.KS)
    kr_metas = []
    try:
        with open(ETFS_PATH, encoding="utf-8") as f:
            etfs = json.load(f)
        for it in etfs.get("items", []):
            if it.get("market") != "KR":
                continue
            sym = str(it.get("sym") or "").strip()
            code = sym.split(".")[0].strip()
            if not sym or not code:
                continue
            kr_metas.append({"sym": sym, "code": code, "name": it.get("name") or sym})
    except Exception as e:  # noqa: BLE001
        print("KR list load failed: %s: %s" % (type(e).__name__, e), flush=True)
        kr_metas = []

    prev_items = {}
    if os.path.exists(OUT_PATH):
        try:
            with open(OUT_PATH, encoding="utf-8") as f:
                prev_json = json.load(f)
            if isinstance(prev_json.get("items"), dict):
                prev_items = prev_json["items"]
        except Exception:  # noqa: BLE001
            prev_items = {}

    # v44-21: 공식 공시 고정 항목은 절대 덮어쓰지 않는다 — 조회 대상에서 빼고 기존 항목을 통째로 보존
    target_syms = set(m["sym"] for m in us_metas) | set(m["sym"] for m in kr_metas)
    protected_syms = [k for k, it in prev_items.items() if is_protected_item(it)]
    protected_set = set(protected_syms)

    t0 = time.time()
    nasdaq_on = probe_nasdaq()
    print("nasdaq probe: %s" % ("ok" if nasdaq_on else "blocked/skipped"), flush=True)

    results, failed = {}, {}
    us_run = [m for m in us_metas if m["sym"] not in protected_set]
    kr_run = [m for m in kr_metas if m["sym"] not in protected_set]
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futs = {}
        for m in us_run:
            futs[pool.submit(fetch_symbol, m, nasdaq_on)] = m["sym"]
        for m in kr_run:
            futs[pool.submit(fetch_krx_symbol, m)] = m["sym"]
        for fut in as_completed(futs):
            sym = futs[fut]
            try:
                _, res, err = fut.result()
            except Exception as e:  # noqa: BLE001
                res, err = None, "%s: %s" % (type(e).__name__, e)
            if res:
                results[sym] = res
            else:
                failed[sym] = err
                print("FAIL", sym, err, flush=True)

    now = datetime.now(KST)
    now_iso = now.isoformat(timespec="seconds")
    checked_iso = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    as_of = now.strftime("%Y-%m-%d")

    items = {}
    stale, src_counts = [], {}
    ok_us, ok_kr = [], []
    for meta in us_metas:
        sym = meta["sym"]
        if sym in protected_set and sym in prev_items:
            continue  # 아래 보존 단계에서 그대로 복원
        r = results.get(sym)
        if r:
            evs = r["events"]
            src = r["source"]
            src_counts[src] = src_counts.get(src, 0) + 1
            items[sym] = {
                "symbol": sym,
                "ticker": sym,
                "name": meta.get("name") or sym,
                "market": "US",
                "currency": "USD",
                "source": src,
                "updatedAt": now_iso,
                "checkedAt": checked_iso,
                "events": evs,
            }
            ok_us.append(sym)
        elif sym in prev_items and prev_items[sym].get("events"):
            it = dict(prev_items[sym])
            it["stale"] = True
            it.setdefault("symbol", sym)
            it.setdefault("ticker", sym)
            it.setdefault("market", "US")
            it.setdefault("checkedAt", checked_iso)
            items[sym] = it
            stale.append(sym)
        else:
            continue

    for meta in kr_metas:
        sym = meta["sym"]
        if sym in protected_set and sym in prev_items:
            continue  # 아래 보존 단계에서 그대로 복원
        r = results.get(sym)
        if r:
            evs = r["events"]
            src = r["source"]
            src_counts[src] = src_counts.get(src, 0) + 1
            items[sym] = {
                "symbol": sym,
                "ticker": sym,
                "name": meta.get("name") or sym,
                "market": "KR",
                "currency": "KRW",
                "source": src,
                "updatedAt": now_iso,
                "checkedAt": checked_iso,
                "events": evs,
            }
            ok_kr.append(sym)
        elif sym in prev_items and prev_items[sym].get("events"):
            it = json.loads(json.dumps(prev_items[sym]))
            it["stale"] = True
            it.setdefault("symbol", sym)
            it.setdefault("ticker", sym)
            it.setdefault("market", "KR")
            it.setdefault("currency", "KRW")
            it.setdefault("checkedAt", checked_iso)
            items[sym] = it
            stale.append(sym)
        else:
            continue

    # v44-21: 공식 공시 고정 항목 보존 — 다른 소스가 어떤 값을 내려주든 기존 항목을 손대지 않고 그대로 복원.
    #          (대상 목록 밖에 있는 보존 항목도 잃지 않도록 함께 복원)
    protected_kept = []
    for k in protected_syms:
        if k in items:
            continue
        it = prev_items.get(k)
        if not isinstance(it, dict) or not it.get("events"):
            continue
        kept = json.loads(json.dumps(it))
        kept.setdefault("symbol", k)
        kept.setdefault("ticker", kept.get("symbol") or k)
        kept.setdefault("currency", "KRW" if kept.get("market") == "KR" else "USD")
        kept.setdefault("checkedAt", kept.get("updatedAt") or checked_iso)
        items[k] = kept
        protected_kept.append(k)

    # 종전 버전 호환: 보존 대상이 아닌 기존 KR 항목(목록 밖 수동 항목)은 잃지 않도록 유지
    extra_kr_kept = []
    for k, it in prev_items.items():
        if k in items or k in protected_set or not isinstance(it, dict):
            continue
        if it.get("market") == "KR" and it.get("events") and k not in target_syms:
            kept = json.loads(json.dumps(it))
            kept.setdefault("symbol", k)
            kept.setdefault("ticker", kept.get("symbol") or k)
            kept.setdefault("currency", "KRW")
            kept.setdefault("checkedAt", kept.get("updatedAt") or checked_iso)
            items[k] = kept
            extra_kr_kept.append(k)

    if not results and prev_items:
        print("no symbol fetched this run — keeping previous %s untouched" % OUT_PATH)
        return 0

    upcoming = 0
    for it in items.values():
        if any(e.get("exDate", "") >= as_of or (e.get("payDate") and e["payDate"] >= as_of)
               for e in it.get("events", [])):
            upcoming += 1

    kr_failed = [s for s in failed if any(m["sym"] == s for m in kr_metas)]
    us_failed = [s for s in failed if s not in kr_failed]

    payload = {
        "version": "v44-21",
        "updatedAt": now_iso,
        "asOf": as_of,
        "source": "StockAnalysis dividend history pages (87 US tickers) + StockAnalysis KRX pages (33 KR tickers)"
                  + (" + Nasdaq public quote API (merged)" if nasdaq_on else " · Nasdaq API unreachable (skipped)"),
        "sources": src_counts,
        "nasdaqProbe": "ok" if nasdaq_on else "blocked",
        "note": "확정 배당락일(exDate)·기준일(recordDate)·지급일(payDate)·주당 배당금(amount) · 최근 이력 + 공시된 예정 일정 · 미국 87종(USD) + 국내 33종(KRW) · "
                + SCHEMA_NOTE + " · " + NOTE_KR + " · 투자 권유 아님",
        "count": len(items),
        "usCount": len(ok_us),
        "krCount": len(ok_kr),
        "protectedCount": len(protected_kept),
        "protected": protected_kept,
        "staleCount": len(stale),
        "failedCount": len(failed),
        "upcomingCount": upcoming,
        "items": items,
    }
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    tmp_path = OUT_PATH + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    os.replace(tmp_path, OUT_PATH)

    print("wrote %s — %d items (US ok %d/%d · KR ok %d/%d · protected %d · stale %d · failed %d [US %d · KR %d] · extra KR kept %d) · upcoming %d · sources %s · %.1fs" % (
        OUT_PATH, len(items), len(ok_us), len(us_metas), len(ok_kr), len(kr_metas), len(protected_kept),
        len(stale), len(failed), len(us_failed), len(kr_failed), len(extra_kr_kept), upcoming,
        json.dumps(src_counts, ensure_ascii=False), time.time() - t0), flush=True)
    if protected_kept:
        print("protected (공식 공시 보존):", ", ".join(protected_kept), flush=True)
    if failed:
        print("failed symbols:", ", ".join("%s(%s)" % (k, v) for k, v in list(failed.items())[:20]), flush=True)
    for s in ("JEPQ", "SCHD", "O", "458730.KS", "486290.KS", "0052D0.KS", "088980.KS"):
        if s in items:
            print("sample %s:" % s, json.dumps(items[s]["events"][-3:], ensure_ascii=False), "| source", items[s].get("source"), flush=True)
    if "088980.KS" in items:
        print("protected 088980.KS:", json.dumps(items["088980.KS"], ensure_ascii=False), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
