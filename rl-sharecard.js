/*
 * 배당연구소 — v44-81 포트폴리오 공유 카드 (window.RLShareCard)
 * ----------------------------------------------------------------------------
 * 1080×1350 (4:5) Canvas PNG — 카페·블로그·인스타·단톡방 공유용 시그니처 카드
 *  · 2테마: `deep`(딥그린 · 골드, 기본 시그니처) / `white`(클린 화이트)
 *  · 금액 숨기기: 원화·총자산 숫자는 `****원` 으로 가리고 비중% · 배당률% · 월별 막대만 표시
 *  · 구성: 헤더(골드 비커 + 배당연구소 + 기준일 + 내 배당 포트폴리오)
 *          → 연 예상 배당금(세후/세전 · 배당수익률 · 투자배당률) & 월 평균 / 총 평가액
 *          → 금융소득 2,000만 원 한도 게이지(딥그린 | 빨강 2색 + 세로 기준선 + 안전 구간/초과 배지)
 *          → 종목 도넛 + 범례(상위 8개 + 기타)
 *          → 1~12월 배당 막대(금액 공개 시 만원 단위 라벨)
 *          → 워터마크 `배당연구소 · ronyanglab.com`
 *  · 모달: 테마 칩 · 금액 숨기기 토글 · [이미지 저장 (PNG)] · [공유하기]
 *          닫기(X · 배경 탭 · 뒤로가기 · Esc) — RLBackStack(`rlShareCard`) 사용
 *
 * 사용:
 *   RLShareCard.open(function () { return payload; });
 *   payload = { date:"2026.12.31", tag:"내 배당 포트폴리오",
 *               totalValue, annualAfter, annualBefore, yieldPct, yocPct,
 *               limitAmount, limitMax, holdings:[{name, sym, weight}],
 *               monthsAfter:[12], monthsBefore:[12], count }
 */
