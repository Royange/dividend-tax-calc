/*
 * 배당연구소 — v44-27 공용 월간 배당 달력 모듈 (rl-calview.js) · v44-88 ‘배당 일정’ 지급 예정
 * ------------------------------------------------------------------------------------
 * home.html 의 ‘배당 일정’ 카드 안에
 *   [내 종목 | 전체]  +  [리스트 | 달력]  토글과 월간 달력 뷰를 그립니다.
 *   · v44-88: 배당락일이 지났어도 지급일(없으면 배당락+7일 추정)이 아직 안 지났거나 지난 뒤 2일
 *     (증권사 입금 시차 여유) 이내면 ‘지급 예정’(딥그린 배지)으로 유지 — 실제 입금 전에 리스트에서
 *     사라지지 않습니다. 같은 종목의 ‘다음 배당락(추정)’ 일정과 함께 표시될 수 있어요.
 *     · listCurrentMonthOnly 옵션(홈): 리스트는 오늘(Asia/Seoul)의 이번 달 일정만, 달력 뷰는 월별 자유 이동.
 *
 *  - 리스트 뷰(내 종목): 각 페이지의 기존 렌더러(renderUpNext / renderSched)가 그대로 그립니다.
 *  - 리스트 뷰(전체)  : data/dividend-calendar.json 의 전체 277종 확정 공시 기준 — 종목별 가장 가까운
 *                        다가오는 일정 1줄(1주당 배당금 · 세전)을 limit 만큼 보여 줍니다.
 *  - 달력 뷰          : 월간 달력(일~토) · 날짜별 점(배당락 확정=채운 골드 점 #C9972C /
 *                        배당락 추정=채운 파란 점 #2563EB / 지급=채운 초록 점 #2E7D6F — 다크는 #4EA885·#60A5FA·#4EB39E)
 *                        과 건수 · 날짜 탭 상세 리스트(배당락 확정=실선 주황 / 배당락 추정=점선 파란색 · 지급 예정/확정 배지).
 *                        상세 리스트는 최대 4건 뒤 ‘+ 외 N건 더 보기’ 로 펼칩니다.
 *
 *  데이터 규칙
 *   · 전체 : dividend-calendar.json (공식 공시 배당락일·기준일·지급일·주당 배당금) — 1주당·세전 표시
 *   · 내 종목 : 포트폴리오 보유 수량 기준 환산 금액(세후/세전 · ₩/$ 토글 · 금액 가리기 연동).
 *              공식 공시 확정 일정이 다가오면 ‘배당락 확정’, 없으면 최근 1년 이력 주기 추정
 *              (RLLedger.estimateNext)으로 ‘배당락 추정’. 지급일이 오늘(Asia/Seoul) 이하이면 ‘지급 확정’,
 *              미래이면 ‘지급 예정’.
 *
 *  사용법: RLCalView.mount({ id, root, controlsEl, calEl, listEl, countEl, kind, listMax, getters... })
 *  반환  : { refresh, setScope, setView, getScope, getView, isMineList, getState, getDayEvents }
 * ------------------------------------------------------------------------------------
 */
