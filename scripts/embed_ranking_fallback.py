#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""로냥랩 v44-23 — data/dividend-etfs.json 스냅샷을 ranking.html 안에 심습니다.

- `/* RANKING_DATA_START */ … /* RANKING_DATA_END */` 사이의 UNIVERSE / FALLBACK 갱신
  · v44-23: UNIVERSE 각 항목에 assetType("etf" | "stock") 포함 — [전체 | ETF | 개별주] 필터용
- `<ol id="rankList">` 안 `<!-- RANKING_LIST_START -->…<!-- RANKING_LIST_END -->` 정적 목록(초기 인기순) 갱신
  · JS가 켜져 있으면 첫 렌더에서 바로 전체 행(펼침 상세 포함)으로 다시 그립니다.
  · JS가 없거나 크롤러가 읽을 때도 전체 종목 목록이 그대로 보이도록 하는 스냅샷입니다.
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(ROOT, "data", "dividend-etfs.json")
HTML_PATH = os.path.join(ROOT, "ranking.html")

DATA_RE = re.compile(r"/\* RANKING_DATA_START \*/.*?/\* RANKING_DATA_END \*/", re.S)
LIST_RE = re.compile(r"<!-- RANKING_LIST_START -->.*?<!-- RANKING_LIST_END -->", re.S)


def esc(s):
    return html.escape(str("" if s is None else s), quote=True).replace("&#x27;", "&#39;")


def json_compact(o):
    return json.dumps(o, ensure_ascii=False, separators=(",", ":"))


def chosung_char(ch):
    code = ord(ch)
    table = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"
    if 0xAC00 <= code <= 0xD7A3:
        return table[(code - 0xAC00) // 588]
    return ""


def monogram(it):
    t = it.get("ticker") or it["sym"]
    if re.match(r"^[0-9]", t):
        n = re.sub(r"\s+", "", it.get("name") or "")
        return (n[:1] or "#").upper()
    return t[:1].upper()


def freq_label(n):
    if n >= 7:
        return "월배당"
    if n == 6:
        return "격월배당"
    if n >= 4:
        return "분기배당"
    if n == 3:
        return "연 3회"
    if n == 2:
        return "반기배당"
    if n == 1:
        return "연배당"
    return "—"


def fmt_div(v, cur):
    if cur == "USD":
        s = f"{v:,.3f}".rstrip("0").rstrip(".")
        if len(s.split(".")[-1]) < 2 and "." in s:
            s += "0"
        return "$" + s
    return f"{round(v):,}원"


def fmt_price(v, cur):
    if cur == "USD":
        return f"${v:,.2f}"
    y = round(v * 100) / 100
    if abs(y - round(y)) < 1e-9:
        return f"{int(round(y)):,}원"
    return f"{y:,.2f}원"


def fmt_man_short(won):
    man = won / 10000.0
    if man >= 100:
        return f"{round(man):,}만"
    return f"{round(man * 10) / 10:,.1f}만"


def static_row(it):
    sym = it["sym"]
    is_us = it["market"] == "US"
    cur = "USD" if is_us else "KRW"
    badge = '<span class="rc-badge us">미국</span>' if is_us else '<span class="rc-badge kr">국내</span>'
    freq = it.get("freq") or freq_label(it.get("freqCount", 0))
    warn = '<span class="rc-warn">원금 손실 주의</span>' if it.get("yieldPct", 0) >= 15 else ''
    return (
        f'<li class="rc" data-sym="{esc(sym)}">'
        f'<button type="button" class="rc-head" aria-expanded="false" aria-controls="rcb-{esc(sym)}">'
        f'<span class="rc-mono{"" if is_us else " kr"}" aria-hidden="true">{esc(monogram(it))}</span>'
        f'<span class="rc-id">'
        f'<span class="rc-line1"><span class="rc-tkr">{esc(it.get("ticker") or sym)}</span>{badge}<span class="rc-freq">{esc(freq)}</span></span>'
        f'<span class="rc-name">{esc(it.get("name"))}</span>'
        f'{warn}'
        f'</span>'
        f'<span class="rc-right">'
        f'<span class="rc-y num">{it["yieldPct"]:.2f}%</span>'
        f'<span class="rc-m num">1억 월 {esc(fmt_man_short(it.get("monthlyAfterTaxPer100m", 0)))} (세후)</span>'
        f'</span>'
        f'<svg class="rc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
        f'</button></li>'
    )


def main():
    with open(DATA_PATH, encoding="utf-8") as f:
        ds = json.load(f)
    items = sorted(ds["items"], key=lambda x: x.get("popularity", 999))
    if len(items) < 50:
        print("too few items", len(items))
        return 1

        # JS로 심을 UNIVERSE (메타데이터)
    uni_lines = []
    for it in items:
        uni_lines.append(
            "{sym:%s,ticker:%s,name:%s,nameEn:%s,market:%s,category:%s,assetType:%s,isaEligible:%s,stableGrowth:%s,ultrashort:%s,aliases:%s,popularity:%d,freq:%s}" % (
                json_compact(it["sym"]), json_compact(it.get("ticker", "")), json_compact(it.get("name", "")),
                json_compact(it.get("nameEn", "")), json_compact(it["market"].lower()), json_compact(it.get("category", "")),
                json_compact("stock" if str(it.get("assetType") or "").lower() == "stock" else "etf"),
                "true" if it.get("isaEligible") else "false", "true" if it.get("stableGrowth") else "false",
                "true" if it.get("ultrashort") else "false", json_compact(it.get("aliases", [])),
                int(it.get("popularity", 999)), json_compact(it.get("freq", ""))))
    uni_js = "var UNIVERSE = [" + ",\n    ".join(uni_lines) + "];"

    fb_items = {}
    for it in items:
        g = it.get("divGrowth5y")
        fb_items[it["sym"]] = {
            "y": it.get("yieldPct", 0), "r": it.get("return1yPct", 0), "d": it.get("ttmDiv", 0),
            "c": it.get("freqCount", 0), "p": it.get("price", 0), "asOf": it.get("asOf", ""),
            "cur": it.get("cur", "USD" if it["market"] == "US" else "KRW"),
            "g": g, "m": it.get("monthlyAfterTaxPer100m", 0),
            "mc": int(it.get("marketCap") or 0),
        }
    fb_js = "var FALLBACK = " + json_compact({"asOf": ds.get("asOf", ""), "items": fb_items}) + ";"

    data_block = "/* RANKING_DATA_START */\n  " + uni_js + "\n  " + fb_js + "\n  /* RANKING_DATA_END */"

    with open(HTML_PATH, encoding="utf-8") as f:
        s = f.read()
    if not DATA_RE.search(s) or not LIST_RE.search(s):
        print("markers not found in ranking.html")
        return 1
    s = DATA_RE.sub(lambda m: data_block, s, count=1)

    # 정적 목록: 기본 정렬(시가총액·인기 순)과 같게
    by_pop = sorted(items, key=lambda x: (x.get("popularity", 999), -x["yieldPct"]))
    rows = "".join(static_row(it) for it in by_pop)
    s = LIST_RE.sub(lambda m: "<!-- RANKING_LIST_START -->" + rows + "<!-- RANKING_LIST_END -->", s, count=1)

    with open(HTML_PATH, "w", encoding="utf-8") as f:
        f.write(s)
    print("embedded %d items into ranking.html (%d chars)" % (len(items), len(s)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
