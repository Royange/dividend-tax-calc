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

  /* [샘플로 체험하기] 시작 — 세션 표시 */
  function startSession() { return sessionMark(); }

  /* [체험 끝내기] — 순수 샘플일 때만 포트폴리오를 비우고, 표시·세션을 모두 지운다 */
  function clearDemo() {
    var pf = readJSON(PORTFOLIO_KEY);
    if (isPureDemoPortfolio(pf)) removeKey(PORTFOLIO_KEY);
    removeKey(FLAG_KEY);
    sessionClear();
    return true;
  }

  /* 체험 중 종목을 직접 고쳐 내 포트폴리오로 확정된 경우 — 데이터는 남기고 체험 표시만 해제 */
  function promoteToUser() {
    removeKey(FLAG_KEY);
    sessionClear();
    return true;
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
    sessionAvailable: function () { return sessionGet() !== null; }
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
})(typeof window !== "undefined" ? window : this);
