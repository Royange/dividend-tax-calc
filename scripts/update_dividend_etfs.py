#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""로냥랩 배당 연구소 v44-65 — 배당 ETF·개별주 318종 일일 데이터 갱신 스크립트.

- 입력: data/etf-universe.json (종목·분류·별칭·assetType("etf"|"stock") 등 고정 메타데이터, 318종)
- 출력: data/dividend-etfs.json (배당수익률·1년 수익률·TTM 배당·배당 5년 성장률·시가총액·1억 월 세후 등 · 모든 항목에 assetType 포함)
- 데이터: Yahoo Finance chart API (v8/finance/chart, range=10y, interval=1wk, events=div,split)
  · 추가 패키지 없이 파이썬 표준 라이브러리(urllib)만으로 동작합니다. (100% 무료)
  · 4개 워커로 나눠 요청하고 요청 사이에 짧은 지연을 둬서 속도 제한을 피합니다.
  · 조회에 실패한 종목은 직전 data/dividend-etfs.json의 값을 그대로 유지합니다(stale=true).
- 시가총액(marketCap): Yahoo v7 quote 의 주식 marketCap · ETF `netAssets`(순자산)를 종목 통화 그대로 저장.
  · 쿠키+crumb 이 필요한 공개 엔드포인트라 실패하면 직전 값 유지, 없으면 null(없는 종목은 정렬에서 하단 배치).
  · 국내 ETF는 Yahoo 가 순자산을 주지 않아 null 로 둡니다(추정값을 넣지 않음).

v44-55 계산 규칙 (2026-12-30 수정)
- Yahoo chart 의 dividends 금액은 액면분할(split) 보정된 값입니다(예: SCHD 2024-10 3:1 분할 후 과거 배당도 1/3 로 조정 · 2022 년 0.1727 = 분할 전 0.518 ÷ 3).
  따라서 별도 분할 보정은 하지 않습니다.
- TTM 배당 = 최근 365일(+12시간 경계 허용) 지급 배당 합계. 연말 배당락(국내 12/29) 경계에서 1년 전 배당이 빠지거나
  같은 연간 주기의 배당이 겹쳐 들어가지 않도록, 최근 지급 간격 평균으로 추정한 연간 지급 횟수(k)를 넘는 맨 앞 배당은 제거합니다.
- divGrowth5y = 약 5년 전 TTM → 최근 TTM 의 연평균 성장률(CAGR).
  · TTM 은 '최근 k 회 지급 배당 합계'(k = 직전 8개 지급 간격 평균으로 추정한 연간 지급 횟수)로 계산 —
    분기 배당에서 1년 창에 5회가 들어가 성장률이 0.1% 로 눌리던 버그를 수정(v44-55, SCHD 0.1% → 7.1%).
  · 기준점은 최근 지급일 − 5년에 가장 가까운 지급일. 기록이 5년 미만이면 첫 지급일부터 1년 안의 TTM 을 기준으로 하고,
    비교 기간(년)이 2.5년 미만이면 null.
- 1년 수익률(return1yPct) = 배당 재투자(수정종가) 기준 최근 1년
- monthlyAfterTaxPer100m = 1억 원 투자 시 월 세후 배당(미국 15% · 국내 15.4% 원천징수 차감) 원

v44-65 추가 (무배당 종목 포함)
- QQQ · QQQM · SPLG · VTI · 레버리지(QLD·TQQQ·SOXL 등) · 금·은·원자재(GLD·SLV·DBC 등) ·
  헤지(KMLM·BTAL·NTSX 등) · 절세대체(BOXX·BRK-B)처럼 최근 1년 배당이 없는 종목도
  시세·1년 수익률·시총은 그대로 수집해 items 에 포함합니다.
  · 배당이 없으면 yieldPct=0, ttmDiv=0, freqCount=0, freq="—", divGrowth5y=null, monthlyAfterTaxPer100m=0.
  · 조회 실패(네트워크·응답 없음)일 때만 직전 값 유지(stale) 또는 제외합니다.
