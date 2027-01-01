/*!
 * 배당연구소 공용 — 확정 공시 배당의 '지급일(귀속연도)' 기준 연도 합계 (v44-95)
 * ----------------------------------------------------------------------------
 *  · calendar.html ‘2026년(확정)’ 보기와 index.html(세금) ‘2026년 귀속’ 자동 연동이
 *    같은 계산식을 쓰도록 한 곳에 모은 공용 계산기 (window.RLDivYear).
 *  · 입력: data/dividend-calendar.json 의 items · 보유 [{symbol, qty, acct}] · 연도 · 환율(fx)
 *  · 규칙
 *    - 지급일(payDate)이 해당 연도(YYYY-01-01 ~ YYYY-12-31)인 '확정' 배당만 월별로 합산한다.
 *      예) 배당락이 전년 12/31이어도 지급일이 올해 1월이면 올해 1월에 귀속.
 *          배당락이 12/31이어도 지급일이 내년 1월이면 내년으로 넘어간다(세법상 지급일 기준).
 *    - 지급일(payDate)이 비어 있는 공시(예: 국내 일부 종목 '지급 공시 전')는 귀속연도를
 *      알 수 없으므로 이 계산에서 뺀다.
 *    - 반올림(calendar.html 의 computeTicker 와 같은 방식)
 *        월별 세전 = round(월 합계주당 × 수량 × 환율)  → 연 세전 = 월별 세전의 합
 *        연 원천징수 = round(연 세전 × 세율)          → 연 세후 = 연 세전 − 연 원천징수
 *        월별 세후 = round(월 금액 × 세율) 후 반올림 잔차를 흡수해 월 합계 = 연 세후
 *      세율: 미국(USD) 15% · 국내(KRW) 15.4%
 */