(function (root) {
  "use strict";

  var CSS_ID = "rlcal-style";
  var FEATURED = { "005930.KS": 0, "088980.KS": 1, "039490.KS": 2, "005935.KS": 3, "BTI": 4, "AMT": 5 };
  var DOW = ["일", "월", "화", "수", "목", "금", "토"];
  var DETAIL_INITIAL = 4;
  var LIST_MORE_STEP = 20; /* v44-29: [전체 | 리스트] '+ 20건 더 보기' 펼침 단위 */
  /* v44-88: 배당락일이 지난 뒤에도 실제 입금 전까지 ‘지급 예정’ 유지 */
  var PAY_GRACE_DAYS = 2; /* 지급일(payDate) + 2일까지 — 국내 증권사 입금 시차 여유 */
  var PAY_LAG_DAYS = 7;   /* payDate 미공시 이벤트: 배당락일 + 7일을 지급일 추정 */

  /* ---------------------------------------------------------------- 공통 유틸 */
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function trimZero(s) { return String(s).replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1"); }
  function validYmd(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v == null ? "" : v)) ? String(v) : ""; }
  function parseYmd(str) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str == null ? "" : str));
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (y < 1970 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    if (d > dim) return null;
    return { y: y, mo: mo, d: d };
  }
  function ymdOf(y, mo, d) { return y + "-" + pad2(mo) + "-" + pad2(d); }
  function mmdd(ymd) {
    var p = parseYmd(ymd);
    return p ? (pad2(p.mo) + "/" + pad2(p.d)) : "";
  }
  function seoulTodayYmd() {
    var t = new Date(Date.now() + 9 * 3600 * 1000);
    return ymdOf(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  function diffDays(fromYmd, toYmd) {
    var a = parseYmd(fromYmd), b = parseYmd(toYmd);
    if (!a || !b) return 0;
    return Math.round((Date.UTC(b.y, b.mo - 1, b.d) - Date.UTC(a.y, a.mo - 1, a.d)) / 86400000);
  }
  /* v44-88: 지급 예정 판정 도우미 */
  function addDaysYmd(ymd, n) {
    var p = parseYmd(ymd);
    if (!p) return "";
    var d = new Date(Date.UTC(p.y, p.mo - 1, p.d) + n * 86400000);
    return ymdOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  /* 지급일: 공시 payDate 우선 · 없으면 배당락일 + 7일 추정 */
  function payInfoOf(payDate, exDate) {
    var p = validYmd(payDate);
    if (p) return { ymd: p, est: false };
    var e = validYmd(exDate);
    if (!e) return null;
    return { ymd: addDaysYmd(e, PAY_LAG_DAYS), est: true };
  }
  /* 오늘(KST)이 지급일 + 2일 이내인지 — 지나면 리스트에서 빠진다 */
  function withinPayWindow(todayStr, payYmd) {
    if (!validYmd(payYmd)) return false;
    return diffDays(payYmd, todayStr) <= PAY_GRACE_DAYS;
  }
  function fmtKrw(n) {
    var x = Math.round(Number(n) || 0);
    return (x < 0 ? "-" : "") + Math.abs(x).toLocaleString("ko-KR") + "원";
  }
  function fmtUsdMoney(v) {
    var x = Number(v) || 0, a = Math.abs(x), sign = x < 0 ? "-" : "";
    if (a >= 10000) return sign + "$" + Math.round(a).toLocaleString("en-US");
    return sign + "$" + a.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  /* 전체 모드 1주당 배당금 — 원화는 정수 원, 달러는 소수 최대 4자리 */
  function fmtPerShare(amount, cur) {
    var v = Number(amount) || 0;
    if (String(cur || "").toUpperCase() === "KRW") return Math.round(v).toLocaleString("ko-KR") + "원";
    return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 4 });
  }
  function normSym(v) { return String(v == null ? "" : v).trim().toUpperCase(); }
  function defaultCodeOf(sym) {
    var s = normSym(sym);
    return s.replace(/\.(KS|KQ)$/i, "");
  }
  function defaultCurrencyOf(sym, calIt) {
    if (calIt && calIt.currency) return String(calIt.currency).toUpperCase();
    return /\.(KS|KQ)$/i.test(String(sym || "")) ? "KRW" : "USD";
  }

  /* ---------------------------------------------------------------- 스타일 (1회 주입) */
  var CSS_TEXT = [
    /* 리스트(전체) 배지 — 기존 c39-bdg / home 카드 */
    /* v44-25: 정식 웜 다크 테마 — 달력·배지·리스트를 어두운 배경에서도 선명하게 */
    ".rlcal-ctrls{margin-top:10px}",
    ".rlcal-top{display:flex;justify-content:flex-end;align-items:center;gap:8px}",
    ".rlcal-scope{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;background:var(--field,#F5F6F8)}",
    ".rlcal-scope button{appearance:none;border:0;background:transparent;padding:6px 13px;border-radius:999px;font:inherit;font-size:12.5px;font-weight:700;line-height:17px;color:#5C6963;letter-spacing:-.01em;cursor:pointer;-webkit-tap-highlight-color:transparent;white-space:nowrap}",
    ".rlcal-scope button.on{background:#FFFFFF;color:#123C2D;font-weight:800;box-shadow:0 1px 3px rgba(18,25,22,.12)}",
    ".rlcal-scope button:focus-visible,.rlcal-viewseg button:focus-visible,.rlcal-navbtn:focus-visible,.rlcal-cell:focus-visible,.rlcal-more:focus-visible{outline:2px solid #123C2D;outline-offset:2px}",
    ".rlcal-viewseg{display:grid;grid-template-columns:1fr 1fr;gap:2px;margin-top:8px;padding:3px;border-radius:14px;background:var(--field,#F5F6F8)}",
    ".rlcal-viewseg button{appearance:none;border:0;background:transparent;height:34px;border-radius:11px;font:inherit;font-size:13px;font-weight:700;color:#5C6963;letter-spacing:-.01em;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rlcal-viewseg button.on{background:#FFFFFF;color:#123C2D;font-weight:800;box-shadow:0 1px 3px rgba(18,25,22,.12)}",
    ".rlcal-cal{margin-top:2px}",
    ".rlcal-cal[hidden]{display:none}",
    ".rlcal-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px}",
    ".rlcal-navbtn{appearance:none;flex:none;width:36px;height:36px;border:1px solid var(--line,#ECEEF1);border-radius:12px;background:#FFFFFF;color:var(--ink,#121916);font-size:20px;font-weight:700;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rlcal-navbtn:active{background:#E7F2EC}",
    ".rlcal-month{font-size:17px;font-weight:800;letter-spacing:-.02em;color:var(--ink,#121916);font-variant-numeric:tabular-nums}",
    ".rlcal-legend{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 10px;margin-top:10px;font-size:10.5px;line-height:15px;color:#5C6963;font-weight:600}",
    ".rlcal-legend-l{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;min-width:0}",
    ".rlcal-legend-i{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}",
    ".rlcal-legend-r{white-space:nowrap;font-weight:700;color:#5C6963}",
    ".rlcal-dot{display:inline-block;flex:none;width:8px;height:8px;border-radius:50%;box-sizing:border-box;background:#C9972C}",
    ".rlcal-dot.dot-ex-c{background:#C9972C}",
    ".rlcal-dot.dot-ex-e{background:#2563EB;border:none}",
    ".rlcal-dot.dot-pay{background:#2e7d6f}",
    ".rlcal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;margin-top:6px}",
    ".rlcal-dow{text-align:center;padding:4px 0 6px;font-size:11px;font-weight:700;color:#5C6963}",
    ".rlcal-dow.sun{color:#b8485a}",
    ".rlcal-dow.sat{color:#3b6fa0}",
    ".rlcal-cell{appearance:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;min-width:0;min-height:58px;margin:0;padding:5px 0 4px;border:1.5px solid transparent;border-radius:12px;background:transparent;color:var(--ink,#121916);font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;overflow:hidden}",
    ".rlcal-cell.is-empty{pointer-events:none;cursor:default}",
    ".rlcal-cell .n{font-size:14.5px;font-weight:700;line-height:19px;letter-spacing:-.01em;font-variant-numeric:tabular-nums}",
    ".rlcal-cell.is-sun .n{color:#b8485a}",
    ".rlcal-cell.is-sat .n{color:#3b6fa0}",
    ".rlcal-cell.is-today{border-color:#C9D9CF}",
    ".rlcal-cell.is-sel{border-color:#123C2D;background:#E7F2EC}",
    ".rlcal-cell.is-sel .n{font-weight:800}",
    ".rlcal-cell:active{background:#F3F7F5}",
    ".rlcal-dots{display:flex;align-items:center;justify-content:center;gap:2px;height:8px;margin-top:2px}",
    ".rlcal-cnt{margin-top:3px;font-size:9.5px;font-weight:700;line-height:12px;color:#5C6963;white-space:nowrap;font-variant-numeric:tabular-nums;letter-spacing:-.02em}",
    ".rlcal-cnt.ex{color:#8A6218}",
    ".rlcal-cnt.pay{color:#2e7d6f}",
    ".rlcal-det{margin-top:12px;padding-top:12px;border-top:1px solid var(--line,#ECEEF1)}",
    ".rlcal-det-h{display:flex;align-items:baseline;justify-content:space-between;gap:8px}",
    ".rlcal-det-h b{font-size:16px;font-weight:800;letter-spacing:-.02em;color:var(--ink,#121916)}",
    ".rlcal-det-h span{font-size:12px;font-weight:800;color:#8A6218;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".rlcal-rows{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}",
    ".rlcal-row{display:flex;align-items:center;gap:8px;min-width:0;padding:9px 10px;border:1px solid #ECEEF1;border-radius:14px;background:#FBFCFD}",
    ".rlcal-bdg{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:56px;padding:2px 6px;border-radius:9px;font-size:10px;font-weight:800;line-height:14px;letter-spacing:-.01em;white-space:nowrap;border:1px solid transparent}",
    ".rlcal-bdg.ex-c{background:#FDF5E2;color:#8A6218;border:1px solid #C9972C}",
    ".rlcal-bdg.ex-e{background:#EFF6FF;color:#1D4ED8;border:1px dashed #3B82F6}",
    ".rlcal-bdg.pay-w{background:#e8f3f0;color:#1f6357;border:1px solid #1f6357}",
    ".rlcal-bdg.pay-d{background:#dcf0ea;color:#1f6357;border:1px solid #1f6357}",
    ".rlcal-info{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}",
    ".rlcal-info b{font-size:13.5px;font-weight:700;line-height:18px;letter-spacing:-.02em;color:var(--ink,#121916);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rlcal-info small{font-size:10.5px;line-height:14px;color:#5C6963;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rlcal-amt{flex:none;display:flex;flex-direction:column;align-items:flex-end;text-align:right;font-variant-numeric:tabular-nums}",
    ".rlcal-amt b{font-size:13.5px;font-weight:800;line-height:18px;white-space:nowrap;color:var(--ink,#121916)}",
    ".rlcal-amt small{font-size:10px;font-weight:600;line-height:14px;color:#5C6963;white-space:nowrap}",
    ".rlcal-more{appearance:none;display:block;width:100%;margin:8px 0 0;padding:9px 8px;border:1px dashed #C6D6CD;border-radius:12px;background:transparent;color:#5C6963;font:inherit;font-size:12px;font-weight:700;letter-spacing:-.01em;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rlcal-more:active{background:#E7F2EC}",
    ".rlcal-listmore[hidden]{display:none}",
    ".rlcal-empty{margin:8px 0 2px;padding:8px 0 4px;text-align:center;font-size:12.5px;line-height:18px;color:#5C6963;word-break:keep-all}",
    ".c39-bdg.exs{background:#FDF5E2;color:#8A6218;border:1px solid #C9972C}",
    ".c39-bdg.est{background:#EFF6FF;color:#1D4ED8;border:1px dashed #3B82F6}",
    ".c39-bdg.pay{background:#e2f1ed;color:#1f6357;border:1px solid #1f6357}",
    ".wn39 small.rlcal-wsub{display:flex;align-items:center;gap:4px;min-width:0;white-space:nowrap}",
    ".c39-sub .rlcal-bdg,.rlcal-wsub .rlcal-bdg{margin-top:0}",
    ".rlcal-wbdg{flex:none;display:inline-flex;align-items:center;padding:1px 5px;border-radius:999px;font-size:9.5px;font-weight:800;line-height:14px;letter-spacing:-.01em;white-space:nowrap;border:1px solid transparent}",
    ".rlcal-wbdg.exs{background:#FDF5E2;color:#8A6218;border:1px solid #C9972C}",
    ".rlcal-wbdg.est{background:#EFF6FF;color:#1D4ED8;border:1px dashed #3B82F6}",
    ".rlcal-wbdg.pay{background:#e2f1ed;color:#1f6357;border:1px solid #1f6357}",
    ".rlcal-wsubtx{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;font-weight:600;color:#5C6963}",
    ".rlcal-amtlab{font-weight:600}",
    ".rlcal-amtlab.sure{color:#2e7d6f}",
    ".rlcal-amtlab.est{color:#1D4ED8}",
    /* v44-26: 3단 테마 다크 규칙 — (1) 시스템 다크[라이트 강제 제외]  (2) data-theme=dark */
    "@media (prefers-color-scheme: dark){",
    "  :root:not([data-theme=\"light\"]) .rlcal-scope{background:#26221E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-scope button{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rlcal-scope button.on{background:#152E24;color:#5EBD97;box-shadow:none;border:1px solid #4EA885}",
    "  :root:not([data-theme=\"light\"]) .rlcal-viewseg{background:#26221E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-viewseg button{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rlcal-viewseg button.on{background:#4EA885;color:#10201C;font-weight:800;box-shadow:none}",
    "  :root:not([data-theme=\"light\"]) .rlcal-navbtn{background:#1E1B18;border-color:#322C26;color:#F3EDE6}",
    "  :root:not([data-theme=\"light\"]) .rlcal-navbtn:active{background:#26221E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-month{color:#F3EDE6}",
    "  :root:not([data-theme=\"light\"]) .rlcal-legend{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rlcal-legend-r{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rlcal-dot{background:#E6B84C;box-sizing:border-box}",
    "  :root:not([data-theme=\"light\"]) .rlcal-dot.dot-ex-c{background:#E6B84C}",
    "  :root:not([data-theme=\"light\"]) .rlcal-dot.dot-ex-e{background:#60A5FA;border:none}",
    "  :root:not([data-theme=\"light\"]) .rlcal-dot.dot-pay{background:#4EB39E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-dow{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rlcal-dow.sun{color:#F08A9A}",
    "  :root:not([data-theme=\"light\"]) .rlcal-dow.sat{color:#7DB2E8}",
    "  :root:not([data-theme=\"light\"]) .rlcal-cell{color:#F3EDE6}",
    "  :root:not([data-theme=\"light\"]) .rlcal-cell.is-sun .n{color:#F08A9A}",
    "  :root:not([data-theme=\"light\"]) .rlcal-cell.is-sat .n{color:#7DB2E8}",
    "  :root:not([data-theme=\"light\"]) .rlcal-cell.is-today{border-color:#3A5A4A}",
    "  :root:not([data-theme=\"light\"]) .rlcal-cell.is-sel{border-color:#4EA885;background:#152E24}",
    "  :root:not([data-theme=\"light\"]) .rlcal-cell:active{background:#26221E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-cnt{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rlcal-cnt.ex{color:#E6B84C}",
    "  :root:not([data-theme=\"light\"]) .rlcal-cnt.pay{color:#4EB39E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-det{border-top-color:#322C26}",
    "  :root:not([data-theme=\"light\"]) .rlcal-det-h b{color:#F3EDE6}",
    "  :root:not([data-theme=\"light\"]) .rlcal-det-h span{color:#E6B84C}",
    "  :root:not([data-theme=\"light\"]) .rlcal-row{border-color:#322C26;background:#26221E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-bdg.ex-c{background:#3B2F15;color:#F0C75E;border:1px solid #E6B84C}",
    "  :root:not([data-theme=\"light\"]) .rlcal-bdg.ex-e{background:#172554;color:#93C5FD;border:1px dashed #60A5FA}",
    "  :root:not([data-theme=\"light\"]) .rlcal-bdg.pay-w{background:#16322D;color:#6FD0BA;border:1px solid #4EB39E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-bdg.pay-d{background:#1C3B34;color:#8AE0CB;border:1px solid #4EB39E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-info b{color:#F3EDE6}",
    "  :root:not([data-theme=\"light\"]) .rlcal-info small{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rlcal-amt b{color:#F3EDE6}",
    "  :root:not([data-theme=\"light\"]) .rlcal-amt small{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rlcal-more{border-color:#4A4138;color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rlcal-more:active{background:#26221E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-empty{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .c39-bdg.exs{background:#3B2F15;color:#F0C75E;border:1px solid #E6B84C}",
    "  :root:not([data-theme=\"light\"]) .c39-bdg.est{background:#172554;color:#93C5FD;border:1px dashed #60A5FA}",
    "  :root:not([data-theme=\"light\"]) .c39-bdg.pay{background:#16322D;color:#6FD0BA;border:1px solid #4EB39E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-wbdg.exs{background:#3B2F15;color:#F0C75E;border:1px solid #E6B84C}",
    "  :root:not([data-theme=\"light\"]) .rlcal-wbdg.est{background:#172554;color:#93C5FD;border:1px dashed #60A5FA}",
    "  :root:not([data-theme=\"light\"]) .rlcal-wbdg.pay{background:#16322D;color:#6FD0BA;border:1px solid #4EB39E}",
    "  :root:not([data-theme=\"light\"]) .rlcal-wsubtx{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rlcal-amtlab.sure{color:#6FD0BA}",
    "  :root:not([data-theme=\"light\"]) .rlcal-amtlab.est{color:#93C5FD}",
    "}",
    ":root[data-theme=\"dark\"] .rlcal-scope{background:#26221E}",
    ":root[data-theme=\"dark\"] .rlcal-scope button{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rlcal-scope button.on{background:#152E24;color:#5EBD97;box-shadow:none;border:1px solid #4EA885}",
    ":root[data-theme=\"dark\"] .rlcal-viewseg{background:#26221E}",
    ":root[data-theme=\"dark\"] .rlcal-viewseg button{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rlcal-viewseg button.on{background:#4EA885;color:#10201C;font-weight:800;box-shadow:none}",
    ":root[data-theme=\"dark\"] .rlcal-navbtn{background:#1E1B18;border-color:#322C26;color:#F3EDE6}",
    ":root[data-theme=\"dark\"] .rlcal-navbtn:active{background:#26221E}",
    ":root[data-theme=\"dark\"] .rlcal-month{color:#F3EDE6}",
    ":root[data-theme=\"dark\"] .rlcal-legend{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rlcal-legend-r{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rlcal-dot{background:#E6B84C;box-sizing:border-box}",
    ":root[data-theme=\"dark\"] .rlcal-dot.dot-ex-c{background:#E6B84C}",
    ":root[data-theme=\"dark\"] .rlcal-dot.dot-ex-e{background:#60A5FA;border:none}",
    ":root[data-theme=\"dark\"] .rlcal-dot.dot-pay{background:#4EB39E}",
    ":root[data-theme=\"dark\"] .rlcal-dow{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rlcal-dow.sun{color:#F08A9A}",
    ":root[data-theme=\"dark\"] .rlcal-dow.sat{color:#7DB2E8}",
    ":root[data-theme=\"dark\"] .rlcal-cell{color:#F3EDE6}",
    ":root[data-theme=\"dark\"] .rlcal-cell.is-sun .n{color:#F08A9A}",
    ":root[data-theme=\"dark\"] .rlcal-cell.is-sat .n{color:#7DB2E8}",
    ":root[data-theme=\"dark\"] .rlcal-cell.is-today{border-color:#3A5A4A}",
    ":root[data-theme=\"dark\"] .rlcal-cell.is-sel{border-color:#4EA885;background:#152E24}",
    ":root[data-theme=\"dark\"] .rlcal-cell:active{background:#26221E}",
    ":root[data-theme=\"dark\"] .rlcal-cnt{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rlcal-cnt.ex{color:#E6B84C}",
    ":root[data-theme=\"dark\"] .rlcal-cnt.pay{color:#4EB39E}",
    ":root[data-theme=\"dark\"] .rlcal-det{border-top-color:#322C26}",
    ":root[data-theme=\"dark\"] .rlcal-det-h b{color:#F3EDE6}",
    ":root[data-theme=\"dark\"] .rlcal-det-h span{color:#E6B84C}",
    ":root[data-theme=\"dark\"] .rlcal-row{border-color:#322C26;background:#26221E}",
    ":root[data-theme=\"dark\"] .rlcal-bdg.ex-c{background:#3B2F15;color:#F0C75E;border:1px solid #E6B84C}",
    ":root[data-theme=\"dark\"] .rlcal-bdg.ex-e{background:#172554;color:#93C5FD;border:1px dashed #60A5FA}",
    ":root[data-theme=\"dark\"] .rlcal-bdg.pay-w{background:#16322D;color:#6FD0BA;border:1px solid #4EB39E}",
    ":root[data-theme=\"dark\"] .rlcal-bdg.pay-d{background:#1C3B34;color:#8AE0CB;border:1px solid #4EB39E}",
    ":root[data-theme=\"dark\"] .rlcal-info b{color:#F3EDE6}",
    ":root[data-theme=\"dark\"] .rlcal-info small{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rlcal-amt b{color:#F3EDE6}",
    ":root[data-theme=\"dark\"] .rlcal-amt small{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rlcal-more{border-color:#4A4138;color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rlcal-more:active{background:#26221E}",
    ":root[data-theme=\"dark\"] .rlcal-empty{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .c39-bdg.exs{background:#3B2F15;color:#F0C75E;border:1px solid #E6B84C}",
    ":root[data-theme=\"dark\"] .c39-bdg.est{background:#172554;color:#93C5FD;border:1px dashed #60A5FA}",
    ":root[data-theme=\"dark\"] .c39-bdg.pay{background:#16322D;color:#6FD0BA;border:1px solid #4EB39E}",
    ":root[data-theme=\"dark\"] .rlcal-wbdg.exs{background:#3B2F15;color:#F0C75E;border:1px solid #E6B84C}",
    ":root[data-theme=\"dark\"] .rlcal-wbdg.est{background:#172554;color:#93C5FD;border:1px dashed #60A5FA}",
    ":root[data-theme=\"dark\"] .rlcal-wbdg.pay{background:#16322D;color:#6FD0BA;border:1px solid #4EB39E}",
    ":root[data-theme=\"dark\"] .rlcal-wsubtx{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rlcal-amtlab.sure{color:#6FD0BA}",
    ":root[data-theme=\"dark\"] .rlcal-amtlab.est{color:#93C5FD}",
    /* v44-88: ‘지급 예정’ 배지 — 배당락 추정(점선 블루)과 구분되는 딥그린 은은한 배지 */
    ".rlcal-bdg.pay-w,.c39-bdg.pay,.rlcal-wbdg.pay{background:#E3F1E9;color:#14532D;border:1px solid #2F7D5B}",
    "@media (prefers-color-scheme: dark){:root:not([data-theme=\"light\"]) .rlcal-bdg.pay-w,:root:not([data-theme=\"light\"]) .c39-bdg.pay,:root:not([data-theme=\"light\"]) .rlcal-wbdg.pay{background:#143024;color:#8FE0B0;border:1px solid #3E9B72}}",
    ":root[data-theme=\"dark\"] .rlcal-bdg.pay-w,:root[data-theme=\"dark\"] .c39-bdg.pay,:root[data-theme=\"dark\"] .rlcal-wbdg.pay{background:#143024;color:#8FE0B0;border:1px solid #3E9B72}",
  ].join("\n");

  function injectCss() {
    if (document.getElementById(CSS_ID)) return;
    var st = document.createElement("style");
    st.id = CSS_ID;
    st.textContent = CSS_TEXT;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------------------------------------------------------------- 정렬 */
  function sortDayEvents(list, isMine, fx) {
    list.sort(function (a, b) {
      var da = a.determ === "estimated" ? 1 : 0, db = b.determ === "estimated" ? 1 : 0;
      if (da !== db) return da - db;
      if (!isMine) {
        var fa = FEATURED[a.sym], fb = FEATURED[b.sym];
        fa = fa == null ? 999 : fa; fb = fb == null ? 999 : fb;
        if (fa !== fb) return fa - fb;
      }
      var va = (Number(a.perShare) || 0) * (a.cur === "USD" ? fx : 1) * (isMine ? (Number(a.qty) || 0) : 1);
      var vb = (Number(b.perShare) || 0) * (b.cur === "USD" ? fx : 1) * (isMine ? (Number(b.qty) || 0) : 1);
      if (vb !== va) return vb - va;
      return a.sym < b.sym ? -1 : (a.sym > b.sym ? 1 : 0);
    });
    return list;
  }
  function sortNextList(list) {
    list.sort(function (a, b) {
      if (a.ymd !== b.ymd) return a.ymd < b.ymd ? -1 : 1;
      var ka = a.kind === "ex" ? 0 : 1, kb = b.kind === "ex" ? 0 : 1;
      if (ka !== kb) return ka - kb;
      var ea = a.determ === "estimated" ? 1 : 0, eb = b.determ === "estimated" ? 1 : 0;
      if (ea !== eb) return ea - eb;
      var fa = FEATURED[a.sym], fb = FEATURED[b.sym];
      fa = fa == null ? 999 : fa; fb = fb == null ? 999 : fb;
      if (fa !== fb) return fa - fb;
      var va = Number(a.perShare) || 0, vb = Number(b.perShare) || 0;
      if (vb !== va) return vb - va;
      return a.sym < b.sym ? -1 : (a.sym > b.sym ? 1 : 0);
    });
    return list;
  }
  function addDay(map, ymd, ev) {
    var arr = map[ymd];
    if (!arr) { arr = []; map[ymd] = arr; }
    arr.push(ev);
  }

  /* ---------------------------------------------------------------- mount */
  function mount(opts) {
    opts = opts || {};
    var rootEl = opts.root || null;
    var controlsEl = opts.controlsEl || (rootEl ? rootEl.querySelector(".rlcal-ctrls") : null);
    var calEl = opts.calEl || (rootEl ? rootEl.querySelector(".rlcal-cal") : null);
    var listEl = opts.listEl || (rootEl ? rootEl.querySelector("ul") : null);
    var countEl = opts.countEl || null;
    if (!controlsEl) return null;
    if (!calEl) {
      calEl = document.createElement("div");
      calEl.className = "rlcal-cal";
      calEl.hidden = true;
      if (listEl && listEl.parentNode) listEl.parentNode.insertBefore(calEl, listEl.nextSibling);
      else if (rootEl) rootEl.appendChild(calEl);
    }
    injectCss();

    var storageKey = "rl_calview_v1_" + (opts.id || "cal");
    var kind = opts.kind === "wk" ? "wk" : "c39";
    var listMax = Math.max(1, Number(opts.listMax) || (kind === "wk" ? 3 : 5));
    var emptyLiClass = kind === "wk" ? "wk39-empty" : "c39-upempty";

    var state = { scope: "mine", view: "list", monthY: 0, monthM: 0, monthInit: false, selectedYmd: "", expanded: false, listAllExpandedCount: listMax };
    /* v44-29: [전체 | 리스트] 더 보기 버튼 — 리스트 바로 아래에 만든다(달력 뷰에서는 숨김) */
    var moreEl = null;
    if (listEl && listEl.parentNode) {
      moreEl = document.createElement("button");
      moreEl.type = "button";
      moreEl.className = "rlcal-more rlcal-listmore";
      moreEl.setAttribute("data-rlcal-listmore", "1");
      moreEl.hidden = true;
      listEl.parentNode.insertBefore(moreEl, listEl.nextSibling);
      moreEl.addEventListener("click", function () {
        var todayStr = todayYmd();
        var idx = getAllIndex(todayStr);
        var total = idx.nextList.length;
        if (state.listAllExpandedCount >= total) state.listAllExpandedCount = listMax;
        else state.listAllExpandedCount = Math.min(total, Math.max(listMax, state.listAllExpandedCount) + LIST_MORE_STEP);
        if (state.scope === "all" && state.view === "list") renderAllList(todayStr);
      });
    }
    var mounted = true;

    /* ----- 옵션 기본값 ----- */
    function optGet(key, dflt) {
      if (opts[key] != null) return opts[key];
      return dflt;
    }
    function todayYmd() {
      var f = opts.getTodayYmd;
      return f ? String(f()) : seoulTodayYmd();
    }
    function getCalendar() { return opts.getCalendar ? opts.getCalendar() : null; }
    function getCalendarState() {
      if (opts.getCalendarState) return opts.getCalendarState();
      return getCalendar() ? "done" : "idle";
    }
    function getTaxMode() { return opts.getTaxMode ? opts.getTaxMode() : "after"; }
    function isUsd() { return !!(opts.getUsd && opts.getUsd()); }
    function getFx() {
      var fx = opts.getFx ? Number(opts.getFx()) : 1350;
      return (isFinite(fx) && fx >= 500 && fx <= 3000) ? fx : 1350;
    }
    function nameOf(sym, fallback) {
      if (opts.nameOf) return opts.nameOf(sym, fallback) || fallback || sym;
      return fallback || sym;
    }
    function codeOf(sym) {
      if (opts.codeOf) return opts.codeOf(sym);
      return defaultCodeOf(sym);
    }
    /* v44-56: 종목명 표기 규칙을 portfolio.html 종목 행과 통일 — 미국·해외는 티커 단독(JEPQ·SPYI), 국내(.KS/.KQ)는 짧은 종목명 */
    function listNameOf(sym, fallback) {
      var s = normSym(sym);
      if (/\.(KS|KQ)$/i.test(s)) return nameOf(s, fallback);
      return codeOf(s) || nameOf(s, fallback);
    }
    /* v44-56: 보조줄이 제목(티커)과 같은 코드로 시작하면 "JEPQ · " 접두 제거 */
    function listSubOf(subTxt, code, title) {
      var t = String(subTxt == null ? "" : subTxt);
      if (code && title === code) {
        if (t.indexOf(code + " · ") === 0) t = t.slice(code.length + 3);
        else if (t === code) t = "";
      }
      return t;
    }
    function currencyOf(sym, calIt) {
      if (opts.currencyOf) {
        var c = opts.currencyOf(sym, calIt);
        if (c) return String(c).toUpperCase();
      }
      return defaultCurrencyOf(sym, calIt);
    }
    function filterActive() {
      return !!(opts.filter && typeof opts.filter.active === "function" && opts.filter.active());
    }
    function filterMatch(acct, memo) {
      if (!filterActive()) return true;
      return !!(opts.filter && typeof opts.filter.match === "function" && opts.filter.match(acct, memo));
    }
    function filterLabel() {
      if (!filterActive()) return "";
      return (opts.filter && typeof opts.filter.label === "function" && opts.filter.label()) || "";
    }

    /* ----- 저장된 마지막 선택(범위·보기) ----- */
    function loadPrefs() {
      try {
        var raw = localStorage.getItem(storageKey);
        if (!raw) return;
        var o = JSON.parse(raw);
        if (!o || typeof o !== "object") return;
        if (o.scope === "mine" || o.scope === "all") state.scope = o.scope;
        if (o.view === "list" || o.view === "calendar") state.view = o.view;
      } catch (e) {}
    }
    function savePrefs() {
      try { localStorage.setItem(storageKey, JSON.stringify({ scope: state.scope, view: state.view })); } catch (e) {}
    }
    loadPrefs();

    /* ----- [전체] 병합용 도우미 (v44-29) -----
     *  · calItemHasFutureConfirmed: 공시 달력 항목에 오늘 이후 확정(추정 제외) 일정이 있는지
     *  · getHeldSymsForAll: 현재 보유(계좌·별칭 필터 적용) 종목의 중복 없는 심볼 목록 */
    function calItemHasFutureConfirmed(calIt, todayStr) {
      if (!calIt || !Array.isArray(calIt.events)) return false;
      for (var i = 0; i < calIt.events.length; i++) {
        var ev = calIt.events[i] || {};
        if (ev.status === "estimated") continue;
        var amt = Number(ev.amount);
        if (!(amt > 0)) continue;
        var ex = validYmd(ev.exDate), pay = validYmd(ev.payDate), rec = validYmd(ev.recordDate);
        if (ex && ex >= todayStr) return true;
        if (pay && pay >= todayStr) return true;
        if (!pay && rec && rec >= todayStr) return true;
      }
      return false;
    }
    function getHeldSymsForAll() {
      var raw = opts.getHoldings ? (opts.getHoldings() || []) : [];
      var out = [], seen = {};
      for (var i = 0; i < raw.length; i++) {
        var h = raw[i] || {};
        var sym = normSym(h.sym != null ? h.sym : (h.symbol != null ? h.symbol : ""));
        var qty = Math.floor(Number(h.qty != null ? h.qty : h.shares) || 0);
        if (!sym || qty <= 0) continue;
        if (!filterMatch(h.acct, h.memo)) continue;
        if (!seen[sym]) { seen[sym] = true; out.push(sym); }
      }
      return out;
    }

    /* ----- v44-88 ‘지급 예정’ 행 만들기 -----
     *  · pendingFromCalItem   : 공시 달력 확정 이벤트 중 배당락 지났고 지급일이 아직 전인 건(공시 payDate · 없으면 배당락+7일 추정)
     *  · pendingFromPastEvents: 공시 달력에 없는 최근 배당락 이력(Yahoo · opts.getPastEvents) 중 아직 지급 전인 건
     *    (공시 달력에 같은 배당락(±3일)이 있으면 공시 쪽 정밀 값만 사용해 중복을 막는다) */
    function pendingFromCalItem(sym, calIt, todayStr, cur, nm, cd, qty) {
      var out = [];
      if (!calIt || !Array.isArray(calIt.events)) return out;
      var evs = calIt.events;
      for (var i = 0; i < evs.length; i++) {
        var ev = evs[i] || {};
        if (ev.status === "estimated") continue;
        var amt = Number(ev.amount);
        if (!(amt > 0)) continue;
        var ex = validYmd(ev.exDate);
        if (!ex || ex >= todayStr) continue; /* 아직 배당락 전 → 다음 일정으로 표시 */
        var info = payInfoOf(ev.payDate, ex);
        if (!info || !withinPayWindow(todayStr, info.ymd)) continue; /* 지급일 + 2일 지나면 빠짐 */
        out.push({ kind: "pay", determ: "upcoming", pendingPay: true, payEst: info.est, sym: sym, code: cd, name: nm, cur: cur, perShare: amt, qty: qty || 0, ymd: info.ymd, exDate: ex, payDate: info.est ? "" : info.ymd, recordDate: validYmd(ev.recordDate), freqLabel: "" });
      }
      return out;
    }
    function pendingFromPastEvents(sym, calIt, todayStr, cur, nm, cd, qty) {
      var out = [];
      if (!opts.getPastEvents) return out;
      var raw = [];
      try { raw = opts.getPastEvents(sym) || []; } catch (e) { raw = []; }
      if (!raw.length) return out;
      var calEx = [];
      if (calIt && Array.isArray(calIt.events)) {
        for (var i = 0; i < calIt.events.length; i++) {
          var cex = validYmd((calIt.events[i] || {}).exDate);
          if (cex) calEx.push(cex);
        }
      }
      var seen = {};
      for (var j = 0; j < raw.length; j++) {
        var pe = raw[j] || {};
        var ex = validYmd(pe.exDate);
        var amt = Number(pe.amount);
        if (!ex || !(amt > 0) || ex >= todayStr) continue;
        var near = false;
        for (var c = 0; c < calEx.length; c++) if (Math.abs(diffDays(ex, calEx[c])) <= 3) { near = true; break; }
        if (near) continue; /* 공시 달력 이벤트는 pendingFromCalItem/공시 payDate 경로로 */
        var info = payInfoOf(pe.payDate, ex);
        if (!info || !withinPayWindow(todayStr, info.ymd)) continue;
        var key = ex + "|" + info.ymd;
        if (seen[key]) continue;
        seen[key] = true;
        out.push({ kind: "pay", determ: "upcoming", pendingPay: true, payEst: info.est, sym: sym, code: cd, name: nm, cur: cur, perShare: amt, qty: qty || 0, ymd: info.ymd, exDate: ex, payDate: info.est ? "" : info.ymd, recordDate: "", freqLabel: pe.freqLabel || "" });
      }
      return out;
    }

    /* ----- 전체(확정 공시 + 내 종목 배당락 추정) 인덱스 — calendar 데이터 참조·날짜·보유/추정이 바뀌면 다시 만든다 ----- */
    var allCache = null;
    function getAllIndex(todayStr) {
      var cal = getCalendar();
      var calItems = (cal && cal.items) ? cal.items : null;
      /* v44-29: [전체]에도 '내 종목'의 배당락 추정(파란 점)을 병합 — 확정 공시 미래 일정이 없는 보유 종목만 */
      /* v44-88: [전체]에도 ‘내 종목’의 지급 예정(공시 달력에 없는 최근 배당락 이력)을 병합 */
      var heldSyms = getHeldSymsForAll();
      var ests = [], estParts = [];
      var heldPending = [], heldPendingSig = [];
      for (var he = 0; he < heldSyms.length; he++) {
        var hsym = heldSyms[he];
        var hcal = calItems ? calItems[hsym] : null;
        var hcur = currencyOf(hsym, hcal);
        var hnm = nameOf(hsym, (hcal && hcal.name) || null);
        var hcd = codeOf(hsym);
        var hp = pendingFromPastEvents(hsym, hcal, todayStr, hcur, hnm, hcd, 0);
        for (var hpi = 0; hpi < hp.length; hpi++) {
          heldPending.push(hp[hpi]);
          heldPendingSig.push(hsym + "|" + hp[hpi].exDate + "|" + hp[hpi].ymd + "|" + hp[hpi].perShare);
        }
        if (calItemHasFutureConfirmed(hcal, todayStr)) continue;
        var hest = null;
        if (opts.getEstimate) { try { hest = opts.getEstimate(hsym); } catch (e) { hest = null; } }
        if (hest && validYmd(hest.date) && hest.date >= todayStr && Number(hest.amount) > 0) {
          ests.push({ sym: hsym, date: String(hest.date), amount: Number(hest.amount), freqLabel: hest.freqLabel || "" });
          estParts.push(hsym + "|" + hest.date + "|" + hest.amount + "|" + (hest.freqLabel || ""));
        }
      }
      var estSig = estParts.join(";") + "#" + heldPendingSig.join(";");
      if (allCache && allCache.cal === cal && allCache.today === todayStr && allCache.estSig === estSig) return allCache;
      var idx = { cal: cal, today: todayStr, exByYmd: {}, payByYmd: {}, nextList: [], nextBySym: {}, totalCount: 0, upcomingSymCount: 0, confirmedUpcomingCount: 0, estCount: 0, estSig: estSig, ok: !!(cal && cal.items) };
      if (cal && cal.items) {
        var syms = Object.keys(cal.items);
        idx.totalCount = syms.length;
        var rows = [], rowSeen = {};
        var pushRow = function (ev) {
          if (!ev) return;
          var key = ev.sym + "|" + ev.kind + "|" + ev.ymd;
          if (rowSeen[key]) return;
          rowSeen[key] = true;
          rows.push(ev);
        };
        for (var si = 0; si < syms.length; si++) {
          var sym = syms[si];
          var it = cal.items[sym];
          if (!it) continue;
          var cur = currencyOf(sym, it);
          var nm = nameOf(sym, it.name || sym);
          var cd = codeOf(sym);
          var events = Array.isArray(it.events) ? it.events : [];
          var best = null;
          for (var ei = 0; ei < events.length; ei++) {
            var ev = events[ei] || {};
            var amt = Number(ev.amount);
            if (!(amt > 0)) continue;
            var ex = validYmd(ev.exDate);
            var pay = validYmd(ev.payDate);
            var rec = validYmd(ev.recordDate);
            var isEst = ev.status === "estimated";
            /* v44-88: 배당락은 지났지만 지급일(또는 배당락+7일 추정)이 아직 안 지난(지난 뒤 2일 이내) 일정 */
            var pendInfo = null;
            if (ex && ex < todayStr && !isEst) {
              var pi = payInfoOf(pay, ex);
              if (pi && withinPayWindow(todayStr, pi.ymd)) pendInfo = pi;
            }
            if (ex) {
              addDay(idx.exByYmd, ex, { kind: "ex", determ: isEst ? "estimated" : "confirmed", sym: sym, code: cd, name: nm, cur: cur, perShare: amt, ymd: ex, exDate: ex, payDate: pay, recordDate: rec, freqLabel: "" });
            }
            if (pay) {
              addDay(idx.payByYmd, pay, { kind: "pay", determ: pay <= todayStr ? "paid" : "upcoming", sym: sym, code: cd, name: nm, cur: cur, perShare: amt, ymd: pay, exDate: ex, payDate: pay, recordDate: rec, freqLabel: "" });
            } else if (pendInfo && pendInfo.est) {
              addDay(idx.payByYmd, pendInfo.ymd, { kind: "pay", determ: "upcoming", pendingPay: true, payEst: true, sym: sym, code: cd, name: nm, cur: cur, perShare: amt, ymd: pendInfo.ymd, exDate: ex, payDate: "", recordDate: rec, freqLabel: "" });
            }
            if (pendInfo) {
              pushRow({ kind: "pay", ymd: pendInfo.ymd, determ: "upcoming", pendingPay: true, payEst: pendInfo.est, sym: sym, code: cd, name: nm, cur: cur, perShare: amt, exDate: ex, payDate: pendInfo.est ? "" : pendInfo.ymd, recordDate: rec });
            }
            var cand = null;
            if (ex && ex >= todayStr) cand = { kind: "ex", ymd: ex, refRec: false };
            else if (pay && pay >= todayStr) cand = { kind: "pay", ymd: pay, refRec: false };
            else if (!pay && rec && rec >= todayStr && !pendInfo) cand = { kind: "ex", ymd: rec, refRec: true };
            if (cand && (!best || cand.ymd < best.ymd || (cand.ymd === best.ymd && cand.kind === "ex" && best.kind !== "ex"))) {
              cand.sym = sym; cand.code = cd; cand.name = nm; cand.cur = cur; cand.perShare = amt;
              cand.exDate = ex; cand.payDate = pay; cand.recordDate = rec;
              cand.determ = isEst ? "estimated" : (cand.kind === "pay" ? "upcoming" : "confirmed");
              best = cand;
            }
          }
          if (best) pushRow(best);
        }
        /* 내 종목 추정 이벤트 병합 — [전체] 달력·리스트에 파란 점(배당락 추정)으로 표시 */
        for (var e2i = 0; e2i < ests.length; e2i++) {
          var e2 = ests[e2i];
          var e2it = calItems ? calItems[e2.sym] : null;
          var e2cur = currencyOf(e2.sym, e2it);
          var e2nm = nameOf(e2.sym, (e2it && e2it.name) || null);
          var e2cd = codeOf(e2.sym);
          var e2ev = { kind: "ex", determ: "estimated", sym: e2.sym, code: e2cd, name: e2nm, cur: e2cur, perShare: e2.amount, ymd: e2.date, exDate: "", payDate: "", recordDate: "", freqLabel: e2.freqLabel || "", fromMine: true };
          addDay(idx.exByYmd, e2.date, e2ev);
          pushRow(e2ev);
          idx.estCount++;
        }
        /* v44-88: 내 종목 지급 예정(공시 달력에 없는 최근 배당락) 병합 */
        for (var hpi2 = 0; hpi2 < heldPending.length; hpi2++) {
          var hpe = heldPending[hpi2];
          addDay(idx.payByYmd, hpe.ymd, hpe);
          pushRow(hpe);
        }
        idx.nextList = rows;
        sortNextList(idx.nextList);
        idx.confirmedUpcomingCount = 0;
        for (var ci = 0; ci < idx.nextList.length; ci++) {
          if (idx.nextList[ci].determ !== "estimated") idx.confirmedUpcomingCount++;
          if (!idx.nextBySym[idx.nextList[ci].sym]) idx.nextBySym[idx.nextList[ci].sym] = idx.nextList[ci];
        }
        idx.upcomingSymCount = idx.nextList.length;
      }
      allCache = idx;
      return idx;
    }

    /* ----- 내 종목 인덱스 — 매번 현재 보유·필터·추정으로 새로 만든다(종목 ≤ 50) ----- */
    function getMineIndex(todayStr) {
      var cal = getCalendar();
      var items = cal && cal.items ? cal.items : null;
      var raw = opts.getHoldings ? (opts.getHoldings() || []) : [];
      var fx = getFx();
      var bySym = {}, order = [];
      for (var hi = 0; hi < raw.length; hi++) {
        var h = raw[hi] || {};
        var sym = normSym(h.sym != null ? h.sym : (h.symbol != null ? h.symbol : ""));
        var qty = Math.floor(Number(h.qty != null ? h.qty : h.shares) || 0);
        if (!sym || qty <= 0) continue;
        if (!filterMatch(h.acct, h.memo)) continue;
        if (!bySym[sym]) { bySym[sym] = 0; order.push(sym); }
        bySym[sym] += qty;
      }
      var idx = { exByYmd: {}, payByYmd: {}, symCount: order.length, totalCount: order.length, ok: !!items, order: order };
      for (var oi = 0; oi < order.length; oi++) {
        var osym = order[oi];
        var oqty = bySym[osym];
        var calIt = items ? items[osym] : null;
        var cur = currencyOf(osym, calIt);
        var nm = nameOf(osym, (calIt && calIt.name) || null);
        var cd = codeOf(osym);
        var hasFuture = false;
        var evs = (calIt && Array.isArray(calIt.events)) ? calIt.events : [];
        for (var ei2 = 0; ei2 < evs.length; ei2++) {
          var ev2 = evs[ei2] || {};
          var amt2 = Number(ev2.amount);
          if (!(amt2 > 0)) continue;
          if (ev2.status === "estimated") continue; /* 추정 상태 공시는 아래 주기 추정에 맡긴다 */
          var ex2 = validYmd(ev2.exDate);
          var pay2 = validYmd(ev2.payDate);
          var rec2 = validYmd(ev2.recordDate);
          if (ex2) {
            if (ex2 >= todayStr) hasFuture = true;
            addDay(idx.exByYmd, ex2, { kind: "ex", determ: "confirmed", sym: osym, code: cd, name: nm, cur: cur, perShare: amt2, qty: oqty, ymd: ex2, exDate: ex2, payDate: pay2, recordDate: rec2, freqLabel: "" });
          }
          if (pay2) {
            if (pay2 >= todayStr) hasFuture = true;
            addDay(idx.payByYmd, pay2, { kind: "pay", determ: pay2 <= todayStr ? "paid" : "upcoming", sym: osym, code: cd, name: nm, cur: cur, perShare: amt2, qty: oqty, ymd: pay2, exDate: ex2, payDate: pay2, recordDate: rec2, freqLabel: "" });
          } else if (ex2 && ex2 < todayStr) {
            /* v44-88: 지급일 공시 전 — 배당락일 + 7일을 지급 추정일로 ‘지급 예정’ 유지 */
            var pinfo2 = payInfoOf("", ex2);
            if (pinfo2 && withinPayWindow(todayStr, pinfo2.ymd)) {
              addDay(idx.payByYmd, pinfo2.ymd, { kind: "pay", determ: "upcoming", pendingPay: true, payEst: true, sym: osym, code: cd, name: nm, cur: cur, perShare: amt2, qty: oqty, ymd: pinfo2.ymd, exDate: ex2, payDate: "", recordDate: rec2, freqLabel: "" });
            }
          }
          if (!pay2 && rec2 && rec2 >= todayStr) hasFuture = true;
        }
        /* v44-88: 공시 달력에 없는 최근 배당락 이력(Yahoo) 중 배당락은 지났고 아직 지급 전인 일정 → 지급 예정 */
        var pendEvs = pendingFromPastEvents(osym, calIt, todayStr, cur, nm, cd, oqty);
        for (var pi2 = 0; pi2 < pendEvs.length; pi2++) addDay(idx.payByYmd, pendEvs[pi2].ymd, pendEvs[pi2]);
        if (!hasFuture && opts.getEstimate) {
          var est = null;
          try { est = opts.getEstimate(osym); } catch (e) { est = null; }
          if (est && validYmd(est.date) && est.date >= todayStr && Number(est.amount) > 0) {
            addDay(idx.exByYmd, est.date, { kind: "ex", determ: "estimated", sym: osym, code: cd, name: nm, cur: cur, perShare: Number(est.amount), qty: oqty, ymd: est.date, exDate: "", payDate: "", recordDate: "", freqLabel: est.freqLabel || "" });
          }
        }
      }
      return idx;
    }

    /* ----- 내 종목 ‘배당 일정’ 리스트(v44-25 · v44-88) -----
     * 달력 뷰와 100% 같은 getMineIndex() 결과에서 뽑는다.
     *  · v44-88: 지급 예정 — 배당락일(exDate)은 지났지만 지급일(payDate, 없으면 배당락+7일 추정)이
     *    아직 안 지났거나 지난 뒤 2일(증권사 입금 시차) 이내인 일정을 ‘지급 예정’으로 함께 표시.
     *    같은 종목의 ‘다음 배당락(추정)’ 일정과 나란히 보여 줄 수 있다.
     *  · listCurrentMonthOnly: 오늘(Asia/Seoul)의 이번 달 일정만 (홈 리스트 · 달력 뷰는 월별 자유). */
    function getMineNextList(todayStr, maxN, horizonDays) {
      todayStr = validYmd(todayStr) ? todayStr : todayYmd();
      var horizon = (horizonDays != null && isFinite(Number(horizonDays))) ? Number(horizonDays) : 120;
      var monthOnly = !!opts.listCurrentMonthOnly;
      var curMonth = todayStr.slice(0, 7);
      var idx = getMineIndex(todayStr);
      var hasOrder = !!idx.order;
      var orderMap = {};
      if (hasOrder) for (var oi = 0; oi < idx.order.length; oi++) orderMap[idx.order[oi]] = oi;
      var rows = [], seenRow = {};
      function pushRow(ev) {
        if (!ev) return;
        var key = ev.sym + "|" + ev.kind + "|" + ev.ymd;
        if (seenRow[key]) return;
        seenRow[key] = true;
        rows.push(ev);
      }
      function inListMonth(ymd) {
        return !monthOnly || String(ymd || "").slice(0, 7) === curMonth;
      }
      /* (1) 지급 예정 — 배당락은 지났고 지급일(또는 추정일)이 아직 안 지난(지난 뒤 2일 이내 포함) 일정 */
      var k;
      for (k in idx.payByYmd) if (Object.prototype.hasOwnProperty.call(idx.payByYmd, k)) {
        var arrP = idx.payByYmd[k] || [];
        for (var pi = 0; pi < arrP.length; pi++) {
          var pev = arrP[pi];
          if (!pev || pev.kind !== "pay") continue;
          var pex = validYmd(pev.exDate);
          if (!pex || pex >= todayStr) continue;             /* 아직 배당락 전이면 (2)의 다음 일정으로 표시 */
          if (!withinPayWindow(todayStr, pev.ymd)) continue; /* 지급일 + 2일 지나면 자연스럽게 빠짐 */
          if (horizon >= 0 && diffDays(todayStr, pev.ymd) > horizon) continue;
          if (!inListMonth(pev.ymd)) continue;
          var clone = {};
          for (var ck in pev) if (Object.prototype.hasOwnProperty.call(pev, ck)) clone[ck] = pev[ck];
          clone.determ = "upcoming"; /* 배당락 지났어도 입금 전 → ‘지급 예정’ 배지 */
          clone.pendingPay = true;
          pushRow(clone);
        }
      }
      /* (2) 오늘 이후 가장 가까운 일정 1건/종목 — 기존 (배당락 확정 · 배당락 추정 · 배당락 당일 지급 예정) */
      var best = {};
      function consider(ev) {
        if (!ev) return;
        var ymd = validYmd(ev.ymd);
        if (!ymd || ymd < todayStr) return;
        if (ev.kind === "pay") {
          var cex = validYmd(ev.exDate);
          if ((cex && cex < todayStr) || (!cex && ev.pendingPay)) return; /* 지급 예정 행으로 별도 처리 */
        }
        if (horizon >= 0 && diffDays(todayStr, ymd) > horizon) return;
        if (!inListMonth(ymd)) return;
        var cur = best[ev.sym];
        if (!cur || ymd < cur.ymd || (ymd === cur.ymd && ev.kind === "ex" && cur.kind !== "ex")) best[ev.sym] = ev;
      }
      for (k in idx.exByYmd) if (Object.prototype.hasOwnProperty.call(idx.exByYmd, k)) {
        var arrEx = idx.exByYmd[k] || [];
        for (var i = 0; i < arrEx.length; i++) consider(arrEx[i]);
      }
      for (k in idx.payByYmd) if (Object.prototype.hasOwnProperty.call(idx.payByYmd, k)) {
        var arrPay = idx.payByYmd[k] || [];
        for (var j = 0; j < arrPay.length; j++) consider(arrPay[j]);
      }
      for (var bs in best) if (Object.prototype.hasOwnProperty.call(best, bs)) pushRow(best[bs]);
      rows.sort(function (a, b) {
        if (a.ymd !== b.ymd) return a.ymd < b.ymd ? -1 : 1;
        var ka = a.kind === "ex" ? 0 : 1, kb = b.kind === "ex" ? 0 : 1;
        if (ka !== kb) return ka - kb;
        var ea = a.determ === "estimated" ? 1 : 0, eb = b.determ === "estimated" ? 1 : 0;
        if (ea !== eb) return ea - eb;
        var oa = orderMap[a.sym] == null ? 999 : orderMap[a.sym], ob = orderMap[b.sym] == null ? 999 : orderMap[b.sym];
        if (oa !== ob) return oa - ob;
        return a.sym < b.sym ? -1 : (a.sym > b.sym ? 1 : 0);
      });
      for (var n = 0; n < rows.length; n++) rows[n] = shallowWithDays(rows[n], todayStr);
      if (maxN != null && isFinite(Number(maxN)) && Number(maxN) >= 0) rows = rows.slice(0, Number(maxN));
      return rows;
    }
    function shallowWithDays(ev, todayStr) {
      var o = {};
      for (var key in ev) if (Object.prototype.hasOwnProperty.call(ev, key)) o[key] = ev[key];
      o.date = ev.ymd;
      o.daysUntil = diffDays(todayStr, ev.ymd);
      o.kindOrig = ev.kind;
      return o;
    }

    /* ----- 컨트롤 ----- */
    function ensureControls() {
      if (controlsEl.getAttribute("data-rlcal-ready") === "1") return;
      controlsEl.innerHTML =
        '<div class="rlcal-top">' +
          '<div class="rlcal-scope" role="group" aria-label="배당 일정 범위">' +
            '<button type="button" data-rlcal-scope="mine" aria-pressed="true">내 종목</button>' +
            '<button type="button" data-rlcal-scope="all" aria-pressed="false">전체</button>' +
          '</div>' +
        '</div>' +
        '<div class="rlcal-viewseg" role="group" aria-label="보기 방식">' +
          '<button type="button" data-rlcal-view="list" aria-pressed="true">리스트</button>' +
          '<button type="button" data-rlcal-view="calendar" aria-pressed="false">달력</button>' +
        '</div>';
      controlsEl.setAttribute("data-rlcal-ready", "1");
      controlsEl.addEventListener("click", function (ev) {
        var t = ev.target;
        if (!t || !t.closest) return;
        var sb = t.closest("button[data-rlcal-scope]");
        if (sb) { setScope(sb.getAttribute("data-rlcal-scope")); return; }
        var vb = t.closest("button[data-rlcal-view]");
        if (vb) { setView(vb.getAttribute("data-rlcal-view")); return; }
      });
      calEl.addEventListener("click", function (ev) {
        var t = ev.target;
        if (!t || !t.closest) return;
        var nb = t.closest("button[data-rlcal-nav]");
        if (nb) { moveMonth(Number(nb.getAttribute("data-rlcal-nav"))); return; }
        var db = t.closest("button[data-rlcal-day]");
        if (db) { selectDay(db.getAttribute("data-rlcal-day")); return; }
        var mb = t.closest("button[data-rlcal-more]");
        if (mb) { state.expanded = mb.getAttribute("data-rlcal-more") === "more"; renderCalendarNow(); return; }
      });
    }
    function syncControls() {
      var sb = controlsEl.querySelectorAll("button[data-rlcal-scope]");
      for (var i = 0; i < sb.length; i++) {
        var on = sb[i].getAttribute("data-rlcal-scope") === state.scope;
        sb[i].classList.toggle("on", on);
        sb[i].setAttribute("aria-pressed", on ? "true" : "false");
      }
      var vb = controlsEl.querySelectorAll("button[data-rlcal-view]");
      for (var j = 0; j < vb.length; j++) {
        var on2 = vb[j].getAttribute("data-rlcal-view") === state.view;
        vb[j].classList.toggle("on", on2);
        vb[j].setAttribute("aria-pressed", on2 ? "true" : "false");
      }
    }

    function isMineList() { return state.scope === "mine" && state.view === "list"; }

    function callMineList() {
      if (typeof opts.onMineListNeeded === "function") {
        try { opts.onMineListNeeded(); } catch (e) {}
      }
    }

    function setScope(scope) {
      scope = scope === "all" ? "all" : "mine";
      if (state.scope === scope) return;
      state.scope = scope;
      state.expanded = false;
      state.listAllExpandedCount = listMax;
      savePrefs();
      if (isMineList()) callMineList();
      refresh();
    }
    function setView(view) {
      view = view === "calendar" ? "calendar" : "list";
      if (state.view === view) return;
      state.view = view;
      state.expanded = false;
      state.listAllExpandedCount = listMax;
      savePrefs();
      if (isMineList()) callMineList();
      refresh();
    }
    function moveMonth(delta) {
      if (!isFinite(delta) || !delta) return;
      var total = state.monthY * 12 + (state.monthM - 1) + delta;
      state.monthY = Math.floor(total / 12);
      state.monthM = ((total % 12) + 12) % 12 + 1;
      state.selectedYmd = "";
      state.expanded = false;
      renderCalendarNow();
    }
    function selectDay(ymd) {
      if (!validYmd(ymd)) return;
      state.selectedYmd = ymd;
      state.expanded = false;
      renderCalendarNow();
    }

    /* ----- 리스트(전체) ----- */
    function allListRowHtml(it, todayStr) {
      var p = parseYmd(it.ymd);
      var mm = p ? p.mo : 0, dd = p ? p.d : 0;
      var du = diffDays(todayStr, it.ymd);
      var dday = du === 0 ? "오늘" : (du > 0 ? "D-" + du : "D+" + (-du));
      var badge, bcls;
      if (it.kind === "ex") {
        if (it.determ === "estimated") { badge = "배당락 추정"; bcls = "est"; }
        else { badge = "배당락 확정"; bcls = "exs"; }
      } else {
        badge = it.determ === "paid" ? "지급 확정" : "지급 예정";
        bcls = "pay";
      }
      var sub;
      if (it.kind === "ex") {
        if (it.determ === "estimated") sub = (it.freqLabel ? it.freqLabel + " · " : "") + "내 종목";
        else if (it.refRec) sub = (it.exDate ? "배당락 " + mmdd(it.exDate) + " (확정) · " : "") + "지급 공시 전";
        else if (it.payDate) sub = "지급 " + mmdd(it.payDate);
        else if (it.recordDate) sub = "기준일 " + mmdd(it.recordDate) + " · 지급 공시 전";
        else sub = "지급 공시 전";
      } else if (it.payEst) {
        sub = it.exDate ? ("배당락 " + mmdd(it.exDate) + " · 지급일 추정") : "지급일 추정";
      } else {
        sub = it.exDate ? ("배당락 " + mmdd(it.exDate) + " (확정)") : "지급 예정";
      }
      var amt = fmtPerShare(it.perShare, it.cur);
      /* v44-56: 전체 리스트도 같은 종목명 규칙 — 미국·해외는 티커 단독, 국내는 짧은 종목명 · 보조줄 중복 티커 제거 */
      var nm = listNameOf(it.sym, it.name || it.sym);
      var subCode = listSubOf(it.code + " · " + sub, it.code, nm);
      if (kind === "wk") {
        return '<li data-sym="' + esc(it.sym) + '" data-kind="' + esc(it.kind) + '" data-determ="' + esc(it.determ) + '">' +
          '<span class="wd39"><b>' + mm + "/" + dd + '</b><em>' + dday + '</em></span>' +
          '<span class="wn39"><b>' + esc(nm) + '</b><small class="rlcal-wsub"><span class="rlcal-wbdg ' + bcls + '">' + badge + '</span><span class="rlcal-wsubtx">' + esc(subCode) + '</span></small></span>' +
          '<span class="wa39"><b>' + esc(amt) + '</b><small>1주당·세전</small></span>' +
          '</li>';
      }
      return '<li data-sym="' + esc(it.sym) + '" data-kind="' + esc(it.kind) + '" data-determ="' + esc(it.determ) + '">' +
        '<span class="c39-upd"><b>' + mm + "/" + dd + '</b><em>' + dday + '</em></span>' +
        '<span class="c39-upn"><b>' + esc(nm) + '</b><small class="c39-sub"><span class="c39-bdg ' + bcls + '">' + badge + '</span><span class="c39-subtx">' + esc(subCode) + '</span></small></span>' +
        '<span class="c39-upa"><b>' + esc(amt) + '</b><small>1주당·세전</small></span>' +
        '</li>';
    }

    function renderAllList(todayStr) {
      if (!listEl) return;
      var calState = getCalendarState();
      var idx = getAllIndex(todayStr);
      var monthOnly = !!opts.listCurrentMonthOnly;
      var curMonth = todayStr.slice(0, 7);
      var list = idx.nextList;
      /* v44-88: 홈 리스트는 이번 달(오늘 Asia/Seoul) 일정만 */
      if (monthOnly) list = list.filter(function (it) { return String(it.ymd || "").slice(0, 7) === curMonth; });
      /* v44-29/88: [전체] 건수 — 표시 리스트 기준 확정 + 내 종목 배당락 추정 병합 건수 */
      if (countEl) {
        if (idx.ok) {
          var cfN = 0, estN = 0;
          for (var ci = 0; ci < list.length; ci++) { if (list[ci].determ === "estimated") estN++; else cfN++; }
          countEl.textContent = estN > 0 ? ("확정 " + cfN + "종 · 추정 " + estN + "종") : ("확정 " + cfN + "종");
        } else countEl.textContent = "—";
      }
      if (!idx.ok) {
        var msg = calState === "error"
          ? "확정 배당 일정을 불러오지 못했어요. 잠시 후 다시 시도해 주세요."
          : "확정 배당 일정을 불러오는 중…";
        listEl.innerHTML = '<li class="' + emptyLiClass + '">' + msg + '</li>';
        if (moreEl) moreEl.hidden = true;
        return;
      }
      if (!list.length) {
        listEl.innerHTML = '<li class="' + emptyLiClass + '">' + (monthOnly ? '이번 달 예정된 배당이 없어요. <a href="./calendar.html">월별 배당 보기 →</a>' : '다가오는 확정 배당 일정이 없어요.') + '</li>';
        if (moreEl) moreEl.hidden = true;
        return;
      }
      var total = list.length;
      var showCount = Math.max(listMax, Number(state.listAllExpandedCount) || listMax);
      var show = list.slice(0, showCount);
      var html = "";
      for (var i = 0; i < show.length; i++) html += allListRowHtml(show[i], todayStr);
      listEl.innerHTML = html;
      /* v44-29: [전체 | 리스트] '+ 더 보기' 펼치기/접기 버튼 */
      if (moreEl) {
        if (total > listMax) {
          moreEl.hidden = false;
          if (show.length >= total) {
            moreEl.textContent = "접기";
            moreEl.setAttribute("aria-expanded", "true");
          } else {
            var remain = total - show.length;
            moreEl.textContent = (remain > LIST_MORE_STEP)
              ? ("+ " + LIST_MORE_STEP + "건 더 보기 (남은 " + remain + "건)")
              : ("+ " + remain + "건 더 보기");
            moreEl.setAttribute("aria-expanded", "false");
          }
        } else {
          moreEl.hidden = true;
        }
      }
    }

    /* ----- 달력 ----- */
    function detailParts(ev, todayStr, forceMine) {
      var btxt, bcls;
      if (ev.kind === "ex") {
        if (ev.determ === "estimated") { btxt = "배당락 추정"; bcls = "ex-e"; }
        else { btxt = "배당락 확정"; bcls = "ex-c"; }
      } else {
        if (ev.determ === "paid") { btxt = "지급 확정"; bcls = "pay-d"; }
        else { btxt = "지급 예정"; bcls = "pay-w"; }
      }
      var sub, amt, label, sure = false;
      var isMineScope = forceMine || state.scope === "mine";
      if (!isMineScope) {
        if (ev.kind === "ex") {
          if (ev.determ === "estimated") sub = ev.code + (ev.freqLabel ? " · " + ev.freqLabel : "") + " · 내 종목";
          else if (ev.payDate) sub = ev.code + " · 지급 " + mmdd(ev.payDate);
          else if (ev.recordDate) sub = ev.code + " · 기준일 " + mmdd(ev.recordDate) + " · 지급 공시 전";
          else sub = ev.code + " · 지급 공시 전";
        } else {
          sub = ev.code + (ev.exDate ? " · 배당락 " + mmdd(ev.exDate) : "");
          if (ev.payEst) sub += " · 지급일 추정";
        }
        amt = fmtPerShare(ev.perShare, ev.cur);
        label = "1주당·세전";
      } else {
        var before = getTaxMode() === "before";
        var fx = getFx();
        var rate = ev.cur === "USD" ? fx : 1;
        var tax = ev.cur === "USD" ? 0.15 : 0.154;
        var won = (Number(ev.perShare) || 0) * (Number(ev.qty) || 0) * rate * (before ? 1 : (1 - tax));
        amt = isUsd() ? fmtUsdMoney(won / fx) : fmtKrw(won);
        sure = ev.kind === "pay" || ev.determ === "confirmed" || ev.determ === "paid";
        label = sure ? (before ? "확정·세전" : "확정·세후") : (before ? "예상·세전" : "예상·세후");
        if (ev.kind === "ex") {
          if (sure) {
            if (ev.payDate) sub = ev.code + " · 지급 " + mmdd(ev.payDate);
            else if (ev.recordDate) sub = ev.code + " · 기준일 " + mmdd(ev.recordDate) + " · 지급 공시 전";
            else sub = ev.code + " · 지급 공시 전";
          } else {
            sub = ev.code + (ev.freqLabel ? " · " + ev.freqLabel : "");
          }
        } else {
          sub = ev.code + (ev.exDate ? " · 배당락 " + mmdd(ev.exDate) : " · 지급");
          if (ev.payEst) sub += " · 지급일 추정";
        }
      }
      return { btxt: btxt, bcls: bcls, sub: sub, amt: amt, label: label, sure: sure };
    }
    function detailRowHtml(ev, todayStr) {
      var p = detailParts(ev, todayStr, false);
      /* v44-56: 달력 상세 행도 같은 종목명 규칙 — 미국·해외는 티커 단독, 국내는 짧은 종목명 · 보조줄 중복 티커 제거 */
      var dnm = listNameOf(ev.sym, ev.name);
      var dsub = listSubOf(p.sub, ev.code, dnm);
      return '<li class="rlcal-row" data-sym="' + esc(ev.sym) + '" data-kind="' + esc(ev.kind) + '" data-determ="' + esc(ev.determ) + '">' +
        '<span class="rlcal-bdg ' + p.bcls + '">' + p.btxt + '</span>' +
        '<span class="rlcal-info"><b>' + esc(dnm || ev.sym) + '</b><small>' + esc(dsub) + '</small></span>' +
        '<span class="rlcal-amt"><b>' + esc(p.amt) + '</b><small>' + esc(p.label) + '</small></span>' +
        '</li>';
    }

    /* ----- 내 종목 리스트 행(v44-25) — 달력 상세와 같은 배지·금액·문구, 리스트 레이아웃으로만 출력 ----- */
    function mineRowHtml(ev, todayStr) {
      var p = detailParts(ev, todayStr, true);
      var ymd = validYmd(ev.ymd) || validYmd(ev.date);
      var yp = parseYmd(ymd) || parseYmd(todayStr);
      var du = diffDays(todayStr, ymd);
      var dday = du === 0 ? "오늘" : (du > 0 ? "D-" + du : "D+" + (-du));
      var mm = yp ? yp.mo : 0, dd = yp ? yp.d : 0;
      /* v44-56: 리스트 제목을 portfolio.html과 통일 — 미국·해외는 티커 단독(JEPQ·SPYI), 국내는 짧은 종목명 · 보조줄 중복 티커 제거 */
      var nm = listNameOf(ev.sym, ev.name);
      var amtCls = "rlcal-amtlab " + (p.sure ? "sure" : "est");
      var subCode = esc(listSubOf(p.sub, ev.code, nm));
      if (kind === "wk") {
        return '<li class="rlcal-mine-li" data-sym="' + esc(ev.sym) + '" data-kind="' + esc(ev.kind) + '" data-determ="' + esc(ev.determ) + '">' +
          '<span class="wd39"><b>' + mm + "/" + dd + '</b><em>' + dday + '</em></span>' +
          '<span class="wn39"><b>' + esc(nm) + '</b><small class="rlcal-wsub"><span class="rlcal-bdg ' + p.bcls + '">' + p.btxt + '</span><span class="rlcal-wsubtx">' + subCode + '</span></small></span>' +
          '<span class="wa39"><b>' + esc(p.amt) + '</b><small class="' + amtCls + '">' + esc(p.label) + '</small></span>' +
          '</li>';
      }
      return '<li class="rlcal-mine-li" data-sym="' + esc(ev.sym) + '" data-kind="' + esc(ev.kind) + '" data-determ="' + esc(ev.determ) + '">' +
        '<span class="c39-upd"><b>' + mm + "/" + dd + '</b><em>' + dday + '</em></span>' +
        '<span class="c39-upn"><b>' + esc(nm) + '</b><small class="c39-sub"><span class="rlcal-bdg ' + p.bcls + '">' + p.btxt + '</span><span class="c39-subtx">' + subCode + '</span></small></span>' +
        '<span class="c39-upa"><b>' + esc(p.amt) + '</b><small class="' + amtCls + '">' + esc(p.label) + '</small></span>' +
        '</li>';
    }

    function pickDefaultSelected(y, mo, todayStr, idx) {
      var prefix = y + "-" + pad2(mo) + "-";
      var tp = parseYmd(todayStr);
      var inCurMonth = tp && tp.y === y && tp.mo === mo;
      var firstAny = "", firstFromToday = "";
      for (var d = 1; d <= 31; d++) {
        var ymd = prefix + pad2(d);
        if (!parseYmd(ymd)) break;
        var ex = idx.exByYmd[ymd], pay = idx.payByYmd[ymd];
        var has = (ex && ex.length) || (pay && pay.length);
        if (!has) continue;
        if (!firstAny) firstAny = ymd;
        if (!inCurMonth || ymd >= todayStr) { firstFromToday = ymd; break; }
      }
      if (inCurMonth) return firstFromToday || todayStr;
      return firstFromToday || firstAny || "";
    }

    function daysWithEvents(y, mo, idx) {
      var prefix = y + "-" + pad2(mo) + "-";
      var out = {};
      var map = [idx.exByYmd, idx.payByYmd];
      for (var mi = 0; mi < 2; mi++) {
        for (var k in map[mi]) {
          if (!Object.prototype.hasOwnProperty.call(map[mi], k)) continue;
          if (k.indexOf(prefix) === 0) out[k] = true;
        }
      }
      return out;
    }

    function renderCalendarNow() {
      var todayStr = todayYmd();
      var tp = parseYmd(todayStr) || parseYmd(seoulTodayYmd());
      if (!state.monthInit) { state.monthY = tp.y; state.monthM = tp.mo; state.monthInit = true; }
      var y = state.monthY, mo = state.monthM;
      var isMine = state.scope === "mine";
      var idx = isMine ? getMineIndex(todayStr) : getAllIndex(todayStr);
      var prefix = y + "-" + pad2(mo) + "-";
      if (!state.selectedYmd || state.selectedYmd.indexOf(prefix) !== 0) {
        state.selectedYmd = pickDefaultSelected(y, mo, todayStr, idx);
        state.expanded = false;
      }
      var fx = getFx();
      var firstDow = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay();
      var dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
      var hasDays = daysWithEvents(y, mo, idx);
      var monthEx = 0, monthPay = 0;
      for (var dk in hasDays) {
        if (!Object.prototype.hasOwnProperty.call(hasDays, dk)) continue;
        monthEx += (idx.exByYmd[dk] || []).length;
        monthPay += (idx.payByYmd[dk] || []).length;
      }

      var legendRight = isMine
        ? ((filterActive() ? filterLabel() + " · " : "") + "내 보유 " + idx.symCount + "종")
        : (idx.estCount > 0 ? ("확정 " + idx.totalCount + "종 · 내 종목 추정 " + idx.estCount + "건") : ("확정 공시 기준 · " + idx.totalCount + "종"));

      var html = "";
      html += '<div class="rlcal-nav">' +
        '<button type="button" class="rlcal-navbtn" data-rlcal-nav="-1" aria-label="이전 달">‹</button>' +
        '<span class="rlcal-month" aria-live="polite">' + y + '년 ' + mo + '월</span>' +
        '<button type="button" class="rlcal-navbtn" data-rlcal-nav="1" aria-label="다음 달">›</button>' +
        '</div>';
      html += '<div class="rlcal-legend">' +
        '<span class="rlcal-legend-l">' +
          '<span class="rlcal-legend-i"><i class="rlcal-dot dot-ex-c"></i>배당락 확정</span>' +
          '<span class="rlcal-legend-i"><i class="rlcal-dot dot-ex-e"></i>배당락 추정</span>' +
          '<span class="rlcal-legend-i"><i class="rlcal-dot dot-pay"></i>지급</span>' +
        '</span>' +
        '<span class="rlcal-legend-r">' + esc(legendRight) + '</span>' +
        '</div>';
      html += '<div class="rlcal-grid" aria-label="' + y + '년 ' + mo + '월 배당 달력">';
      for (var w = 0; w < 7; w++) {
        html += '<span class="rlcal-dow' + (w === 0 ? " sun" : (w === 6 ? " sat" : "")) + '" aria-hidden="true">' + DOW[w] + '</span>';
      }
      for (var b = 0; b < firstDow; b++) html += '<span class="rlcal-cell is-empty" aria-hidden="true"></span>';
      for (var day = 1; day <= dim; day++) {
        var ymd = prefix + pad2(day);
        var exArr = idx.exByYmd[ymd] || [];
        var payArr = idx.payByYmd[ymd] || [];
        var exC = 0, exE = 0;
        for (var xi = 0; xi < exArr.length; xi++) { if (exArr[xi].determ === "estimated") exE++; else exC++; }
        var payC = payArr.length;
        var exTotal = exC + exE;
        var wd = (firstDow + day - 1) % 7;
        var cls = "rlcal-cell";
        if (wd === 0) cls += " is-sun";
        if (wd === 6) cls += " is-sat";
        if (ymd === todayStr) cls += " is-today";
        if (ymd === state.selectedYmd) cls += " is-sel";
        var dots = "";
        if (exC) dots += '<i class="rlcal-dot dot-ex-c"></i>';
        if (exE) dots += '<i class="rlcal-dot dot-ex-e"></i>';
        if (payC) dots += '<i class="rlcal-dot dot-pay"></i>';
        var cntTxt = "", cntCls = "rlcal-cnt";
        if (exTotal && payC) cntTxt = exTotal + "/" + payC;
        else if (exTotal) { cntTxt = "락 " + exTotal; cntCls += " ex"; }
        else if (payC) { cntTxt = "급 " + payC; cntCls += " pay"; }
        var aria = mo + "월 " + day + "일(" + DOW[wd] + ")" + (exTotal ? ", 배당락 " + exTotal + "건" : "") + (payC ? ", 지급 " + payC + "건" : "") + (!exTotal && !payC ? ", 일정 없음" : "");
        html += '<button type="button" class="' + cls + '" data-rlcal-day="' + ymd + '" aria-pressed="' + (ymd === state.selectedYmd ? "true" : "false") + '" aria-label="' + esc(aria) + '">' +
          '<span class="n">' + day + '</span>' +
          '<span class="rlcal-dots">' + dots + '</span>' +
          (cntTxt ? '<span class="' + cntCls + '">' + cntTxt + '</span>' : '') +
          '</button>';
      }
      html += '</div>';

      /* 선택 날짜 상세 */
      html += '<div class="rlcal-det">';
      if (!state.selectedYmd) {
        var emptyMsg2 = (isMine && idx.symCount === 0)
          ? "보유 종목이 없어요. 내 포트폴리오에 종목을 추가하면 내 배당 달력이 채워져요."
          : "이 달에는 배당 일정이 없어요.";
        html += '<p class="rlcal-empty">' + emptyMsg2 + '</p>';
      } else {
        var sp = parseYmd(state.selectedYmd);
        var swd = new Date(Date.UTC(sp.y, sp.mo - 1, sp.d)).getUTCDay();
        var sx = (idx.exByYmd[state.selectedYmd] || []).slice();
        var spay = (idx.payByYmd[state.selectedYmd] || []).slice();
        sortDayEvents(sx, isMine, fx);
        sortDayEvents(spay, isMine, fx);
        var total = sx.length + spay.length;
        html += '<div class="rlcal-det-h"><b>' + sp.mo + '월 ' + sp.d + '일 (' + DOW[swd] + ')</b>' +
          '<span>배당락 ' + sx.length + ' · 지급 ' + spay.length + '</span></div>';
        if (!total) {
          html += '<p class="rlcal-empty">이 날짜에는 배당 일정이 없어요.</p>';
        } else {
          var rows = sx.concat(spay);
          var shown = state.expanded ? rows : rows.slice(0, DETAIL_INITIAL);
          html += '<ul class="rlcal-rows">';
          for (var ri = 0; ri < shown.length; ri++) html += detailRowHtml(shown[ri], todayStr);
          html += '</ul>';
          if (total > DETAIL_INITIAL) {
            if (state.expanded) html += '<button type="button" class="rlcal-more" data-rlcal-more="less" aria-expanded="true">접기</button>';
            else html += '<button type="button" class="rlcal-more" data-rlcal-more="more" aria-expanded="false">+ 외 ' + (total - DETAIL_INITIAL) + '건 더 보기</button>';
          }
        }
      }
      html += '</div>';

      calEl.innerHTML = html;
      calEl.setAttribute("data-month", y + "-" + pad2(mo));
      calEl.setAttribute("data-scope", state.scope);
      calEl.setAttribute("data-selected", state.selectedYmd || "");
      calcStats = { monthEx: monthEx, monthPay: monthPay, total: totalOr0(idx), symCount: idx.symCount };
    }
    var calcStats = { monthEx: 0, monthPay: 0, symCount: 0 };
    function totalOr0(idx) { return state.scope === "all" ? idx.totalCount : idx.symCount; }

    /* ----- 갱신 ----- */
    function refresh() {
      if (!mounted) return;
      ensureControls();
      var todayStr = todayYmd();
      var tp = parseYmd(todayStr) || parseYmd(seoulTodayYmd());
      if (!state.monthInit) { state.monthY = tp.y; state.monthM = tp.mo; state.monthInit = true; }
      syncControls();
      var isCal = state.view === "calendar";
      if (listEl) listEl.hidden = isCal;
      if (calEl) calEl.hidden = !isCal;
      if (countEl) countEl.hidden = isCal;
      if (moreEl && (isCal || state.scope !== "all")) moreEl.hidden = true;
      if (isCal) renderCalendarNow();
      else if (state.scope === "all") renderAllList(todayStr);
      /* 내 종목 + 리스트는 각 페이지 기존 렌더러가 그린다 */
    }

    function getState() {
      var todayStr = todayYmd();
      var isMine = state.scope === "mine";
      var idx = isMine ? getMineIndex(todayStr) : getAllIndex(todayStr);
      var selEx = state.selectedYmd ? (idx.exByYmd[state.selectedYmd] || []) : [];
      var selPay = state.selectedYmd ? (idx.payByYmd[state.selectedYmd] || []) : [];
      var mEx = 0, mPay = 0;
      var prefix = state.monthY + "-" + pad2(state.monthM) + "-";
      for (var k in idx.exByYmd) if (Object.prototype.hasOwnProperty.call(idx.exByYmd, k) && k.indexOf(prefix) === 0) mEx += idx.exByYmd[k].length;
      for (var k2 in idx.payByYmd) if (Object.prototype.hasOwnProperty.call(idx.payByYmd, k2) && k2.indexOf(prefix) === 0) mPay += idx.payByYmd[k2].length;
      return {
        scope: state.scope, view: state.view,
        month: state.monthY + "-" + pad2(state.monthM),
        monthLabel: state.monthY + "년 " + state.monthM + "월",
        selected: state.selectedYmd, today: todayStr,
        expanded: state.expanded,
        calendarState: getCalendarState(),
        allCount: getAllIndex(todayStr).totalCount,
        upcomingSymCount: getAllIndex(todayStr).upcomingSymCount,
        confirmedUpcomingCount: getAllIndex(todayStr).confirmedUpcomingCount,
        estCount: getAllIndex(todayStr).estCount,
        listAllExpandedCount: state.listAllExpandedCount,
        symCount: idx.symCount,
        monthEx: mEx, monthPay: mPay,
        selectedEx: selEx.length, selectedPay: selPay.length,
        selExDeterms: selEx.map(function (e) { return e.determ; }),
        selPayDeterms: selPay.map(function (e) { return e.determ; })
      };
    }
    function getDayEvents(ymd) {
      if (!validYmd(ymd)) return null;
      var todayStr = todayYmd();
      var idx = state.scope === "mine" ? getMineIndex(todayStr) : getAllIndex(todayStr);
      function slim(e) {
        return { kind: e.kind, determ: e.determ, sym: e.sym, name: e.name, cur: e.cur, perShare: e.perShare, qty: e.qty || 0, exDate: e.exDate || "", payDate: e.payDate || "", recordDate: e.recordDate || "", freqLabel: e.freqLabel || "", payEst: !!e.payEst, pendingPay: !!e.pendingPay };
      }
      return { ex: (idx.exByYmd[ymd] || []).map(slim), pay: (idx.payByYmd[ymd] || []).map(slim) };
    }

    refresh();

    return {
      refresh: refresh,
      setScope: setScope,
      setView: setView,
      getScope: function () { return state.scope; },
      getView: function () { return state.view; },
      isMineList: isMineList,
      getState: getState,
      getDayEvents: getDayEvents,
      getMineNextList: getMineNextList,
      mineRowHtml: mineRowHtml,
      detailParts: detailParts,
      _resetMonth: function () { state.monthInit = false; state.selectedYmd = ""; state.expanded = false; refresh(); }
    };
  }

  var NS = root.RLCalView = root.RLCalView || {};
  NS.mount = mount;
  NS._util = {
    parseYmd: parseYmd, ymdOf: ymdOf, mmdd: mmdd, diffDays: diffDays, addDaysYmd: addDaysYmd,
    payInfoOf: payInfoOf, withinPayWindow: withinPayWindow,
    fmtKrw: fmtKrw, fmtUsdMoney: fmtUsdMoney, fmtPerShare: fmtPerShare, seoulTodayYmd: seoulTodayYmd
  };
})(typeof window !== "undefined" ? window : this);