"""
import http.cookiejar
import json
import math
import os
import random
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UNIVERSE_PATH = os.path.join(ROOT, "data", "etf-universe.json")
OUT_PATH = os.path.join(ROOT, "data", "dividend-etfs.json")

KST = timezone(timedelta(hours=9))
DAY = 86400
YEAR = 365.25 * DAY
FIVE_Y = 5 * YEAR
TTM_SLACK = 12 * 3600  # 연말 배당락 경계(12/29) 허용
HOSTS = ["https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com"]
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36")
TAX_US = 0.15      # 미국 직투 15% 선원천징수
TAX_KR = 0.154     # 국내 상장 14% + 지방소득세 1.4%
WORKERS = 4

# v44-92: Yahoo 이벤트 이력만으로는 고칠 수 없는 지급 주기 수동 보정 (sym -> (표시 라벨, 빈도 표시값))
FREQ_OVERRIDE = {
    "HDV": ("분기배당", 4),   # iShares Core High Dividend — 분기(3·6·9·12월). Yahoo 최근 1년 이벤트가 8회로 잡혀 월배당으로 오표기됨
}


def freq_label(count):
    if count >= 7:
        return "월배당"
    if count == 6:
        return "격월배당"
    if count >= 4:
        return "분기배당"
    if count == 3:
        return "연 3회"
    if count == 2:
        return "반기배당"
    if count == 1:
        return "연배당"
    return "—"


def http_json(url, opener=None, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    if opener is not None:
        with opener.open(req, timeout=timeout) as res:
            return json.loads(res.read().decode("utf-8"))
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return json.loads(res.read().decode("utf-8"))


def fetch_chart(sym):
    last_err = None
    for attempt in range(3):
        host = HOSTS[(attempt + (hash(sym) & 1)) % 2]
        url = (f"{host}/v8/finance/chart/{sym}"
               "?range=10y&interval=1wk&events=div%2Csplit")
        try:
            j = http_json(url)
            res = (j.get("chart") or {}).get("result")
            if res:
                return res[0]
            last_err = "empty result: %s" % ((j.get("chart") or {}).get("error"),)
        except Exception as e:  # noqa: BLE001
            last_err = str(e)
        time.sleep(1.0 + attempt * 1.5)
    return {"error": last_err or "unknown"}


def _k_at(divs, idx, lookback=8):
    """idx 시점까지의 최근 지급 간격 평균으로 추정한 연간 지급 횟수 k (1~60)."""
    if idx < 1:
        return 1
    gaps = [(divs[i][0] - divs[i - 1][0]) / DAY for i in range(max(1, idx - lookback + 1), idx + 1)]
    if not gaps:
        return 1
    mean = sum(gaps) / len(gaps)
    if mean <= 0:
        return 1
    return max(1, min(60, int(round(365.25 / mean))))


def _ttm_at(divs, idx):
    """idx 지급일까지의 TTM = 최근 k 회 지급 배당 합계 (k = 이 시점의 연간 지급 횟수)."""
    k = min(_k_at(divs, idx), idx + 1)
    return sum(a for _, a in divs[idx - k + 1:idx + 1]), k


def compute_growth_5y(divs):
    """약 5년 배당 성장률(CAGR %) — divs: [(timestamp, amount), ...] 오름차순."""
    if len(divs) < 2:
        return None
    idx = len(divs) - 1
    t_last = divs[idx][0]
    cur, kc = _ttm_at(divs, idx)
    if cur <= 0:
        return None
    anchor = t_last - FIVE_Y
    j = min(range(len(divs)), key=lambda i: abs(divs[i][0] - anchor))
    years = (t_last - divs[j][0]) / YEAR
    if years >= 4.5 and j >= 1:
        first, _kf = _ttm_at(divs, j)
    else:
        # 기록이 5년 미만(또는 기준점 부근에 지급이 거의 없음): 첫 지급일부터 1년 안의 TTM 을 기준으로
        first_t = divs[0][0]
        j = 0
        for i2, (t2, _a2) in enumerate(divs):
            if t2 <= first_t + 365 * DAY:
                j = i2
            else:
                break
        if j < 1:
            return None
        first, _kf = _ttm_at(divs, j)
        years = (t_last - divs[j][0]) / YEAR
    if years < 2.5 or first <= 0:
        return None
    growth = ((cur / first) ** (1.0 / years) - 1.0) * 100.0
    if not isfinite(growth) or abs(growth) >= 999:
        return None
    return round(growth, 1)


def isfinite(x):
    try:
        return math.isfinite(float(x))
    except (TypeError, ValueError):
        return False


def compute_metrics(res):
    """Yahoo chart 응답 → 배당 지표 dict. 실패 시 None."""
    if not res or res.get("error"):
        return None
    meta = res.get("meta") or {}
    ts = res.get("timestamp") or []
    quote = ((res.get("indicators") or {}).get("quote") or [{}])[0]
    closes = quote.get("close") or []
    adj = (((res.get("indicators") or {}).get("adjclose") or [{}])[0]).get("adjclose") or []
    if not ts or not closes:
        return None
    i = len(ts) - 1
    while i >= 0 and (closes[i] is None or not (closes[i] > 0)):
        i -= 1
    if i < 10:
        return None
    last_t = int(ts[i])
    price = float(closes[i])

    divs = []
    for d in ((res.get("events") or {}).get("dividends") or {}).values():
        amt, dt = d.get("amount"), d.get("date")
        if amt is not None and dt is not None and amt > 0 and int(dt) <= last_t:
            divs.append((int(dt), float(amt)))
    divs.sort()

    # v44-55: TTM = 최근 365일(+12시간 경계 허용) 지급 배당 합계 —
    #   연말 배당락(국내 12/29) 경계에서 1년 전 배당이 빠지거나 같은 연간 주기 배당이 겹치지 않도록
    #   연간 지급 횟수(k)를 넘는 맨 앞 배당은 제거합니다.
    cut = last_t - 365 * DAY
    window = [(t, a) for t, a in divs if t > cut - TTM_SLACK]
    k_trim = _k_at(divs, len(divs) - 1) if divs else 1
    while len(window) > k_trim and window and window[0][0] <= cut:
        window.pop(0)
    ttm = sum(a for _, a in window)
    cnt = len(window)
    # v44-65: 최근 1년 배당이 없어도(무배당 종목) 시세·수익률은 수집한다 (yieldPct 0 · 성장률 null)
    if not (price > 0):
        return None
    if ttm <= 0:
        ttm = 0.0
        cnt = 0

    # v44-92: 지급 주기 판정 — 최근 1년 '지급 횟수'만 보면 창 경계에서 분기배당의 마지막 1회가 빠져
    #   '연 3회'로, 소액 특별배당이 섞이면 '격월배당'으로 잘못 잡힌다. 소액 특별배당(금액 중앙값의 20% 미만)을
    #   빼고 남은 규칙 배당 간격의 중앙값으로 주기를 추정한다. (예: HDV·VYM·OBDC·TSLX → 분기배당)
    freq = freq_label(cnt)
    win_reg = []
    if window:
        amts = sorted(a for _, a in window)
        med_amt = amts[len(amts) // 2]
        win_reg = [(t, a) for t, a in window if a >= med_amt * 0.2]
    if cnt == 0:
        freq = "—"
    elif len(win_reg) >= 2:
        gaps = sorted((win_reg[i][0] - win_reg[i - 1][0]) / DAY for i in range(1, len(win_reg)))
        g = gaps[len(gaps) // 2]
        if g <= 45:
            freq = "월배당"
        elif g <= 75:
            freq = "격월배당"
        elif g <= 135:
            freq = "분기배당"
        elif g <= 250:
            freq = "반기배당"
        else:
            freq = "연배당"

    # 1년 수익률(수정종가 = 배당 재투자 가정)
    target = last_t - 365 * DAY
    best_diff, bi = float("inf"), 0
    for k, t in enumerate(ts):
        if t is None or k > i:
            continue
        if adj and k < len(adj) and adj[k] and abs(t - target) < best_diff:
            best_diff, bi = abs(t - target), k
    a0 = float(adj[bi]) if adj and bi < len(adj) and adj[bi] else float(closes[bi])
    a1 = float(adj[i]) if adj and i < len(adj) and adj[i] else price
    r1y = (a1 / a0 - 1.0) * 100.0 if a0 > 0 else 0.0

    growth = compute_growth_5y(divs) if ttm > 0 else None   # v44-65: 무배당(TTM 0)이면 성장률 null

    cur = str(meta.get("currency") or "USD").upper()
    return {
        "cur": cur,
        "price": round(price, 4),
        "ttmDiv": round(ttm, 4),
        "freqCount": cnt,
        "freq": freq,
        "yieldPct": round(ttm / price * 100.0, 2),
        "return1yPct": round(r1y, 2),
        "divGrowth5y": growth,
        "asOf": time.strftime("%Y-%m-%d", time.gmtime(last_t)),
        "nameEn": (meta.get("longName") or meta.get("shortName") or "").strip(),
    }


def fetch_market_caps(syms):
    """Yahoo v7 quote 에서 시가총액(주식 marketCap · ETF netAssets)을 가져옵니다.
    쿠키+crumb이 필요한 공개 엔드포인트 — 실패하면 빈 dict."""
    out = {}
    try:
        cj = http.cookiejar.CookieJar()
        opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
        opener.addheaders = [("User-Agent", UA)]
        try:
            opener.open("https://fc.yahoo.com", timeout=15).read()
        except Exception:  # noqa: BLE001
            pass
        req = urllib.request.Request("https://query1.finance.yahoo.com/v1/test/getcrumb",
                                     headers={"User-Agent": UA})
        with opener.open(req, timeout=15) as r:
            crumb = r.read().decode("utf-8").strip()
        if not crumb or len(crumb) > 40:
            return out
    except Exception as e:  # noqa: BLE001
        print("marketCap: crumb 실패 —", e)
        return out
    batch = 25
    for i in range(0, len(syms), batch):
        chunk = syms[i:i + batch]
        url = ("https://query1.finance.yahoo.com/v7/finance/quote?symbols="
               + urllib.parse.quote(",".join(chunk)) + "&crumb=" + urllib.parse.quote(crumb))
        try:
            j = http_json(url, opener=opener)
            for it in (j.get("quoteResponse") or {}).get("result", []):
                sym = it.get("symbol")
                mc = it.get("marketCap") or it.get("netAssets")
                if sym and mc:
                    out[sym] = int(mc)
        except Exception as e:  # noqa: BLE001
            print("marketCap: batch 실패", i, e)
        time.sleep(0.3)
    return out


def fetch_item(meta):
    sym = meta["sym"]
    ysym = meta.get("yahoo") or sym   # v44-65: Yahoo 티커가 바뀐 종목(SPLG→SPYM)은 대체 티커로 조회
    time.sleep(random.uniform(0.05, 0.35))
    m = compute_metrics(fetch_chart(ysym))
    return sym, m


def build_item(meta, m, prev, mcap):
    market = meta["market"]
    out = dict(meta)
    out.pop("yahoo", None)
    # v44-23: 랭킹 [전체 | ETF | 개별주] 필터용 — 모든 항목에 assetType("etf" | "stock")을 정확히 부여
    out["assetType"] = "stock" if str(meta.get("assetType") or "").lower() == "stock" else "etf"
    if m is None:
        if not prev:
            return None
        out.update({k: prev.get(k) for k in (
            "nameEn", "freq", "freqCount", "yieldPct", "return1yPct", "ttmDiv",
            "price", "cur", "asOf", "divGrowth5y", "monthlyAfterTaxPer100m", "marketCap")})
        if mcap is not None:
            out["marketCap"] = mcap
        out["stale"] = True
        return out
    tax = TAX_US if market == "US" else TAX_KR
    monthly = int(round(100_000_000 * (m["yieldPct"] / 100.0) * (1.0 - tax) / 12.0))
    out.update({
        "nameEn": m["nameEn"],
        "freq": FREQ_OVERRIDE.get(meta["sym"], (m.get("freq") or freq_label(m["freqCount"]), None))[0],
        "freqCount": FREQ_OVERRIDE.get(meta["sym"], (None, m["freqCount"]))[1],
        "yieldPct": m["yieldPct"],
        "return1yPct": m["return1yPct"],
        "ttmDiv": m["ttmDiv"],
        "price": m["price"],
        "cur": m["cur"],
        "asOf": m["asOf"],
        "divGrowth5y": m["divGrowth5y"],
        "monthlyAfterTaxPer100m": monthly,
        "marketCap": mcap if mcap is not None else (prev.get("marketCap") if prev else None),
    })
    return out


def main():
    with open(UNIVERSE_PATH, encoding="utf-8") as f:
        universe = json.load(f)
    metas = universe["items"]

    prev_map = {}
    if os.path.exists(OUT_PATH):
        try:
            with open(OUT_PATH, encoding="utf-8") as f:
                prev_json = json.load(f)
            prev_map = {it["sym"]: it for it in prev_json.get("items", [])}
        except Exception:  # noqa: BLE001
            prev_map = {}

    results = {}
    failed = []
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futs = {pool.submit(fetch_item, m): m["sym"] for m in metas}
        for fut in as_completed(futs):
            sym = futs[fut]
            try:
                _, m = fut.result()
            except Exception as e:  # noqa: BLE001
                m = None
                print("ERR", sym, e)
            results[sym] = m
            if m is None:
                failed.append(sym)

    # v44-55: 시가총액(주식 marketCap · ETF netAssets) — 실패 종목은 직전 값 유지/null
    # v44-65: yahoo 대체 티커가 있는 종목(SPLG→SPYM)은 대체 티커로 조회해 원래 sym 키로 매핑
    cap_raw = fetch_market_caps([m.get("yahoo") or m["sym"] for m in metas])
    caps = {}
    for m in metas:
        ysym = m.get("yahoo") or m["sym"]
        if cap_raw.get(ysym) is not None:
            caps[m["sym"]] = cap_raw[ysym]

    items, stale, skipped = [], [], []
    for meta in metas:
        sym = meta["sym"]
        prev = prev_map.get(sym)
        mcap = caps.get(sym)
        if mcap is None and prev is not None:
            mcap = prev.get("marketCap")
        it = build_item(meta, results.get(sym), prev, mcap)
        if it is None:
            print("SKIP (no TTM dividend / no data, no previous):", sym)
            skipped.append(sym)
            continue
        if it.get("stale"):
            stale.append(sym)
        items.append(it)

    items.sort(key=lambda x: x.get("popularity", 999))
    as_of = max((it["asOf"] for it in items if it.get("asOf")), default="")
    now = datetime.now(KST)
    n_etf = sum(1 for it in items if it.get("assetType") == "etf")
    n_stock = sum(1 for it in items if it.get("assetType") == "stock")
    n_cap = sum(1 for it in items if it.get("marketCap"))
    payload = {
        "version": "v44-65",
        "asOf": as_of,
        "updatedAt": now.isoformat(timespec="seconds"),
        "source": "Yahoo Finance chart API (10y weekly, TTM dividends) · v7 quote (marketCap / netAssets)",
        "note": ("배당수익률=최근 1년 지급 배당(TTM)÷현재가 · 1년 수익률=배당 재투자 기준 · "
                 "5년 배당성장=약 5년 전 TTM 대비 연평균 성장률(지급 횟수 기준·액면분할 보정) · "
                 "1억 월 세후=미국 15%·국내 15.4% 원천징수 후 · ETF·개별주(리츠·BDC 포함) 혼합 · "
                 "marketCap=주식 시가총액·ETF 순자산(종목 통화, 일부 국내 ETF 는 null) · "
                 "무배당 종목은 yieldPct 0·divGrowth5y null · 투자 권유 아님"),
        "count": len(items),
        "etfCount": n_etf,
        "stockCount": n_stock,
        "marketCapCount": n_cap,
        "targetCount": len(metas),
        "skippedCount": len(skipped),
        "skipped": skipped,
        "staleCount": len(stale),
        "items": items,
    }
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    tmp_path = OUT_PATH + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    os.replace(tmp_path, OUT_PATH)
    print("wrote %s — %d/%d items (ETF %d · 개별주 %d · marketCap %d) · asOf %s · stale %d · failed %d · skipped %d" % (
        OUT_PATH, len(items), len(metas), n_etf, n_stock, n_cap, as_of, len(stale), len(failed), len(skipped)))
    if stale:
        print("stale:", ", ".join(stale))
    if skipped:
        print("skipped (TTM 배당 없음·조회 실패, 직전 값 없음):", ", ".join(skipped))
    return 0


if __name__ == "__main__":
    sys.exit(main())