(function () {
  "use strict";
  var TAX_US = 0.15;
  var TAX_KR = 0.154;

  function isYmd(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")); }
  /* 날짜 문자열 → UTC 자정 초 (calendar.html 의 calYmdToSec 과 같은 기준 · 표시는 UTC 월/일) */
  function ymdToSec(ymd) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || ""));
    if (!m) return 0;
    return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 1000);
  }
  function guessCurrency(sym) {
    return /\.(KS|KQ)$/i.test(String(sym || "")) ? "KRW" : "USD";
  }
  function sumArr(a) {
    var s = 0;
    for (var i = 0; i < a.length; i++) s += a[i];
    return s;
  }

  /* 한 종목의 지급연도(year) 확정 배당 → 월별 세전/세후 · 연 합계
   * 반환: 없으면 null (공시 내역 없음 → 호출한 쪽에서 최근 1년 패턴으로 추정 폴백) */
  function tickerYear(calItem, year, qty, fx) {
    var yStr = String(year);
    var q = Number(qty);
    if (!calItem || !Array.isArray(calItem.events) || !(q > 0)) return null;
    var evs = calItem.events, picked = [];
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i] || {};
      if (e.status === "estimated") continue;
      var amt = Number(e.amount);
      if (!(amt > 0)) continue;
      var pay = String(e.payDate || "");
      if (!isYmd(pay) || pay.slice(0, 4) !== yStr) continue;
      picked.push(e);
    }
    if (!picked.length) return null;

    var ccy = String(calItem.currency || "").toUpperCase();
    if (ccy !== "USD" && ccy !== "KRW") ccy = guessCurrency(calItem.symbol || calItem.ticker || "");
    var rate = (ccy === "KRW") ? 1 : (Number(fx) > 0 ? Number(fx) : 1350);
    var taxRate = (ccy === "KRW") ? TAX_KR : TAX_US;

    var grossMonth = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; /* 주당 × 수량 (통화 그대로) */
    var datesByMonth = [[], [], [], [], [], [], [], [], [], [], [], []];
    var dps = 0, payCount = 0;
    for (var j = 0; j < picked.length; j++) {
      var ev = picked[j];
      var mm = Number(String(ev.payDate).slice(5, 7)) - 1;
      if (!(mm >= 0 && mm < 12)) continue;
      var a = Number(ev.amount);
      dps += a;
      payCount += 1;
      grossMonth[mm] += a * q;
      datesByMonth[mm].push(ymdToSec(ev.payDate));
    }
    if (!payCount) return null;

    var monthsBefore = [], monthsAfter = [], annualBefore = 0;
    for (var k = 0; k < 12; k++) {
      var grossKrw = grossMonth[k] * rate;
      var b = Math.round(grossKrw);
      monthsBefore.push(b);
      monthsAfter.push(Math.round(grossKrw * (1 - taxRate)));
      annualBefore += b;
    }
    var annualWht = Math.round(annualBefore * taxRate);
    var annualAfter = annualBefore - annualWht;
    /* 연 단위 반올림과 월별 합의 잔차(±1~2원)는 소수부가 가장 작은 달부터 흡수 (computeTicker v44-91 과 동일) */
    var res = annualAfter - sumArr(monthsAfter);
    if (res !== 0) {
      var fr = [];
      for (var f = 0; f < 12; f++) {
        if (!(monthsAfter[f] > 0)) continue;
        var exv = grossMonth[f] * rate * (1 - taxRate);
        var frac = exv - Math.floor(exv);
        fr.push({ i: f, f: res > 0 ? frac : (1 - frac) });
      }
      fr.sort(function (a2, b2) { return a2.f - b2.f; });
      var step = res > 0 ? 1 : -1;
      for (var s = 0; s < fr.length && res !== 0; s++) { monthsAfter[fr[s].i] += step; res -= step; }
    }

    var confirmedMonths = [false, false, false, false, false, false, false, false, false, false, false, false];
    for (var c = 0; c < 12; c++) confirmedMonths[c] = datesByMonth[c].length > 0;

    return {
      symbol: String(calItem.symbol || calItem.ticker || ""),
      currency: ccy,
      rate: rate,
      taxRate: taxRate,
      dps: Math.round(dps * 1e6) / 1e6,
      count: payCount,
      grossOrigPerMonth: grossMonth,
      monthsBefore: monthsBefore,
      monthsAfter: monthsAfter,
      annualBefore: annualBefore,
      annualAfter: annualAfter,
      eventDatesByMonth: datesByMonth,
      confirmedMonths: confirmedMonths
    };
  }

  function calItemOf(calItems, sym) {
    if (!calItems) return null;
    var S = String(sym || "").trim().toUpperCase();
    if (!S) return null;
    return calItems[S] || calItems[sym] || calItems[S.replace(/\./g, "-")] || calItems[String(sym).trim()] || null;
  }

  /* 보유 목록 전체의 지급연도(year) 합계 — 일반계좌(general)만 따로 구분해 세금 탭에 넘긴다 */
  function yearTotals(calItems, holdings, year, fx) {
    var out = {
      year: Number(year),
      totalBefore: 0, totalAfter: 0,
      generalBefore: 0, generalAfter: 0,
      generalBeforeUS: 0, generalBeforeKR: 0,
      taxFreeBefore: 0, taxFreeAfter: 0,
      monthlyBefore: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      monthlyAfter: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      tickers: [], covered: 0, missing: 0
    };
    var hs = Array.isArray(holdings) ? holdings : [];
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i] || {};
      var sym = String(h.symbol || h.sym || h.ticker || "").trim();
      var qty = Number(h.qty != null ? h.qty : h.shares);
      if (!sym || !(qty > 0)) continue;
      var ci = calItemOf(calItems, sym);
      var ty = ci ? tickerYear(ci, year, qty, fx) : null;
      if (!ty) { out.missing += 1; continue; }
      out.covered += 1;
      var acct = String(h.acct || "general").toLowerCase();
      out.totalBefore += ty.annualBefore;
      out.totalAfter += ty.annualAfter;
      for (var m = 0; m < 12; m++) {
        out.monthlyBefore[m] += ty.monthsBefore[m];
        out.monthlyAfter[m] += ty.monthsAfter[m];
      }
      if (acct === "general") {
        out.generalBefore += ty.annualBefore;
        out.generalAfter += ty.annualAfter;
        if (ty.currency === "KRW") out.generalBeforeKR += ty.annualBefore;
        else out.generalBeforeUS += ty.annualBefore;
      } else {
        out.taxFreeBefore += ty.annualBefore;
        out.taxFreeAfter += ty.annualAfter;
      }
      out.tickers.push({
        symbol: sym, acct: acct, qty: qty, currency: ty.currency,
        annualBefore: ty.annualBefore, annualAfter: ty.annualAfter,
        monthsBefore: ty.monthsBefore, monthsAfter: ty.monthsAfter, count: ty.count
      });
    }
    return out;
  }

  window.RLDivYear = {
    TAX_RATE_USD: TAX_US,
    TAX_RATE_KRW: TAX_KR,
    ymdToSec: ymdToSec,
    guessCurrency: guessCurrency,
    tickerYear: tickerYear,
    yearTotals: yearTotals
  };
})();
