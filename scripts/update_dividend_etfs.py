#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""로냥랩 배당 연구소 v44-23 — 배당 ETF·개별주 276종 일일 데이터 갱신 스크립트.

- 입력: data/etf-universe.json (종목·분류·별칭·assetType("etf"|"stock") 등 고정 메타데이터, 276종)
- 출력: data/dividend-etfs.json (배당수익률·1년 수익률·TTM 배당·배당 5년 성장률·1억 월 세후 등 · 모든 항목에 assetType 포함)
- 데이터: Yahoo Finance chart API (v8/finance/chart, range=5y, interval=1wk, events=div)
  · 추가 패키지 없이 파이썬 표준 라이브러리(urllib)만으로 동작합니다. (100% 무료)
  · 4개 워커로 나눠 요청하고 요청 사이에 짧은 지연을 둬서 속도 제한을 피합니다.
  · 조회에 실패한 종목은 직전 data/dividend-etfs.json의 값을 그대로 유지합니다(stale=true).

배당수익률(yieldPct) = 최근 1년 실제 지급 배당(TTM) ÷ 현재가
1년 수익률(return1yPct) = 배당 재투자(수정종가) 기준 최근 1년
divGrowth5y = 첫 1년 TTM → 최근 1년 TTM 연평균 성장률(≈5년 CAGR, 기록 3.5년 미만이면 null)
monthlyAfterTaxPer100m = 1억 원 투자 시 월 세후 배당(미국 15% · 국내 15.4% 원천징수 차감) 원
"""
import json
import math
import os
import random
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UNIVERSE_PATH = os.path.join(ROOT, "data", "etf-universe.json")
OUT_PATH = os.path.join(ROOT, "data", "dividend-etfs.json")

KST = timezone(timedelta(hours=9))
DAY = 86400
HOSTS = ["https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com"]
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36")
TAX_US = 0.15      # 미국 직투 15% 선원천징수
TAX_KR = 0.154     # 국내 상장 14% + 지방소득세 1.4%
WORKERS = 4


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


def http_json(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return json.loads(res.read().decode("utf-8"))


def fetch_chart(sym):
    last_err = None
    for attempt in range(3):
        host = HOSTS[(attempt + (hash(sym) & 1)) % 2]
        url = (f"{host}/v8/finance/chart/{sym}"
               "?range=5y&interval=1wk&events=div%2Csplit")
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
    ttm = sum(a for t, a in divs if t > last_t - 365 * DAY)
    cnt = sum(1 for t, _ in divs if t > last_t - 365 * DAY)
    if not (price > 0) or ttm <= 0:
        return None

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

    # 배당 성장률(≈5년 CAGR): 기록의 첫 1년 TTM → 최근 1년 TTM
    growth = None
    first_t = divs[0][0] if divs else None
    if first_t is not None:
        span_y = (last_t - first_t) / (365.0 * DAY)
        if span_y >= 3.5:
            first_ttm = sum(a for t, a in divs if first_t <= t <= first_t + 365 * DAY)
            if first_ttm > 0:
                growth = ((ttm / first_ttm) ** (1.0 / span_y) - 1.0) * 100.0

    cur = str(meta.get("currency") or "USD").upper()
    return {
        "cur": cur,
        "price": round(price, 4),
        "ttmDiv": round(ttm, 4),
        "freqCount": cnt,
        "yieldPct": round(ttm / price * 100.0, 2),
        "return1yPct": round(r1y, 2),
        "divGrowth5y": (round(growth, 1) if growth is not None and abs(growth) < 999 else None),
        "asOf": time.strftime("%Y-%m-%d", time.gmtime(last_t)),
        "nameEn": (meta.get("longName") or meta.get("shortName") or "").strip(),
    }


def fetch_item(meta):
    sym = meta["sym"]
    time.sleep(random.uniform(0.05, 0.35))
    m = compute_metrics(fetch_chart(sym))
    return sym, m


def build_item(meta, m, prev):
    market = meta["market"]
    out = dict(meta)
    # v44-23: 랭킹 [전체 | ETF | 개별주] 필터용 — 모든 항목에 assetType("etf" | "stock")을 정확히 부여
    out["assetType"] = "stock" if str(meta.get("assetType") or "").lower() == "stock" else "etf"
    if m is None:
        if not prev:
            return None
        out.update({k: prev.get(k) for k in (
            "nameEn", "freq", "freqCount", "yieldPct", "return1yPct", "ttmDiv",
            "price", "cur", "asOf", "divGrowth5y", "monthlyAfterTaxPer100m")})
        out["stale"] = True
        return out
    tax = TAX_US if market == "US" else TAX_KR
    monthly = int(round(100_000_000 * (m["yieldPct"] / 100.0) * (1.0 - tax) / 12.0))
    out.update({
        "nameEn": m["nameEn"],
        "freq": freq_label(m["freqCount"]),
        "freqCount": m["freqCount"],
        "yieldPct": m["yieldPct"],
        "return1yPct": m["return1yPct"],
        "ttmDiv": m["ttmDiv"],
        "price": m["price"],
        "cur": m["cur"],
        "asOf": m["asOf"],
        "divGrowth5y": m["divGrowth5y"],
        "monthlyAfterTaxPer100m": monthly,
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

    items, stale, skipped = [], [], []
    for meta in metas:
        it = build_item(meta, results.get(meta["sym"]), prev_map.get(meta["sym"]))
        if it is None:
            print("SKIP (no TTM dividend / no data, no previous):", meta["sym"])
            skipped.append(meta["sym"])
            continue
        if it.get("stale"):
            stale.append(meta["sym"])
        items.append(it)

    items.sort(key=lambda x: x.get("popularity", 999))
    as_of = max((it["asOf"] for it in items if it.get("asOf")), default="")
    now = datetime.now(KST)
    n_etf = sum(1 for it in items if it.get("assetType") == "etf")
    n_stock = sum(1 for it in items if it.get("assetType") == "stock")
    payload = {
        "version": "v44-23",
        "asOf": as_of,
        "updatedAt": now.isoformat(timespec="seconds"),
        "source": "Yahoo Finance chart API (5y weekly, TTM dividends)",
        "note": ("배당수익률=최근 1년 지급 배당(TTM)÷현재가 · 1년 수익률=배당 재투자 기준 · "
                 "1억 월 세후=미국 15%·국내 15.4% 원천징수 후 · ETF·개별주(리츠·BDC 포함) 혼합 · 투자 권유 아님"),
        "count": len(items),
        "etfCount": n_etf,
        "stockCount": n_stock,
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
    print("wrote %s — %d/%d items (ETF %d · 개별주 %d) · asOf %s · stale %d · failed %d · skipped %d" % (
        OUT_PATH, len(items), len(metas), n_etf, n_stock, as_of, len(stale), len(failed), len(skipped)))
    if stale:
        print("stale:", ", ".join(stale))
    if skipped:
        print("skipped (TTM 배당 없음·조회 실패, 직전 값 없음):", ", ".join(skipped))
    return 0


if __name__ == "__main__":
    sys.exit(main())