(function (root) {
  "use strict";

  var W = 1080, H = 1350;
  var FIN_LIMIT = 20000000;
  var FONT = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", "Segoe UI", sans-serif';

  var THEMES = {
    deep: {
      bg1: "#0E3025", bg2: "#0B251C", bg3: "#081B14",
      ink: "#F6F1E4", sub: "#B7C8BE", faint: "#7F978B",
      gold: "#D9B84A", goldStrong: "#E7C766",
      line: "rgba(255,255,255,0.10)", frame: "rgba(212,175,55,0.30)",
      panel: "rgba(255,255,255,0.045)", panelBorder: "rgba(212,175,55,0.22)",
      track: "rgba(255,255,255,0.10)",
      gaugeBase: "#2E9B74", gaugeOver: "#E04A3F", mark: "rgba(255,255,255,0.92)",
      badgeSafeBg: "rgba(212,175,55,0.14)", badgeSafeBorder: "#C9A63C", badgeSafeText: "#F0D98A",
      badgeOverBg: "#D9443A", badgeOverBorder: "#D9443A", badgeOverText: "#FFFFFF",
      palette: ["#D4AF37", "#2E9B74", "#8FD0B2", "#E4C264", "#1F6B54", "#A9C2B6", "#B58B4C", "#4F8F7A", "#7C8F9B"],
      barOtherTop: "#D2B150", barOtherBot: "#9C7E30",
      barNowTop: "#F6E3A0", barNowBot: "#E2BE55",
      barValue: "#EAD48A", barMonth: "#9FB4A9", barMonthNow: "#F6EBD0",
      footer: "#D9B84A", logoBorder: "#D4AF37", logoBeaker: "#E2C15A"
    },
    white: {
      bg1: "#FFFFFF", bg2: "#FFFFFF", bg3: "#FCFDFC",
      ink: "#123C2D", sub: "#5E6E67", faint: "#8A9992",
      gold: "#A9822A", goldStrong: "#8C6D1F",
      line: "#E8EAE7", frame: "#E6DFC9",
      panel: "#FAFBF9", panelBorder: "#E3E7E2",
      track: "#E4EAE6",
      gaugeBase: "#123C2D", gaugeOver: "#D93A2F", mark: "#123C2D",
      badgeSafeBg: "#123C2D", badgeSafeBorder: "#123C2D", badgeSafeText: "#FFFFFF",
      badgeOverBg: "#D93A2F", badgeOverBorder: "#D93A2F", badgeOverText: "#FFFFFF",
      palette: ["#B08A2E", "#123C2D", "#2E8B67", "#C9A43A", "#5FA88B", "#7D8F86", "#8C6D3A", "#3F7A64", "#9AA7A1"],
      barOtherTop: "#D9C07A", barOtherBot: "#BFA153",
      barNowTop: "#1B5C46", barNowBot: "#123C2D",
      barValue: "#8C6D1A", barMonth: "#5E6E67", barMonthNow: "#123C2D",
      footer: "#A9822A", logoBorder: "#C9A43A", logoBeaker: "#D4AF37"
    }
  };

  var S = { open: false, theme: "deep", hidden: false, payload: null, texts: [], drawn: false };
  var M = null; /* 모달 DOM 캐시 */

  /* ---------------- 숫자 · 날짜 도우미 ---------------- */
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function comma(n) {
    n = Math.round(num(n));
    var neg = n < 0;
    var s = String(Math.abs(n));
    var out = "";
    for (var i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 3 === 0) out += ",";
      out += s.charAt(i);
    }
    return (neg ? "-" : "") + out;
  }
  function wonStr(n) { return comma(n) + "원"; }
  function todayDot() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
    return y + "." + (m < 10 ? "0" : "") + m + "." + (day < 10 ? "0" : "") + day;
  }
  function seoulMonthIndex() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCMonth();
  }
  /* 카드용 큰 금액 — 1억 이상은 '2억 5,600만원' 처럼 압축 */
  function shortWon(v) {
    v = Math.max(0, Math.round(num(v)));
    if (v >= 100000000) {
      var eok = Math.floor(v / 100000000);
      var man = Math.round((v % 100000000) / 10000);
      if (man >= 10000) { eok += 1; man = 0; }
      return eok + "억" + (man > 0 ? " " + comma(man) + "만원" : "원");
    }
    if (v >= 10000) return comma(Math.round(v / 10000)) + "만원";
    return wonStr(v);
  }

  /* ---------------- Canvas 기본 도우미 ---------------- */
  function rrPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }
  function rrBox(ctx, x, y, w, h, r, fill, stroke, lw) {
    rrPath(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; ctx.stroke(); }
  }
  function fitFont(ctx, text, maxW, weight, size, minSize) {
    var s = size, min = minSize || 16;
    while (s > min) {
      ctx.font = weight + " " + s + "px " + FONT;
      if (ctx.measureText(String(text)).width <= maxW) break;
      s -= 2;
    }
    ctx.font = weight + " " + s + "px " + FONT;
    return s;
  }
  function truncate(ctx, text, maxW) {
    text = String(text == null ? "" : text);
    if (ctx.measureText(text).width <= maxW) return text;
    var t = text;
    while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
    return t + "…";
  }
  /* 그린 글자는 검증용으로 모아 둔다 (window.__rlShareCardTexts) */
  function tx(ctx, str, x, y) {
    S.texts.push(String(str));
    ctx.fillText(String(str), x, y);
  }

  /* ---------------- 페이로드 정리 ---------------- */
  function normMonths(arr) {
    var out = [];
    for (var i = 0; i < 12; i++) out.push(Math.max(0, num(arr && arr[i])));
    return out;
  }
  function normPayload(p) {
    p = p || {};
    var holdings = [];
    var src = Array.isArray(p.holdings) ? p.holdings : [];
    for (var i = 0; i < src.length; i++) {
      var h = src[i] || {};
      var w = num(h.weight);
      if (!(w > 0)) continue;
      holdings.push({ name: String(h.name || h.sym || "종목"), sym: String(h.sym || ""), weight: w });
    }
    holdings.sort(function (a, b) { return b.weight - a.weight; });
    var totalValue = Math.max(0, Math.round(num(p.totalValue)));
    var annualAfter = Math.max(0, Math.round(num(p.annualAfter)));
    var annualBefore = Math.max(0, Math.round(num(p.annualBefore)));
    if (!(annualBefore > 0) && annualAfter > 0) annualBefore = Math.round(annualAfter / 0.85);
    if (!(annualAfter > 0) && annualBefore > 0) annualAfter = Math.round(annualBefore * 0.85);
    var yieldPct = num(p.yieldPct);
    if (!(yieldPct > 0) && totalValue > 0 && annualBefore > 0) yieldPct = annualBefore / totalValue * 100;
    var yocPct = num(p.yocPct);
    return {
      date: p.date ? String(p.date) : todayDot(),
      tag: p.tag ? String(p.tag) : "내 배당 포트폴리오",
      totalValue: totalValue,
      annualAfter: annualAfter,
      annualBefore: annualBefore,
      yieldPct: (isFinite(yieldPct) && yieldPct > 0) ? yieldPct : 0,
      yocPct: (isFinite(yocPct) && yocPct > 0 && yocPct < 1000) ? yocPct : 0,
      limitAmount: Math.max(0, Math.round(num(p.limitAmount))),
      limitMax: p.limitMax ? Math.max(1, Math.round(num(p.limitMax))) : FIN_LIMIT,
      monthsAfter: normMonths(p.monthsAfter),
      monthsBefore: normMonths(p.monthsBefore),
      holdings: holdings,
      count: p.count ? Math.round(num(p.count)) : holdings.length
    };
  }

  /* 상위 8개 + 기타 → 합 100.0% (소수 1자리, 큰 나머지부터 +0.1) */
  function buildSegments(holdings) {
    var list = [];
    for (var i = 0; i < holdings.length; i++) list.push({ name: holdings[i].name, sym: holdings[i].sym, weight: holdings[i].weight });
    if (!list.length) return [];
    if (list.length > 8) {
      var restW = 0;
      for (var k = 8; k < list.length; k++) restW += list[k].weight;
      list = list.slice(0, 8);
      list.push({ name: "기타 " + (holdings.length - 8) + "종목", sym: "", weight: restW });
    }
    var total = 0;
    for (var j = 0; j < list.length; j++) total += list[j].weight;
    if (!(total > 0)) return [];
    var tenths = [], floorSum = 0;
    for (var n = 0; n < list.length; n++) {
      var rawT = list[n].weight / total * 1000;
      var fl = Math.floor(rawT + 1e-9);
      tenths.push({ i: n, fl: fl, rem: rawT - fl });
      floorSum += fl;
    }
    var left = Math.max(0, 1000 - floorSum);
    var order = tenths.slice().sort(function (a, b) { return (b.rem - a.rem) || (a.i - b.i); });
    for (var o = 0; o < order.length && left > 0; o++) { tenths[order[o].i].fl += 1; left -= 1; }
    var out = [];
    for (var m = 0; m < list.length; m++) out.push({ name: list[m].name, sym: list[m].sym, w1: tenths[m].fl / 10, raw: list[m].weight / total * 100 });
    return out;
  }

  /* ---------------- 그리기 ---------------- */
  function drawBackground(ctx, th) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.bg1); g.addColorStop(0.55, th.bg2); g.addColorStop(1, th.bg3);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (S.theme === "deep") {
      var r1 = ctx.createRadialGradient(930, 70, 0, 930, 70, 720);
      r1.addColorStop(0, "rgba(214,178,74,0.20)"); r1.addColorStop(0.5, "rgba(214,178,74,0.06)"); r1.addColorStop(1, "rgba(214,178,74,0)");
      ctx.fillStyle = r1; ctx.fillRect(0, 0, W, H);
      var r2 = ctx.createRadialGradient(40, 1320, 0, 40, 1320, 560);
      r2.addColorStop(0, "rgba(46,155,116,0.18)"); r2.addColorStop(1, "rgba(46,155,116,0)");
      ctx.fillStyle = r2; ctx.fillRect(0, 0, W, H);
    } else {
      var r3 = ctx.createRadialGradient(950, 40, 0, 950, 40, 640);
      r3.addColorStop(0, "rgba(201,164,58,0.12)"); r3.addColorStop(0.6, "rgba(201,164,58,0.03)"); r3.addColorStop(1, "rgba(201,164,58,0)");
      ctx.fillStyle = r3; ctx.fillRect(0, 0, W, H);
    }
  }
  function drawLogo(ctx, x, y, th) {
    rrBox(ctx, x, y, 66, 66, 18, "#123C2D", th.logoBorder, 2);
    ctx.save();
    ctx.translate(x + 33, y + 33);
    ctx.fillStyle = th.logoBeaker;
    /* 비커 몸통 */
    ctx.beginPath();
    ctx.moveTo(-6, -15); ctx.lineTo(6, -15); ctx.lineTo(6, -3);
    ctx.lineTo(17, 12); ctx.quadraticCurveTo(20.5, 19, 13, 19);
    ctx.lineTo(-13, 19); ctx.quadraticCurveTo(-20.5, 19, -17, 12);
    ctx.lineTo(-6, -3); ctx.closePath(); ctx.fill();
    /* 입구 림 */
    rrPath(ctx, -9, -20, 18, 5.5, 2.6); ctx.fill();
    /* 거품 */
    ctx.beginPath(); ctx.arc(9, -24, 3.2, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(15.5, -17.5, 2.2, 0, 6.2832); ctx.fill();
    /* 비커 속 점 (로고 박스 색으로 뚫기) */
    ctx.fillStyle = "#123C2D";
    ctx.beginPath(); ctx.arc(-5, 10, 2.5, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(3.5, 6, 1.8, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  function render() {
    var p = S.payload;
    var cv = document.getElementById("rlShareCardCanvas");
    if (!p || !cv) return;
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    var ctx = cv.getContext("2d");
    if (!ctx) return;
    S.texts = [];
    var th = THEMES[S.theme] || THEMES.deep;
    var hid = !!S.hidden;
    var L = 84, R = 996, CW = R - L;

    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = "alphabetic";
    drawBackground(ctx, th);
    /* 얇은 프레임 */
    rrPath(ctx, 26, 26, W - 52, H - 52, 44);
    ctx.strokeStyle = th.frame; ctx.lineWidth = 2; ctx.stroke();

    /* ── 1. 헤더 ─────────────────────────────────────────── */
    drawLogo(ctx, L, 58, th);
    ctx.textAlign = "left";
    ctx.fillStyle = th.ink; ctx.font = "700 34px " + FONT;
    tx(ctx, "배당연구소", L + 82, 91);
    ctx.fillStyle = th.gold; ctx.font = "600 20px " + FONT;
    tx(ctx, p.tag, L + 83, 121);

    ctx.textAlign = "right";
    ctx.fillStyle = th.sub; ctx.font = "600 22px " + FONT;
    tx(ctx, p.date + " 기준", R, 91);
    ctx.strokeStyle = th.line; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(L, 150); ctx.lineTo(R, 150); ctx.stroke();

    /* ── 2. 메인 지표 ────────────────────────────────────── */
    var monthlyAfter = p.annualAfter / 12;
    rrBox(ctx, L, 178, 5, 26, 2.5, th.gold);
    ctx.textAlign = "left";
    ctx.fillStyle = th.sub; ctx.font = "600 26px " + FONT;
    tx(ctx, "연 예상 배당금 · 세후", L + 18, 200);

    var mainStr = hid ? "****원" : wonStr(p.annualAfter);
    ctx.fillStyle = th.ink;
    fitFont(ctx, mainStr, 584, "700", 86, 40);
    tx(ctx, mainStr, L, 296);

    var subParts = [];
    subParts.push("세전 " + (hid ? "****원" : wonStr(p.annualBefore)));
    subParts.push("배당수익률 " + p.yieldPct.toFixed(2) + "%");
    if (p.yocPct > 0) subParts.push("투자배당률 " + p.yocPct.toFixed(2) + "%");
    var subStr = subParts.join("  ·  ");
    ctx.fillStyle = th.sub;
    fitFont(ctx, subStr, 584, "600", 25, 16);
    tx(ctx, subStr, L, 348);

    /* 세로 구분선 + 오른쪽 보조 지표 (월 평균 · 총 평가액) */
    ctx.strokeStyle = th.line; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(704, 178); ctx.lineTo(704, 356); ctx.stroke();
    var RX = 726;
    ctx.textAlign = "left";
    ctx.fillStyle = th.sub; ctx.font = "600 22px " + FONT;
    tx(ctx, "월 평균", RX, 200);
    var monthStr = hid ? "****원" : wonStr(monthlyAfter);
    ctx.fillStyle = th.ink;
    fitFont(ctx, monthStr, R - RX, "700", 38, 20);
    tx(ctx, monthStr, RX, 246);
    ctx.fillStyle = th.sub; ctx.font = "600 22px " + FONT;
    tx(ctx, "총 평가액", RX, 302);
    var totStr = hid ? "****원" : shortWon(p.totalValue);
    ctx.fillStyle = th.ink;
    fitFont(ctx, totStr, R - RX, "600", 30, 18);
    tx(ctx, totStr, RX, 344);

    /* ── 3. 금융소득 2,000만 원 한도 게이지 ─────────────── */
    var gx = L, gy = 376, gw = CW, gh = 196;
    rrBox(ctx, gx, gy, gw, gh, 28, th.panel, th.panelBorder, 1.5);
    ctx.textAlign = "left";
    ctx.fillStyle = th.ink; ctx.font = "600 26px " + FONT;
    tx(ctx, "금융소득 2,000만 원 한도", gx + 28, gy + 48);

    var over = p.limitAmount > p.limitMax;
    var badgeTx = over ? "초과" : "안전 구간";
    ctx.font = "700 20px " + FONT;
    var bw = ctx.measureText(badgeTx).width + 34;
    var bx = gx + gw - 28 - bw, by = gy + 22, bh = 38;
    rrBox(ctx, bx, by, bw, bh, 19,
      over ? th.badgeOverBg : th.badgeSafeBg,
      over ? th.badgeOverBorder : th.badgeSafeBorder, 1.5);
    ctx.fillStyle = over ? th.badgeOverText : th.badgeSafeText;
    ctx.textAlign = "center";
    tx(ctx, badgeTx, bx + bw / 2, by + 26);

    /* 게이지: 트랙 최대 = 한도 × 1.25 → 한도 기준선이 80% 위치 */
    var tx0 = gx + 28, tx1 = gx + gw - 28, tw = tx1 - tx0;
    var ty = gy + 68, thh = 26;
    var scaleMax = p.limitMax * 1.25;
    var frac = scaleMax > 0 ? Math.max(0, p.limitAmount / scaleMax) : 0;
    var boundary = tx0 + tw * 0.8;
    rrBox(ctx, tx0, ty, tw, thh, 13, th.track, null, 0);
    ctx.save();
    rrPath(ctx, tx0, ty, tw, thh, 13); ctx.clip();
    var baseW = Math.min(frac, 0.8) * tw;
    if (baseW > 0) { ctx.fillStyle = th.gaugeBase; ctx.fillRect(tx0, ty, baseW, thh); }
    if (frac > 0.8) {
      var overW = Math.min(frac, 1) * tw - tw * 0.8;
      if (overW > 0) { ctx.fillStyle = th.gaugeOver; ctx.fillRect(boundary, ty, overW, thh); }
    }
    ctx.restore();
    /* 세로 기준선 */
    ctx.strokeStyle = th.mark; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(boundary, ty - 7); ctx.lineTo(boundary, ty + thh + 7); ctx.stroke();
    ctx.fillStyle = th.sub; ctx.font = "600 18px " + FONT; ctx.textAlign = "center";
    tx(ctx, "2,000만 원", boundary, ty + thh + 28);

    /* 게이지 아래 한 줄 */
    ctx.textAlign = "left";
    ctx.fillStyle = th.sub; ctx.font = "600 22px " + FONT;
    if (hid) {
      tx(ctx, "일반계좌 세전 연 배당 기준", tx0, gy + 162);
    } else {
      tx(ctx, "일반계좌 세전 연 배당 " + wonStr(p.limitAmount) + " / " + wonStr(p.limitMax), tx0, gy + 162);
      ctx.textAlign = "right";
      ctx.fillStyle = over ? th.gaugeOver : th.sub;
      tx(ctx, over ? ("한도 초과 " + wonStr(p.limitAmount - p.limitMax))
                   : ("한도까지 " + wonStr(p.limitMax - p.limitAmount) + " 남음"), tx1, gy + 162);
    }

    /* ── 4. 종목 도넛 + 범례 ─────────────────────────────── */
    rrBox(ctx, L, 604, 5, 26, 2.5, th.gold);
    ctx.textAlign = "left";
    ctx.fillStyle = th.ink; ctx.font = "600 26px " + FONT;
    tx(ctx, "종목 비중", L + 18, 626);
    ctx.textAlign = "right";
    ctx.fillStyle = th.sub; ctx.font = "600 19px " + FONT;
    tx(ctx, p.holdings.length > 8 ? "상위 8개 + 기타" : ("보유 " + (p.count || p.holdings.length) + "종목"), R, 626);

    var segs = buildSegments(p.holdings);
    var cx = 234, cy = 796, rOut = 132, ring = 56;
    var rMid = rOut - ring / 2;
    ctx.beginPath(); ctx.arc(cx, cy, rMid, 0, Math.PI * 2);
    ctx.strokeStyle = th.track; ctx.lineWidth = ring; ctx.stroke();
    if (segs.length) {
      var a0 = -Math.PI / 2;
      var gap = segs.length > 1 ? 0.02 : 0;
      for (var si = 0; si < segs.length; si++) {
        var aLen = Math.PI * 2 * (segs[si].w1 / 100);
        ctx.beginPath();
        ctx.arc(cx, cy, rMid, a0 + gap / 2, a0 + aLen - gap / 2);
        ctx.strokeStyle = th.palette[si % th.palette.length];
        ctx.lineWidth = ring; ctx.lineCap = "butt"; ctx.stroke();
        a0 += aLen;
      }
    }
    ctx.textAlign = "center";
    ctx.fillStyle = th.ink; ctx.font = "700 36px " + FONT;
    tx(ctx, (p.count || p.holdings.length) + "종목", cx, cy + 8);
    ctx.fillStyle = th.sub; ctx.font = "600 17px " + FONT;
    tx(ctx, "보유 비중", cx, cy + 36);

    /* 범례 */
    var lx = 430, ly0 = 654, rowH = 32;
    if (!segs.length) {
      ctx.textAlign = "left";
      ctx.fillStyle = th.faint; ctx.font = "600 22px " + FONT;
      tx(ctx, "종목 비중 정보가 아직 없어요", lx, ly0 + 22);
    }
    for (var li = 0; li < segs.length && li < 9; li++) {
      var baseY = ly0 + li * rowH + 22;
      var col = th.palette[li % th.palette.length];
      ctx.beginPath(); ctx.arc(lx + 8, baseY - 7, 7, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill();
      ctx.textAlign = "left";
      ctx.fillStyle = th.ink; ctx.font = "500 22px " + FONT;
      tx(ctx, truncate(ctx, segs[li].name, 386), lx + 26, baseY);
      ctx.textAlign = "right";
      ctx.fillStyle = th.ink; ctx.font = "600 22px " + FONT;
      tx(ctx, segs[li].w1.toFixed(1) + "%", R, baseY);
    }

    /* ── 5. 1~12월 배당 막대 ─────────────────────────────── */
    rrBox(ctx, L, 960, 5, 26, 2.5, th.gold);
    ctx.textAlign = "left";
    ctx.fillStyle = th.ink; ctx.font = "600 26px " + FONT;
    tx(ctx, "월별 배당", L + 18, 982);
    ctx.textAlign = "right";
    ctx.fillStyle = th.sub; ctx.font = "600 19px " + FONT;
    tx(ctx, hid ? "1~12월 · 비중만" : "1~12월 · 세후 (만원)", R, 982);

    var vals = p.monthsAfter;
    var maxV = 0;
    for (var vi = 0; vi < 12; vi++) if (vals[vi] > maxV) maxV = vals[vi];
    var baseYBar = 1140, maxH = 106, slot = 76, barW = 42;
    var nowM = seoulMonthIndex();
    for (var mi = 0; mi < 12; mi++) {
      var v = vals[mi];
      var isNow = mi === nowM;
      var bx0 = L + mi * slot + (slot - barW) / 2;
      var hgt = (maxV > 0 && v > 0) ? Math.max(6, Math.round(v / maxV * maxH)) : 0;
      if (hgt > 0) {
        var bg = ctx.createLinearGradient(0, baseYBar - hgt, 0, baseYBar);
        if (isNow) { bg.addColorStop(0, th.barNowTop); bg.addColorStop(1, th.barNowBot); }
        else { bg.addColorStop(0, th.barOtherTop); bg.addColorStop(1, th.barOtherBot); }
        rrBox(ctx, bx0, baseYBar - hgt, barW, hgt, 7, bg, null, 0);
        if (!hid && v >= 5000) {
          var lbl = comma(Math.round(v / 10000));
          ctx.textAlign = "center";
          ctx.fillStyle = th.barValue;
          fitFont(ctx, lbl, slot - 6, "600", 17, 12);
          tx(ctx, lbl, bx0 + barW / 2, baseYBar - hgt - 9);
        }
      }
      ctx.textAlign = "center";
      ctx.fillStyle = isNow ? th.barMonthNow : th.barMonth;
      ctx.font = (isNow ? "700 " : "600 ") + "19px " + FONT;
      tx(ctx, (mi + 1) + "월", bx0 + barW / 2, 1168);
    }

    /* ── 6. 워터마크 ─────────────────────────────────────── */
    ctx.strokeStyle = th.line; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(L, 1210); ctx.lineTo(R, 1210); ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = th.footer; ctx.font = "600 24px " + FONT;
    tx(ctx, "배당연구소 · ronyanglab.com", W / 2, 1268);

    /* 미리보기 <img> 갱신 (모바일 길게 눌러 저장용) */
    try {
      var dataUrl = cv.toDataURL("image/png");
      var img = document.getElementById("rlShareCardImg");
      if (img) img.src = dataUrl;
    } catch (e) {}
    cv.setAttribute("data-theme", S.theme);
    cv.setAttribute("data-hidden", hid ? "1" : "0");
    S.drawn = true;
    root.__rlShareCardTexts = S.texts.slice();
    var pw = document.getElementById("rlscPreview");
    if (pw) pw.style.background = S.theme === "deep" ? "#0B2119" : "#EEF0EE";
    var st = document.getElementById("rlscStatus");
    if (st && st.getAttribute("data-keep") !== "1") st.textContent = "";
  }

  /* ---------------- 모달 ---------------- */
  var CSS =
    "html.rlsc-open, html.rlsc-open body{overflow:hidden!important}" +
    ".rlsc-modal{--sc-bg:#FFFFFF;--sc-ink:#121916;--sc-sub:#5C6963;--sc-line:#ECEEF1;--sc-soft:#F5F6F8;--sc-accent:#123C2D;--sc-on:#FFFFFF;" +
    "position:fixed;inset:0;z-index:2147483500;display:flex;align-items:flex-end;justify-content:center;" +
    "font-family:\"Pretendard Variable\",Pretendard,-apple-system,\"Apple SD Gothic Neo\",\"Noto Sans KR\",\"Malgun Gothic\",sans-serif}" +
    ".rlsc-modal[hidden]{display:none!important}" +
    ".rlsc-backdrop{position:absolute;inset:0;background:rgba(8,16,13,.62)}" +
    ".rlsc-sheet{position:relative;width:100%;max-width:480px;max-height:94vh;overflow-y:auto;-webkit-overflow-scrolling:touch;" +
    "background:var(--sc-bg);color:var(--sc-ink);border-radius:22px 22px 0 0;padding:6px 16px calc(14px + env(safe-area-inset-bottom,0px));" +
    "box-shadow:0 -12px 40px rgba(0,0,0,.28);box-sizing:border-box}" +
    "@media(min-width:560px){.rlsc-modal{align-items:center}.rlsc-sheet{border-radius:24px;max-height:92vh}}" +
    ".rlsc-head{display:flex;align-items:center;justify-content:space-between;padding:8px 2px 10px}" +
    ".rlsc-title{margin:0;font-size:16px;font-weight:700;letter-spacing:-.02em}" +
    ".rlsc-close{width:34px;height:34px;border:0;border-radius:50%;background:transparent;color:var(--sc-sub);display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    ".rlsc-close svg{width:18px;height:18px}" +
    ".rlsc-close:active{background:var(--sc-soft)}" +
    ".rlsc-preview{border-radius:16px;overflow:hidden;background:#0B2119;box-shadow:0 4px 18px rgba(10,20,16,.18)}" +
    ".rlsc-img{display:block;width:100%;height:auto;-webkit-touch-callout:default}" +
    ".rlsc-img[hidden]{display:none!important}" +
    ".rlsc-canvaswrap{display:none}" +
    ".rlsc-empty{margin:0;padding:56px 16px;text-align:center;font-size:13.5px;font-weight:600;color:#B7C8BE;background:#0B2119}" +
    ".rlsc-empty[hidden]{display:none!important}" +
    ".rlsc-themes{display:inline-flex;background:var(--sc-soft);border-radius:999px;padding:3px;gap:2px;margin-top:12px}" +
    ".rlsc-chip{border:0;background:transparent;color:var(--sc-sub);font:inherit;font-size:12.5px;font-weight:600;letter-spacing:-.02em;padding:8px 13px;border-radius:999px;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}" +
    ".rlsc-chip.on{background:var(--sc-accent);color:var(--sc-on);font-weight:700}" +
    ".rlsc-toggle{display:flex;align-items:center;gap:9px;margin-top:8px;padding:10px 2px;border:0;background:transparent;font:inherit;color:var(--sc-ink);font-size:13px;font-weight:600;letter-spacing:-.02em;cursor:pointer;width:100%;text-align:left;-webkit-tap-highlight-color:transparent}" +
    ".rlsc-ttrack{width:38px;height:22px;border-radius:999px;background:#CBD2D6;position:relative;flex:0 0 auto;transition:background .15s}" +
    ".rlsc-ttrack i{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .15s}" +
    ".rlsc-toggle[aria-checked=\"true\"] .rlsc-ttrack{background:var(--sc-accent)}" +
    ".rlsc-toggle[aria-checked=\"true\"] .rlsc-ttrack i{transform:translateX(16px)}" +
    ".rlsc-actions{display:flex;gap:8px;margin-top:6px}" +
    ".rlsc-save,.rlsc-share{flex:1 1 0;min-height:46px;border-radius:14px;border:0;font:inherit;font-size:14px;font-weight:700;letter-spacing:-.02em;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;-webkit-tap-highlight-color:transparent}" +
    ".rlsc-save{background:var(--sc-accent);color:var(--sc-on)}" +
    ".rlsc-share{background:var(--sc-soft);color:var(--sc-ink)}" +
    ".rlsc-save:active,.rlsc-share:active{transform:scale(.985)}" +
    ".rlsc-save:disabled,.rlsc-share:disabled{opacity:.55}" +
    ".rlsc-hint{margin:10px 0 0;font-size:11.5px;color:var(--sc-sub);letter-spacing:-.01em;text-align:center;line-height:1.5}" +
    ".rlsc-status{margin:6px 0 0;font-size:12px;font-weight:600;color:var(--sc-accent);min-height:16px;text-align:center}" +
    "@media (prefers-color-scheme: dark){:root:not([data-theme=\"light\"]) .rlsc-modal{--sc-bg:#1E1B18;--sc-ink:#F3EDE6;--sc-sub:#B6ABA0;--sc-line:#322C26;--sc-soft:#26221E;--sc-accent:#4EA885;--sc-on:#10201C}}" +
    ":root[data-theme=\"dark\"] .rlsc-modal{--sc-bg:#1E1B18;--sc-ink:#F3EDE6;--sc-sub:#B6ABA0;--sc-line:#322C26;--sc-soft:#26221E;--sc-accent:#4EA885;--sc-on:#10201C}" +
    ":root[data-theme=\"dark\"] .rlsc-ttrack{background:#4A423A}" +
    "@media (prefers-color-scheme: dark){:root:not([data-theme=\"light\"]) .rlsc-ttrack{background:#4A423A}}";

  function injectCss() {
    if (document.getElementById("rlShareCardCss")) return;
    var st = document.createElement("style");
    st.id = "rlShareCardCss";
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function ensureModal() {
    if (M && document.getElementById("rlShareCardModal")) return M;
    injectCss();
    var el = document.createElement("div");
    el.className = "rlsc-modal";
    el.id = "rlShareCardModal";
    el.hidden = true;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "rlscTitle");
    el.innerHTML =
      '<div class="rlsc-backdrop" id="rlscBackdrop"></div>' +
      '<div class="rlsc-sheet" role="document">' +
        '<div class="rlsc-head">' +
          '<h2 class="rlsc-title" id="rlscTitle">포트폴리오 공유 카드</h2>' +
          '<button type="button" class="rlsc-close" id="rlscClose" aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12"/><path d="M18 6 6 18"/></svg></button>' +
        '</div>' +
        '<div class="rlsc-preview" id="rlscPreview">' +
          '<img class="rlsc-img" id="rlShareCardImg" alt="배당연구소 포트폴리오 공유 카드 미리보기" decoding="sync" />' +
          '<p class="rlsc-empty" id="rlscEmpty" hidden>공유할 포트폴리오가 아직 없어요.<br />종목을 등록하면 카드가 만들어져요.</p>' +
          '<div class="rlsc-canvaswrap"><canvas id="rlShareCardCanvas" width="1080" height="1350" aria-hidden="true"></canvas></div>' +
        '</div>' +
        '<div class="rlsc-themes" role="group" aria-label="카드 테마">' +
          '<button type="button" class="rlsc-chip on" id="rlscThemeDeep" data-rlsc-theme="deep" aria-pressed="true">딥그린 · 골드</button>' +
          '<button type="button" class="rlsc-chip" id="rlscThemeWhite" data-rlsc-theme="white" aria-pressed="false">클린 화이트</button>' +
        '</div>' +
        '<button type="button" class="rlsc-toggle" id="rlscMaskBtn" role="switch" aria-checked="false">' +
          '<span class="rlsc-ttrack" aria-hidden="true"><i></i></span>' +
          '<span class="rlsc-toggle-tx">금액 숨기기 (비중%·배당률만)</span>' +
        '</button>' +
        '<div class="rlsc-actions">' +
          '<button type="button" class="rlsc-save" id="rlscSave">이미지 저장 (PNG)</button>' +
          '<button type="button" class="rlsc-share" id="rlscShare">공유하기</button>' +
        '</div>' +
        '<p class="rlsc-hint">이미지를 길게 눌러도 갤러리에 저장할 수 있어요. (iPhone·모바일)</p>' +
        '<p class="rlsc-status" id="rlscStatus" role="status"></p>' +
      '</div>';
    document.body.appendChild(el);
    M = {
      el: el,
      backdrop: el.querySelector("#rlscBackdrop"),
      sheet: el.querySelector(".rlsc-sheet"),
      close: el.querySelector("#rlscClose"),
      img: el.querySelector("#rlShareCardImg"),
      empty: el.querySelector("#rlscEmpty"),
      canvasWrap: el.querySelector(".rlsc-canvaswrap"),
      canvas: el.querySelector("#rlShareCardCanvas"),
      themeBtns: el.querySelectorAll("[data-rlsc-theme]"),
      maskBtn: el.querySelector("#rlscMaskBtn"),
      save: el.querySelector("#rlscSave"),
      share: el.querySelector("#rlscShare"),
      status: el.querySelector("#rlscStatus")
    };
    M.close.addEventListener("click", function () { requestClose(); });
    M.backdrop.addEventListener("click", function () { requestClose(); });
    M.maskBtn.addEventListener("click", function () {
      S.hidden = !S.hidden;
      M.maskBtn.setAttribute("aria-checked", S.hidden ? "true" : "false");
      render();
      setStatus(S.hidden ? "금액을 숨겼어요 — 비중·배당률만 보여요." : "금액을 다시 보여줘요.");
    });
    for (var i = 0; i < M.themeBtns.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var t = btn.getAttribute("data-rlsc-theme") === "white" ? "white" : "deep";
          if (t === S.theme) return;
          S.theme = t;
          for (var j = 0; j < M.themeBtns.length; j++) {
            var on = M.themeBtns[j] === btn;
            M.themeBtns[j].classList.toggle("on", on);
            M.themeBtns[j].setAttribute("aria-pressed", on ? "true" : "false");
          }
          render();
        });
      })(M.themeBtns[i]);
    }
    M.save.addEventListener("click", function () { savePng(); });
    M.share.addEventListener("click", function () { sharePng(); });
    return M;
  }

  function setStatus(msg) {
    if (!M) return;
    M.status.textContent = msg || "";
  }

  function syncButtonsEnabled() {
    if (!M) return;
    var ok = !!(S.payload && (S.payload.annualAfter > 0 || S.payload.totalValue > 0));
    M.save.disabled = !ok;
    M.share.disabled = !ok;
    M.img.hidden = !ok;
    M.empty.hidden = ok;
    if (!ok) M.empty.hidden = false; else M.empty.hidden = true;
  }

  /* ---------------- 열기 / 닫기 ---------------- */
  function open(getter) {
    injectCss();
    var mod = ensureModal();
    var raw = (typeof getter === "function") ? getter() : getter;
    S.payload = normPayload(raw || {});
    S.theme = "deep";
    S.hidden = false;
    S.open = true;
    S.drawn = false;
    for (var i = 0; i < mod.themeBtns.length; i++) {
      var on = mod.themeBtns[i].getAttribute("data-rlsc-theme") === "deep";
      mod.themeBtns[i].classList.toggle("on", on);
      mod.themeBtns[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    mod.maskBtn.setAttribute("aria-checked", "false");
    mod.status.textContent = "";
    mod.el.hidden = false;
    document.documentElement.classList.add("rlsc-open");
    syncButtonsEnabled();
    if (S.payload.annualAfter > 0 || S.payload.totalValue > 0) {
      render();
    } else {
      mod.img.removeAttribute("src");
    }
    if (root.RLBackStack && root.RLBackStack.push) {
      root.RLBackStack.push("rlShareCard", function () { teardown(); });
    }
    try { mod.sheet.scrollTop = 0; } catch (e) {}
    return true;
  }

  function requestClose() {
    if (!S.open) return;
    if (root.RLBackStack && root.RLBackStack.has && root.RLBackStack.has("rlShareCard")) {
      root.RLBackStack.close("rlShareCard", function () { teardown(); });
    } else {
      teardown();
    }
  }

  function teardown() {
    if (M) M.el.hidden = true;
    document.documentElement.classList.remove("rlsc-open");
    S.open = false;
  }

  /* ---------------- 저장 · 공유 ---------------- */
  function fileName() {
    var d = (S.payload && S.payload.date ? S.payload.date : todayDot()).replace(/\./g, "-");
    return "배당연구소_포트폴리오_카드_" + d + (S.hidden ? "_금액숨김" : "") + ".png";
  }
  function canvasBlob(cb) {
    var cv = document.getElementById("rlShareCardCanvas");
    if (!cv) { cb(null); return; }
    try {
      if (cv.toBlob) {
        cv.toBlob(function (b) { cb(b); }, "image/png");
        return;
      }
    } catch (e) {}
    try {
      var dataUrl = cv.toDataURL("image/png");
      var bin = atob(dataUrl.split(",")[1]);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      cb(new Blob([arr], { type: "image/png" }));
    } catch (e2) { cb(null); }
  }
  function savePng() {
    if (!S.payload || (!(S.payload.annualAfter > 0) && !(S.payload.totalValue > 0))) { setStatus("공유할 포트폴리오가 아직 없어요."); return; }
    canvasBlob(function (blob) {
      if (!blob) { setStatus("이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요."); return; }
      var url = null, a = document.createElement("a");
      try {
        url = URL.createObjectURL(blob);
        a.href = url; a.download = fileName();
        a.style.display = "none";
        document.body.appendChild(a); a.click();
        setTimeout(function () {
          try { a.remove(); } catch (e) {}
          try { if (url) URL.revokeObjectURL(url); } catch (e2) {}
        }, 1500);
        setStatus("이미지 파일로 저장했어요. 저장되지 않으면 이미지를 길게 눌러 주세요.");
      } catch (e3) {
        setStatus("이 브라우저에서는 길게 눌러 이미지를 저장해 주세요.");
      }
    });
  }
  function sharePng() {
    if (!S.payload || (!(S.payload.annualAfter > 0) && !(S.payload.totalValue > 0))) { setStatus("공유할 포트폴리오가 아직 없어요."); return; }
    canvasBlob(function (blob) {
      if (!blob) { setStatus("이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요."); return; }
      try {
        var file = new File([blob], fileName(), { type: "image/png" });
        if (navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: "배당연구소 — 내 배당 포트폴리오", text: "배당연구소 포트폴리오 공유 카드" })
            .then(function () { setStatus("공유를 마쳤어요."); })
            .catch(function (err) {
              if (err && err.name === "AbortError") { setStatus(""); return; }
              savePng();
            });
          return;
        }
      } catch (e) {}
      savePng();
      setStatus("이 기기에서는 공유 대신 이미지로 저장했어요.");
    });
  }

  /* Esc 닫기 */
  try {
    document.addEventListener("keydown", function (ev) {
      if (S.open && ev && ev.key === "Escape") { try { ev.preventDefault(); } catch (e) {} requestClose(); }
    });
  } catch (e0) {}

  root.RLShareCard = {
    open: open,
    close: requestClose,
    render: render,
    W: W, H: H,
    state: function () {
      return {
        open: !!S.open, theme: S.theme, hidden: !!S.hidden,
        width: W, height: H, drawn: !!S.drawn,
        texts: S.texts.slice(), payload: S.payload ? JSON.parse(JSON.stringify(S.payload)) : null
      };
    }
  };
})(typeof window !== "undefined" ? window : this);
