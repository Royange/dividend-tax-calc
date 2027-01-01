/*
 * 배당연구소 v43 — 업비트식 하단 5탭 내비게이션 (nav-drawer.js)
 *   v44-50: 더보기 시트 `네이버 카페 (질문·요청)` · `💡 기능 요청 / 오류 제보` 링크를 `💬 문의하기` 카드 1개로 통합 — 앱 안 문의하기 바텀시트(분류·제목·내용·답변받을 이메일 + [보내기] → 기존 Google Form formResponse 백그라운드 전송 · 완료 화면 내장 · 실패 시에만 구글 폼 새 창 링크)
 *   v44-49: 홈 빈 상태(첫인상) 리뉴얼 — 다크모드 CTA 밝은 에메랄드 · `샘플로 체험하기` 아웃라인 버튼 · 바로가기 5개 카드 그리드 · 전 탭 하단 웹 푸터·중복 설명·기능 요청 버튼·홈 화면 추가 안내 제거(더보기로 통합)
 *   v44-48: 자산 탭 하단 다이어트 — 내 포트폴리오 맨 아래의 계산 기준·한계·계산 방법/FAQ 카드·기능 요청 버튼·홈 화면 추가 안내·중복 푸터 제거(더보기로 통합) · 더보기 시트에 `기능 요청 / 오류 제보` 1줄 추가
 *   v44-47: 종목 1개만 수정 시트 — 종목 행 탭 → 그 종목 카드 1장만(제목 `{종목명 또는 티커} 수정` · 안내·＋종목 추가·초기화·전체 연동 숨김 · 하단 [닫기(저장 완료)] + [전체 종목 관리 보기 →]) · 계좌 배분 H1 아래 1줄 부제목 · STEP 1 나머지 금액 억·만 표기
 *   v44-46: 도미노급 5탭 통일 — 상단 서브탭을 홈 바로가기 5개와 1:1(`세금 | 월별 배당 | 비중 | 계좌 배분 | 파이어`) · `비중`은 자산에서 분리한 전용 화면(#weight · 하단 계산 활성) · 파이어·목표 월배당 슬림 세그먼트 · 자산 탭은 2탭 유지
 *   v44-45: 종가 기준일 하드코딩 제거(자산 히어로 기준일 · 푸터 데이터 기준일 · 환율 날짜 자동 연동) · 홈 목표 OFF 중복 문구 숨김(목표 설정만 오른쪽 1줄) · 파이어·목표 월배당 연동 배너를 `적용 조건` 카드 하나로 통합
 *   v44-44: 계좌 배분 중복 조건 통합(상단 초록 연동 배너 삭제 · `적용 조건` 카드 하나에 [포트폴리오 연동] 배지 + 연동 상태 칩 1줄 + 조건 요약 + 수정하기)
 *   v44-43: 도미노급 미니멀 다이어트(자산 히어로 `기준 YYYY-MM-DD 종가 ⓘ` 1줄 + 안내 시트 · 행 [환차손익 미반영] 알약 배지 삭제 · 하단 접힘 4종 얇은 링크 아코디언 1단 · 홈 `공시 기준 안내 ⓘ` 팝업)
 *   v44-42-1: 더보기 시트 업데이트 내역은 최근 3개만 + `전체 업데이트 내역 보기 →` 링크 1줄(about.html)
 *   v44-42: 파이어 결과 카드 디테일 폴리싱(은퇴 시점 2행 위계 · D-데이 28px · 월 +10/+30만 2칸 카드 · 1px 테두리) · 계좌 배분 절세액 라벨 2줄 · 백테스트 각주 keep-all
 *   v44-41: 계좌 별칭 · 증권사 라벨 + 기존 별칭 자동완성 원탭 칩(내 별칭 맨 앞 · 기본 증권사 추천 · 같은 종목 별칭별 분리)
 *   v44-40: 해외주식 원화·달러 수익률 분리(평단 [달러|원화]) · 라이트 쿨 화이트+딥그린 테마 · 한글 고딕 폰트 스택 · 히어로 숫자 타이포
 *   v44-39: 딥 포레스트 그린+골드 테마 · 새 배당연구소 아이콘 로고 · 헤더 브랜드명 배당연구소
 *   v44-27: 배당락 추정 점·배지 파란색(#2563EB/#60A5FA) · 홈 목표 진행률 앞에 월 목표/연 목표 라벨
 *   v44-26: 더보기 시트에 화면 테마 3단 토글 [시스템 | 라이트 | 다크] (localStorage rl_theme_v1 · html[data-theme])
 *   v43: 세금 탭 기준 연봉 직접 입력·직장/지역 토글 · 잔고 캡처 OCR 베타 · 직접 저장한 플랜만 칩으로(빈 상태+예시 체험)
 *   v42: 계좌 배분·목표 월배당·파이어 앱형 개편(시나리오 칩 바 + 바텀시트 입력 · 첫 화면 결과 직행)
 *   v41: 용어 개편(배당 기록 · 월별 배당) · 더보기 시트 하단 버전 표시 · 금액 가리기(👁/🙈) · 맨 위로 버튼(탭 바 위)
 *   v43-7: 금액 가리기 버튼에 한글 라벨 — 보이는 상태 '👁 금액' / 가린 상태 '🙈(감은 눈) 보기' 알약 버튼
 *   v43-9: 금액 가리기는 환율 표기(헤더 'USD 1,450원' · 본문 '환율 1,450원' · '기본값 1,350원' · '실패 시 1,350원')를 가리지 않는다
 *   v39: 플로팅 라운드 하단 5탭 바(흰 카드·라운드 31px)·얇은 상단 헤더(홈 '로냥랩' + 우측 USD 환율·v39 메타)·
 *        Pretendard Variable 폰트·활성 홈 아이콘(채움) 적용
 * ------------------------------------------------------------
 * 전 페이지 공통 네비게이션을 한 스크립트에서 그립니다(파일명은 기존 호환용으로 유지).
 *  - 상단: sticky 브랜드 헤더(로냥이 로고 + '배당연구소', 누르면 홈 '/')
 *  - 그룹 페이지(자산/계산/종목)에만 sticky 상단 서브탭(밑줄 인디케이터 #123C2D)
 *      · 자산(v44-69 3탭): portfolio.html — 내 포트폴리오 · calendar.html — 월별 배당 · 배당 실수령 기록(portfolio.html?tab=ledger)
 *      · 분석(v44-69 · 홈 바로가기 5개와 1:1): 세금(./) · 비중(portfolio.html#weight) · 계좌 배분(allocate.html) · 파이어(fire.html) · 배당 목표(goal.html)
 *          - v44-69: 파이어·목표 월배당 슬림 세그먼트([파이어 | 목표 월배당])는 제거 — `배당 목표`가 분석 5번째 서브탭
 *          - portfolio.html#weight 는 분석 그룹으로 보고 하단 '분석' 탭 활성
 *      · 종목: ranking.html — ETF 랭킹 · 종목 비교 · 백테스트
 *  - 하단 고정 5탭 바(높이 62px + env(safe-area-inset-bottom), SVG 선 아이콘)
 *      · 홈('/') · 자산(portfolio.html) · 분석(./) · 발굴(ranking.html) · 더보기(more.html)
 *      · 활성 #123C2D + 굵은 아이콘/라벨, 비활성 #9d9084 (다크 모드는 웜톤 액센트로 분기)
 *      · PC(>=768px)에서는 max-width 560px 중앙 정렬 플로팅 도크로 보기 좋게 처리
 *  - 더보기 시트: 블러 배경(scrim) 위로 올라오는 바텀 시트
 *      · 공지·업데이트 최근 3줄(v38/v37/v36) + 전체 업데이트 보기 → about.html#changelog
 *      · 💬 문의하기 카드 → 앱 내 문의하기 바텀시트 (v44-50 · 기존 네이버 카페 링크는 더보기에서 제거)
 *      · 가이드·정보 2×2 타일(가이드 · 사례집 · 소개 · 개인정보)
 *      · '앱처럼 홈 화면에 추가' 버튼(pwa-banner.js 의 window.RLPwa.install 연동)
 *      · 닫기: X 버튼 · 배경(scrim) 탭 · ESC · 현재 탭 재탭
 *  - 기존 HTML 의 <nav class="top-tabs">(10탭, SEO 링크 유지)는 숨김 처리만 하고 그대로 둠
 *  - 구 ☰ 메뉴 드로어 / 구 상단 알약 탭 / 구 하단 PWA 안내 바(#rlPwaBar)는 제거됨
 *  - 본문이 탭 바에 가리지 않도록 body padding-bottom 확보
 *  - prefers-reduced-motion 존중, safe-area inset 반영
 *  - 스크립트 경로 기준 베이스(detectBasePath)로 루트 미러(/)에서도 링크가 깨지지 않음
 */
(function () {
  "use strict";
  if (window.__rlNavDrawerLoaded) return;
  window.__rlNavDrawerLoaded = true;

  var STYLE_ID = "rl-v37-nav-style";
  var TOP_ID = "rlTop";
  var SUB_ID = "rlSubtabs";
  var BAR_ID = "rlTabbar";
  var MORE_BTN_ID = "rlMoreBtn";
  var SHEET_ID = "rlMoreSheet";
  var SCRIM_ID = "rlMoreScrim";
  var CLOSE_ID = "rlMoreClose";
  var PWA_BTN_ID = "rlPwaAddBtn";
  var INQ_OPEN_ID = "rlInqOpen";
  var INQ_SHEET_ID = "rlInqSheet";
  var INQ_SCRIM_ID = "rlInqScrim";

  /* ---------- 베이스 경로 ---------- */
  function detectBasePath() {
    var ss = document.getElementsByTagName("script");
    for (var i = ss.length - 1; i >= 0; i--) {
      var src = ss[i].src || "";
      if (!/nav-drawer\.js(\?|#|$)/.test(src)) continue;
      try {
        var u = new URL(src, window.location.href);
        if (u.protocol === "http:" || u.protocol === "https:") {
          return u.pathname.replace(/nav-drawer\.js$/, "");
        }
        return u.href.replace(/nav-drawer\.js(\?.*)?$/, "");
      } catch (e) {}
    }
    return "./";
  }
  var BASE = detectBasePath();
  function resolve(href) {
    return (typeof href === "string" && href.indexOf("./") === 0) ? (BASE + href.slice(2)) : href;
  }
  var LOGO_SRC = BASE + "icons/icon-192.png?v=44-39";
  var CAFE_URL = "https://cafe.naver.com/ronyanglab";
  var FEEDBACK_URL = "https://docs.google.com/forms/d/e/1FAIpQLSf1-N0x0dyzL6Vzt2_sPgzRkd9GlWWdb9Iwuk567HW8jbj_6Q/viewform";
  /* v44-50: 앱 내 문의하기 바텀시트 → 기존 Google Form 으로 백그라운드 전송 (로그인·백엔드 0)
   *   · formResponse URL 과 entry.* ID·선택값 문자열은 viewform HTML의 FB_PUBLIC_LOAD_DATA_에서 추출해 검증함
   *   · 문의 유형(entry.1100313133 · 필수 라디오): 기능 요청 | 계산·오류 제보 | 문구·UI 개선 | 기타 의견
   *   · 상세 내용(entry.1096486355 · 필수): 제목이 있으면 `[제목] …` 한 줄을 앞에 붙여 함께 보낸다
   *   · 답변 받을 연락처 (선택)(entry.878424370) */
  var FORM_RESPONSE_URL = "https://docs.google.com/forms/d/e/1FAIpQLSf1-N0x0dyzL6Vzt2_sPgzRkd9GlWWdb9Iwuk567HW8jbj_6Q/formResponse";
  var INQ_ENTRY = { type: "entry.1100313133", detail: "entry.1096486355", contact: "entry.878424370" };
  var INQ_TYPES = ["기능 요청", "계산·오류 제보", "문구·UI 개선", "기타 의견"];

  /* ---------- v44-53: 공용 뒤로가기 스택 (window.RLBackStack) ----------
   *  바텀시트 · 모달 · 드로어를 열면 history.pushState 로 히스토리 한 칸을 쌓고,
   *  휴대폰/브라우저 뒤로가기(popstate)를 누르면 페이지를 벗어나지 않고 맨 위에 열린 것만 닫는다.
   *    · push(id, onBack)  : 레이어를 쌓는다 (같은 id 가 이미 열려 있으면 중복으로 쌓지 않음)
   *    · close(id, after)  : UI 에서 닫을 때 호출 — 쌓아 둔 히스토리 한 칸을 history.back() 으로 되돌린다
   *                          (맨 위가 아니거나 다른 back 이 처리 중이면 순서가 될 때까지 대기, after 는 돌아온 뒤 실행)
   *    · onBack            : 사용자가 뒤로가기로 닫을 때 호출 (히스토리는 이미 한 칸 뒤로 간 상태)
   *    · reset()           : bfcache 복원 등에서 상태만 초기화
   *  전 페이지 공통이라 nav-drawer.js 맨 위에서 정의하고, 각 화면의 시트 open/close 가 이걸 부른다. */
  var RLBackStack = (function () {
    var layers = [];
    var pendingClose = [];
    var suppressStack = [];
    var seq = 0;

    function idxOf(id) {
      for (var i = 0; i < layers.length; i++) if (layers[i].id === id) return i;
      return -1;
    }
    function curUrl() { return location.pathname + location.search + location.hash; }
    function hasPending(id) {
      for (var i = 0; i < pendingClose.length; i++) if (pendingClose[i].id === id) return true;
      return false;
    }

    function push(id, onBack) {
      var i = idxOf(id);
      if (i >= 0) {
        if (typeof onBack === "function") layers[i].onBack = onBack;
        return false;
      }
      seq++;
      try { history.pushState({ rlBack: id, rlBackSeq: seq }, ""); } catch (e) { return false; }
      layers.push({ id: id, onBack: (typeof onBack === "function") ? onBack : null });
      return true;
    }

    function close(id, after) {
      var i = idxOf(id);
      if (i < 0) return false;
      if (i !== layers.length - 1 || suppressStack.length) {
        if (!hasPending(id)) pendingClose.push({ id: id, after: (typeof after === "function") ? after : null });
        return true;
      }
      layers.splice(i, 1);
      suppressStack.push({ url: curUrl(), after: (typeof after === "function") ? after : null });
      try { history.back(); } catch (e) { suppressStack.pop(); }
      return true;
    }

    function flush() {
      if (!pendingClose.length || suppressStack.length) return;
      var head = pendingClose[0];
      var i = idxOf(head.id);
      if (i < 0) { pendingClose.shift(); flush(); return; }
      if (i !== layers.length - 1) return;
      pendingClose.shift();
      close(head.id, head.after);
    }

    function onPop(ev) {
      if (suppressStack.length) {
        var sup = suppressStack.shift();
        try { ev.stopImmediatePropagation(); } catch (e) {}
        try { if (sup && sup.url && sup.url !== curUrl()) history.replaceState(null, "", sup.url); } catch (e2) {}
        if (sup && typeof sup.after === "function") { try { sup.after(); } catch (e3) {} }
        flush();
        return;
      }
      if (!layers.length) return;
      var top = layers.pop();
      try { ev.stopImmediatePropagation(); } catch (e4) {}
      if (top && typeof top.onBack === "function") { try { top.onBack(); } catch (e5) {} }
      flush();
    }

    function reset() { layers = []; pendingClose = []; suppressStack = []; }

    /* 새로고침으로 남은 이전 pushState 흔적 정리 */
    try {
      if (history.state && typeof history.state === "object" && history.state.rlBack) {
        history.replaceState(null, "", curUrl());
      }
    } catch (e0) {}

    window.addEventListener("popstate", onPop, true);
    window.addEventListener("pageshow", function (ev) { if (ev && ev.persisted) reset(); });

    var api = {
      push: push,
      close: close,
      has: function (id) { return idxOf(id) >= 0; },
      top: function () { return layers.length ? layers[layers.length - 1].id : null; },
      count: function () { return layers.length; },
      reset: reset,
      debug: function () {
        return {
          layers: layers.map(function (l) { return l.id; }),
          pending: pendingClose.map(function (p) { return p.id; }),
          suppress: suppressStack.length
        };
      }
    };
    window.RLBackStack = api;
    return api;
  })();

  /* ---------- 현재 페이지 ---------- */
  function currentFile() {
    var p = (window.location.pathname || "/").toLowerCase();
    var seg = p.substring(p.lastIndexOf("/") + 1);
    // 루트 미러(/)의 index.html 은 홈 대시보드 사본
    if (p === "/index.html") return "home.html";
    if (!seg || seg.indexOf(".") === -1) {
      return p === "/" ? "home.html" : "index.html";
    }
    return seg;
  }
  var CUR = currentFile();

  /* ---------- 메뉴 정의 ---------- */
  var TABS = [
    { id: "home", label: "홈", href: "/", icon: "i-home",
      files: ["home.html"] },
    /* v44-69: 자산(3탭) = 내 포트폴리오 · 월별 배당 · 배당 실수령 기록 (calendar.html 이 분석 → 자산으로 이동) */
    { id: "asset", label: "자산", href: "./portfolio.html", icon: "i-asset",
      files: ["portfolio.html", "calendar.html"] },
    /* v44-69: 분석(5탭) = 세금 · 비중 · 계좌 배분 · 파이어 · 배당 목표 (홈 바로가기 5개와 1:1 · portfolio.html#weight 는 currentGroup() 이 분석으로) */
    { id: "calc", label: "분석", href: "./", icon: "i-analysis",
      files: ["index.html", "allocate.html", "fire.html", "goal.html"] },
    { id: "stocks", label: "발굴", href: "./ranking.html", icon: "i-stocks",
      files: ["ranking.html", "compare.html", "backtest.html"] },
    /* v44-60: `더보기` 탭 = 드로어 시트 대신 풀 화면 more.html (토스 `전체` 탭 스타일 · 하단 탭 활성 유지) */
    { id: "more", label: "더보기", href: "./more.html", icon: "i-more",
      files: ["more.html", "guide.html", "cases.html", "about.html", "privacy.html"] }
  ];

  var SUBTABS = {
    /* v44-69: 자산 3탭 — 내 포트폴리오 | 월별 배당 | 배당 실수령 기록 */
    asset: [
      { key: "holdings", label: "내 포트폴리오", href: "./portfolio.html", files: ["portfolio.html"] },
      { key: "calendar", label: "월별 배당", href: "./calendar.html", files: ["calendar.html"] },
      { key: "ledger", label: "배당 실수령 기록", href: "./portfolio.html?tab=ledger", files: ["portfolio.html"] }
    ],
    /* v44-69: 분석 5탭 (홈 바로가기 5개와 1:1) — 세금 | 비중 | 계좌 배분 | 파이어 | 배당 목표 */
    calc: [
      { key: "index", label: "세금", href: "./", files: ["index.html"] },
      { key: "weight", label: "비중", href: "./portfolio.html#weight", files: [] },
      { key: "allocate", label: "계좌 배분", href: "./allocate.html", files: ["allocate.html"] },
      { key: "fire", label: "파이어", href: "./fire.html", files: ["fire.html"] },
      { key: "goal", label: "배당 목표", href: "./goal.html", files: ["goal.html"] }
    ],
    stocks: [
      { key: "ranking", label: "ETF 랭킹", href: "./ranking.html", files: ["ranking.html"] },
      { key: "compare", label: "종목 비교", href: "./compare.html", files: ["compare.html"] },
      { key: "backtest", label: "백테스트", href: "./backtest.html", files: ["backtest.html"] }
    ]
  };

  var APP_VERSION = "v44-100";
  var UPDATES = [
    { ver: "v44-100", text: "'더 절약하려면?' 아코디언을 계좌 배분 '배분 순서 보기' 버튼과 100% 동일 스타일로 — 흰 카드(var(--card)) + 1px var(--line) 테두리 · radius 14px · padding 11px 10px 11px 12px · 앞 30×30 아이콘 박스(var(--soft) · 딥그린 분산 아이콘 17px) · 가운데 '더 절약하려면?' 14.5px/700 · 오른쪽 '부부 분산 연 N만 원' 13.5px/700(#047857 · 다크 #6EE7B7) · 우측 끝 › 화살표(var(--accent-ink) · stroke 2 · 펼치면 90° 회전) · sw ronyanglab-shell-v44-100", date: "2027-01-02" },
    { ver: "v44-99", text: "부부 50:50 분산 박스 → 토스식 기본 접힘 1줄 아코디언 — '더 절약하려면?' 왼쪽 · '부부 분산 연 N만 원 ›' 오른쪽(에메랄드 #047857 · 다크 #6EE7B7), 탭하면 기존 상세(부부 50:50 분산 vs 한 사람 몰빵 · 연 N만 원 절약! · 혼자 내면 X만 → 둘이 나누면 Y만 원 · 증여세 등은 별도 확인 · ⓘ) 펼침 · 절약액 0원 이하면 행 숨김 · sw ronyanglab-shell-v44-99", date: "2027-01-02" },
    { ver: "v44-98", text: "월별 배당 확정 에메랄드 배지 + 1~12월 전체 보기 카드 날짜순 정렬 — 선택 달 상세의 확정 라벨을 선명한 에메랄드 알약 배지(라이트 #DCFCE7/#047857 · 다크 rgba(16,185,129,.18)/#6EE7B7)로, 예상은 배경·테두리 없는 담백한 회색 텍스트로 구분 · 1~12월 전체 보기 미니 카드 안 종목 목록(mc-items)도 선택 달 상세와 같은 날짜 오름차순으로 정렬(2월 JEPQ 2/2 → SPYI 2/18 · 1월 JEPQ 12/31 → SPYI 1/21) · sw ronyanglab-shell-v44-98", date: "2027-01-01" },
    { ver: "v44-97", text: "월별 배당 월 옆 중복 [예정] 배지 제거 + 선택 달 상세 날짜순 정렬 — 월 이름 옆 [예정] 배지(.mc-plan-pill)를 선택 달 상세 머리와 1~12월 전체 보기 카드에서 제거(종목마다 확정/예상이 이미 표시 · 배당 실수령 기록 달의 ✓ 확정 배지는 유지) · 선택 달 상세 항목을 금액 큰 순에서 날짜 오름차순(빠른 날짜 먼저 · 1월은 전년 12월 배당락이 1월 초보다 위 · 날짜 없음 맨 뒤 · 같은 날이면 금액 큰 순)으로 정렬(2027년 1월 JEPQ 배당락 12/31 → SPYI 1/21 · 2월 JEPQ 2/2 → SPYI 2/18 · 2026년 1월 JEPQ 지급 1/5 → SPYI 1/23) · sw ronyanglab-shell-v44-97", date: "2027-01-01" },
    { ver: "v44-96", text: "월별 배당 종목(이벤트) 단위 확정·예상 수정 — 달 단위가 아니라 그 이벤트의 배당락일(또는 확정 공시) 기준으로 판정해 선택 달 상세의 종목 상태를 확정(딥그린 #123C2D · 다크 #5EBD97) / 예상(회색)으로 표시 · 2027년 1월 JEPQ(배당락 12/31)=확정 · SPYI(배당락 1/21)=예상처럼 같은 달에서도 섞여 표시 · 2027년 2~12월 · 2028년 미래 배당락은 예상 · 2026년 확정 공시는 확정 · 배당 실수령 기록 달은 기존 확정 기록 그대로 · sw ronyanglab-shell-v44-96", date: "2027-01-01" },
    { ver: "v44-95", text: "월별 배당 2026년 확정 + 세금 귀속연도 연동 + 보기 전환 localStorage 유지 — 월별 배당 연도 선택에 2026년(확정 공시 · 지급일 기준 1~12월 · 보기 전용) 추가(2026 · 2027 · 2028), 2028년(예상)은 최근 1년 패턴에 배당성장률 반영, 2026년 합계와 세금 탭 2026년 귀속 금액이 1원 일치(공용 rl-divyear.js), 세금 탭 2026년 귀속=2026년 확정 배당 · 2027년 귀속=2027년 예상 배당(기준 문구 표시 · 직접 입력 모드는 그대로), 세금 요약 [월|연]·조회 연도·선택 달·탭·정렬·보기 전환을 localStorage에 저장해 새로고침·앱 재실행에도 유지, 종목 비교 누적 성과 그래프 세로축 라벨(5,000만) 잘림 수정 · sw ronyanglab-shell-v44-95", date: "2027-01-01" },
    { ver: "v44-94", text: "내 조건 수정 아래 핵심 입력값 1줄 — 계좌 배분: 연봉 · 월 적립 · 투자금 / 파이어: 나이 · 월 적립 · 생활비 / 배당 목표: 목표 월배당 · 월 적립 · 투자금 (작은 회색 글씨 1줄, 현재 조건 값 그대로 즉시 갱신) · 계좌 배분: 옮기는 순서 보기 버튼 문구를 배분 순서 보기로 변경 · 세금 요약 카드 [월 | 연] 토글 추가(기본 월, 연 선택 시 연 실수령 크게·월평균 보조·연 기준 목록) · 슬림 바 연봉 입력칸 이중 포커스 테두리 제거(바깥 필 1겹 딥그린) · sw ronyanglab-shell-v44-94", date: "2027-01-01" },
    { ver: "v44-93", text: "2차 피드백 8건 + 화면 정리 4건 — 백테스트: 비중 자동이 저장 비중이 없으면 실보유 평가액(주식수×종가) 기준으로(예 JEPQ 95.9 : SCHD 4.1, 50:50 버그 수정) · 실수령 기록: 예시 데이터 체험 중에는 \"최근 12개월\"·\"최근 달\"로 표기 · 내 포트폴리오: 연 세후 배당 12,371,409원(세금·월별 배당과 1원 일치), 원화 손익 옆에 환율 포함/제외 표시 · 배당 목표: 흰 배경에 필요 시드만 크게, 설명은 계산 과정 안으로, 노란 박스 자세히 → 텍스트 링크(진한 갈색+밑줄), 원천징수 문구 중복 제거 · 파이어: 배당률 단순 계산 소진 안내를 한 문장으로 통일 · 파이어·계좌 배분·배당 목표: 상단을 \"내 조건 수정\" 한 줄로 (플랜·예시·직접 입력·내 계좌는 조건 시트 안) · 월별 배당: 그래프·1월 상세 이중 테두리 제거 · ETF 랭킹: 제목 아래 설명문 제거 · sw ronyanglab-shell-v44-93", date: "2027-01-01" },
    { ver: "v44-92", text: "발굴 3탭 + 더보기 초심플 마감 + 환율·배당수익률 단일 기준 + SCHD 계단 현상 수정 — ETF 랭킹: \"12/31 종가 기준\" 한 줄(+환율), 1억 월 92.2만 (세후), 배당수익률 15%↑ 원금 손실 주의 배지, 맨 위로(↑) 버튼 탭바 위로(88px) · 종목 비교: 상장일 경고 1줄+자세히(대체 종목 접기), 2종목 표 가로 스크롤 0, 계산기 텍스트 링크, TTM 배당수익률을 랭킹과 같은 종가 스냅샷으로 통일 · 백테스트: 경고 1줄+자세히, CAGR·MDD·배당 총액 카드 3개 → 목록 3줄, 최종 자산 크게, 재투자 비교 내역 자세히 접기 · 더보기: 부제 제거, 바깥 테두리 정리 · 계좌 배분: 옮기는 순서 보기 버튼 절제 강조(굵은 제목+순서 아이콘+›) · 환율: 포트폴리오에 저장된 옛 환율로 고정되던 버그 수정(ECB 자동 최신 환율), 전 화면 1,328.4원 1자리 통일 · HDV·VYM·FDVV·OBDC·TSLX 등 지급 주기 분기배당 정정 · sw ronyanglab-shell-v44-92", date: "2027-01-01" },
    { ver: "v44-91", text: "분석 5탭(세금·비중·계좌 배분·파이어·배당 목표) 초심플 마감 + 버그 3건 + 통화 버튼 $ / 원 통일 — 세금: 제목·기준줄 제거, 월평균 실수령 배당 항목별 세로 목록(세전 배당·원천징수, 추가 종소세·건보료는 있을 때만), 연 기준 카드·비율 막대는 자세히 보기로 이동, 홈 '남음' 1줄 고정 · 월별 배당: 제목·설명 제거, 월급명세서 버튼 간격, 배당락 12/31, 항목 상태 확정 통일, 연간 합계 세금 탭과 1원 일치(12,371,409원) · 실수령 기록: 예시 데이터 지난 12개월 자동 생성(2026-01~12), 요약·그래프 테두리 제거, 수정/삭제 버튼 제거 → 항목 탭하면 수정 시트(삭제는 시트 안) · 비중: 선택 회색 박스 제거 → 도넛 가운데 종목명/비중/금액 3줄, 구분선·계산식·바깥 테두리 제거 · 계좌 배분: 제목 제거, '10년 동안 N만 원 아껴요' 크게 + '연평균 N만 원', 계좌 4칸 → 한 줄 목록(0원 흐리게), '옮기는 순서 보기' 버튼 1개, IRP 팁에 '추천 배분과 별도로 여윳돈이 있다면' 2줄 · 파이어: 은퇴+D-데이 카드 1개로 통합, 기대수익률 반복 제거(그래프 선택 버튼만), 홈에 표시 작게 한 줄 · 배당 목표: 중복 확인 버튼 1개, 2,000만 원 경고 2줄 + 자세히, 부족액·도달 기간 한 줄 목록, 목표 세전 연배당은 계산 과정으로, 장기 목표 ↔ 올해 목표(연 배당) 이름 구분, 부족액 월평균(12개월), 원천징수 해외 15.0%·국내 15.4% 적용 · 통화 버튼 $ / 원 통일 · 상단 3줄 → 2줄 압축 · sw ronyanglab-shell-v44-91", date: "2027-01-01" },
    { ver: "v44-90", text: "홈·자산 초심플 개편 + 세전/세후 드롭다운 통일 — 홈: 배지·보조줄을 한 줄 문구로(금액 확정 · 지급일 예상 / 배당락 추정 · 예상 금액, 금액 옆엔 세후·세전만) · [내 종목|전체]·[리스트|달력]을 ‘배당 일정’ 제목 줄 오른쪽 1줄 칩으로 압축 · 목표 설정을 히어로 금액 바로 아래 왼쪽으로 · 자산: 평단 미입력 종목에 작은 회색 ‘평단 미입력’ · 포트폴리오+계좌 필터를 드롭다운 1개(전체 포트폴리오 ▾)로 통합 · 2종목 이하면 비중 막대·‘상위 2종목 100%’ 숨김 + 비중 96%/4% 정수(합 100%) · 하단 큰 버튼은 자산 추가만 + [관리 ▾] 시트(종목 관리 · 환율·백업·복원) · 세전/세후 토글을 전 화면 드롭다운(세후 ▾)으로 통일(홈·자산·비중 카드·월별 배당 + 설정) · 고배당 3칸 요약 금액 여백 보정 · sw ronyanglab-shell-v44-90", date: "2027-01-01" },
    { ver: "v44-89", text: "세금 요약 초심플(토스식) 개편 — 한 달에 받는 배당 큰 숫자 하나 + 한 줄 요약(세전 − 세금 − 추가 세금 − 건보료) + 실제 원천징수 기준(미국 15.0% / 국내 15.4% / 혼합) · 추가 세금·건보료 0원이면 3칸·막대·범례 숨기고 ‘추가 세금·건보료는 없어요’ 한 문장 · 문턱 게이지는 말하듯 ‘2,000만 원까지 544만 원 남았어요’ + 얇은 바 · 부부 50:50 분산 카드는 절약액 > 0일 때만 · 슬림 입력칸에 ‘연봉’ 라벨 · 결과 카드 [공유하기] 1개 + 바텀시트(결과 이미지 · 배당 월급명세서) + [자세히 보기] → 상세 · 구간표 · 회색 캔버스(#F5F6F8)+흰 카드 1장(테두리 0, 다크 대응) · sw ronyanglab-shell-v44-89", date: "2027-01-01" },
    { ver: "v44-88", text: "홈 ‘배당 일정’ 개편(구 다가오는 배당) — 배당락이 지나도 입금 전까지 ‘지급 예정’으로 유지(rl-calview.js: payDate 없으면 배당락+7일 추정 · 지급일+2일까지 · 딥그린 배지 · 실제 이벤트 단가로 홈 히어로 1월 1,239,489원과 1원 일치 · 세전 토글 즉시 전환) · 리스트는 이번 달(Asia/Seoul) 일정만, 달력 뷰는 월별 자유 · 내 종목·전체 모두 · sw ronyanglab-shell-v44-88", date: "2027-01-01" },
    { ver: "v44-87", text: "다가오는 배당 추정일 중복 수정 + 포트폴리오 세전 1원 일치 — rl-ledger estimateNext() 월배당 다음 배당락은 마지막 배당락보다 최소 반 주기(약 1/4 주기·7일 이상) 떨어져야 함: 전년 12/30·31 배당락(JEPQ·JEPI·JPST 등 1월 몫) 나흘 뒤 1/4을 또 다음 배당락으로 내던 버그 → JEPQ·JEPI 2027-02-01 · GPIQ 01-04 · SPYI·QQQI 01-19 · SCHD 03-10 · portfolio 연 예상 배당(세전)을 달력·홈과 같은 지급월별 반올림 합으로(1~3원 차이 제거) · sw ronyanglab-shell-v44-87", date: "2027-01-01" },
    { ver: "v44-86", text: "애드센스 대응 — 심층 배당·세금 가이드 10편 + articles 목차 허브 신설 · guide.html 카드 링크 · sitemap 11 URL · sw ronyanglab-shell-v44-86", date: "2027-01-01" },
    { ver: "v44-85", text: "가산율 11%/10% 문구 동적화 — 세금 계산기 혼합 입력 국내 일반배당 라벨과 공유 이미지 배당 유형 문구가 선택한 귀속연도(grossUpPct())를 따름(2027년 가산 11% · 2026년 가산 10%) · sw ronyanglab-shell-v44-85", date: "2027-01-01" },
    { ver: "v44-84", text: "월배당 배당락 추정일 개선 — rl-ledger estimateNext()가 월배당(간격 25~35일·최근 1년 10~13건)은 최근 이벤트 UTC 일자 중앙값으로 다음 달 날짜를 만들고 토·일·미국 휴장일은 다음 영업일로 보정(JEPQ·JEPI·GPIQ 2027-01-04 · SPYI·QQQI 01-19 · SCHD 03-10 유지) · portfolio 상단 버튼 문구 포트폴리오 공유 · sw ronyanglab-shell-v44-84", date: "2027-01-01" },
    { ver: "v44-83", text: "2027년 1월 배당 0원 긴급 수정 — 해가 바뀌며 월배당의 1월 몫(전년 12월 말 배당락 JEPQ·JEPI 2025-12-31)이 365일 창 밖으로 밀려 11개월치만 남던 경계 버그 · 창 안 이벤트가 10~11개면 창 밖 75일 안 이전 이벤트를 최근 순으로 채워 12개로 맞춘 뒤 순환 보정(12월 겹침→1월) · 2027년 1월 정상 표시 · 홈·월별 배당·포트폴리오 월별 1원 일치 · 홈 히어로 2버튼(배당 명세서|포트폴리오 공유) 제거 → 헤더 우측 공유 아이콘(포트폴리오 공유)으로 · sw ronyanglab-shell-v44-83", date: "2027-01-01" },
    { ver: "v44-82", text: "홈 히어로 2버튼 50:50 대칭 — [배당 명세서 | 포트폴리오 공유] 같은 폭·높이·민트 톤(1fr 1fr · 42px · 한 줄 · 다크 대응) · 포트폴리오 공유 카드 기본 테마 클린 화이트(딥그린·골드 칩 전환 유지) · sw ronyanglab-shell-v44-82", date: "2027-01-01" },
    { ver: "v44-81", text: "배당연구소 시그니처 포트폴리오 공유 카드(1080×1350) — portfolio 상단 공유 · home 배당 월급명세서 옆 포트폴리오 공유 · 딥그린·골드 / 클린 화이트 2테마 · 금융소득 2,000만 원 한도 게이지(딥그린|빨강 · 세로 기준선 · 안전 구간/초과) · 종목 도넛(상위 8+기타) · 1~12월 배당 막대 · 금액 숨기기(비중%·배당률만) · PNG 저장·공유 · calendar 상단 다이어트(녹색 배지 2개·자동연동 바 제거 → 라벨 오른쪽 작은 회색 환율만 · 종목·환율 설정 아코디언 유지) · portfolio 자산 추가 아래 작은 회색 환율 · sw ronyanglab-shell-v44-81", date: "2026-12-31" },
    { ver: "v44-80", text: "홈 빠른 메뉴 5개 = 세금 · 비중 · 월별 배당 · 계좌 배분 · 파이어(월별 배당은 달력 라인 아이콘 · 배당 목표는 더보기로) · 백테스트 탭 위 조건 줄 통일 — 과거 성과|미래 복리 탭을 오가면 같은 자리에서 #condBar ↔ #simCondBar 토글(탭 바 y 고정 · 보이는 수정 › 1개 · 미래 복리 수정 › → #simSheet) · 배당 월급명세서 보기 → 탭 이동 없이 그 자리에서 오버레이(iframe ?embed=1)로 열고 닫으면 보던 화면 유지(X·배경·뒤로가기·닫기) · sw ronyanglab-shell-v44-80", date: "2026-12-31" },
    { ver: "v44-79", text: "새로고침해도 보던 탭·보기 유지 — sessionStorage rl_tab_* (URL ?tab=·?month=·#해시 우선) · 백테스트 과거 성과|미래 복리 · 세금 요약|상세·구간표(+건보료 절벽 탭) · 계좌 배분 배분안|절세 상세 · 파이어 그래프|은퇴 분석 · 내 포트폴리오 배당|이자·기타·정렬 · 월별 배당 선택 달 · ETF 랭킹 정렬·필터(검색어 제외) · 백테스트 미래 복리 탭에서 과거 조건 줄(수정 ›) 숨겨 수정 버튼 1개 · 미래 복리 시트에 [재투자 ON|현금 수령 OFF] 세그먼트(히어로 메인 강조 전환) + [종목 · 비중 바꾸기 →] 링크 · sw ronyanglab-shell-v44-79", date: "2026-12-31" },
    { ver: "v44-78", text: "피날레 — 더보기 도구·분석 2열(4×2) 컴팩트 그리드 · 종목 비교 다이어트(배지·예시 칩 3줄 제거, 포트폴리오 버튼 1줄, 기간·투자금·환율 회색 1줄+수정 › 바텀시트) · 백테스트 다이어트(배지 제거, 조건+포트폴리오 통합 1~2줄+수정 ›, 과거 성과 상장일 경고를 최종 자산 아래 슬림+대체 종목 칩으로, 미래 복리 5칸 입력 → 회색 1줄+수정 › 시트) · 내 포트폴리오 #snapSheet 시작~끝 월 선택(11~11월 저장) · 배당 실수령 기록 포트폴리오 종목 원탭 칩 · 월별 배당 선택 달 상세 삭제(확정 기록/예상 이 달 제외·되돌리기)+이 달 배당 추가 시트(중복 합산 0) · 계좌 배분 플랜 0개일 때 첫 플랜·예시 슬림 1줄 · sw ronyanglab-shell-v44-78", date: "2026-12-31" },
    { ver: "v44-77", text: "세그먼트·입력칸·비활성 칩 #F5F6F8 음영 통일 — 2탭 세그먼트 트랙(세금 요약|상세·구간표 · 배분안|절세 상세 · 그래프|은퇴 분석 · 리스트|달력 등) 테두리 0+3px · 배당 실수령 기록 [+ 기록 추가] 안에 [배당 | 이자·기타] 2탭 통합(기타 금융소득 바로 입력·2,000만 한도 합산) · 하단은 한도 현황 보기 · 직접 계산하기→직접 입력 통일 · 계좌 배분·파이어·배당 목표 3형제 상단 통일(배지 제거·플랜 컨트롤 위치·자동 연동 중복 제거) · 홈 한도 게이지 10px·초과 시 딥그린|빨강 2색+기준선 마커·비율 라벨 · sw ronyanglab-shell-v44-77", date: "2026-12-31" },
    { ver: "v44-76", text: "적용 조건 도미노 통일 — 계좌 배분·배당 목표·파이어의 두꺼운 적용 조건 박스 제거 → 테두리 0 회색 1줄 + 수정 › · 배당 목표 상단 알약 배지 2개 제거·건보료 안내 1줄 다이어트 · 절세계좌 체크 토글은 플랜 시트 안으로 · 홈·더보기 아이콘 1:1 통일(세금 계산기 · 비중 파이차트 · 계좌 배분 레이어 · 파이어 불꽃 · 배당 목표 과녁) · 하단 탭 분석=리포트 · 발굴=돋보기 · sw ronyanglab-shell-v44-76", date: "2026-12-31" },
    { ver: "v44-75", text: "100% 순백·도미노 감성 마감 — 라이트 전 화면 배경 #FFFFFF(연회색 #F6F7F9 제거·구분은 1px 헤어라인 #ECEEF1/#F0F2F5·여백, 조작 요소만 #F5F6F8 --field, 다크 무변경) · 더보기/홈 빠른 메뉴 아이콘 배경 박스 제거(선형 SVG만) · ETF 랭킹 개별 카드 제거 → 단일 리스트+얇은 가로 구분선(#F0F2F5)·미니멀 원형 이니셜 배지 · sw ronyanglab-shell-v44-75", date: "2026-12-31" },
    { ver: "v44-74", text: "토스·도미노 순백 리디자인 — 라이트 배경 #F6F7F9 · 순백 카드 #FFFFFF · 구분선 #ECEEF1 · 보조 박스 #F5F6F8 · 딥그린 #123C2D · 상단 헤더·탭 바 순백 불투명 · 세금 초슬림 1줄 인라인 입력 바([직장 ▾] | [2500]만 | [공제 600만 ▾] | [상세]) · 추가 종합소득세 '월 약 9,167원' 잘림 수정 · 서비스워커 network-first(cache:'no-store')·skipWaiting·clients.claim · ⚙→선형 SVG", date: "2026-12-31" },
    { ver: "v44-73", text: "네이티브 폴리시 — 전 화면 UI 이모지→16px 단색 선형 SVG(rl-icons.js) · 금액 숫자 tabular-nums·자간 · 터치 눌림 피드백 · 하단 탭바 바닥 밀착 불투명 풀폭(분석 탭 아이콘 교체) · ranking ETF 30개씩 더보기 · 홈 빈 상태 인기 ETF TOP5 미리보기", date: "2026-12-31" },
    { ver: "v44-72", text: "세금 슬림 조건 바·결과 단일 통합·3칸 분리 — 상단 큰 입력칸 제거 → 자동 연동 | 직장 · 연봉 5,000만 · 공제 150만 | [수정](시트) · 결과를 탭 아래 #taxSummaryCard 안 #taxUnified로 통합(월 실수령→세전/실효 바→원천징수·추가 종소세·건보 3칸 개별 카드→4색 게이지→문턱→부부 50:50) · 시트에 배당 입력 [포트폴리오 자동|직접 입력] 세그먼트 · sw ronyanglab-shell-v44-72", date: "2026-12-31" },
    { ver: "v44-71", text: "세금 히어로 중복 제거·컴팩트화 — 빨간 박스 2개(추가 종합소득세·추가 건보료) 제거 → 세전·공제 요약 바 하나로 통합 · 세전 월/연 ↔ 실효 배지 간격 10px · 3칸 아래 월 약 Y원 보조줄 · 0원 초과 추가 종소세·건보 빨간 강조 · 자동 연동 시 [한눈에 보는 결과] 제목줄·KPI 3칸 숨김(카드가 4색 게이지부터) · sw ronyanglab-shell-v44-71", date: "2026-12-31" },
    { ver: "v44-70", text: "세전 요약 바(세금 상단 히어로 카드 · 세전 월/연 · 실효 · 원천징수·추가 종소세·건보 연 기준) · 홈 배당 숫자 깜빡임 제거(pending 부분합 금지 + rl_home_div_cache_v1 캐시 + — 스켈레톤) · calendar/portfolio 완료 후 1회 렌더 · rl_last_fx_v1 환율 캐시 · 홈 다가오는 배당 폴백→실이력 점프 제거", date: "2026-12-31" },
    { ver: "v44-69", text: "귀속연도 드롭다운(2027년 귀속 ▾ · calendar.html 조회 기간과 같은 결 · 바텀시트 · 기본 2027년) · 탭 대이동 — 자산 3탭(내 포트폴리오 | 월별 배당 | 배당 실수령 기록) / 분석 5탭(세금 | 비중 | 계좌 배분 | 파이어 | 배당 목표) · OG 배너 리뉴얼(딥그린+골드 골드 비커 · ?v=4469)", date: "2026-12-31" },
    { ver: "v44-68", text: "2027년 공식 요율 반영 — 세금 계산기 귀속연도 선택(2027년 기본: 가산 11% · 장기요양 0.9994% · 8.1894% · 월 상한 4,715,790원 / 2026년 귀속: 가산 10% · 0.9448% · 8.1348%) · 계좌 배분·파이어·사례집·가이드 2027년 요율로 갱신 · 계좌 배분 내 플랜 중복 내 시나리오 헤더 제거", date: "2026-12-31" },
    { ver: "v44-67", text: "세금 계산기 [직접 입력] 버그 수정 — 자동 연동 중에는 중복되는 적용 조건 바를 숨기고 [직접 입력]을 누르면 조건 수정 바텀시트가 바로 열림([이 조건으로 계산하기] → 직접 입력 반영 · [자동 연동으로] 복귀) · 직장가입자 문턱 게이지 제목 '보' 글자 잘림 수정 · 포트폴리오 스냅샷 확인 시트 쉬운 문구(이미 받은 1~11월 배당을 저장할까요? · 저장 안 함 · 1~11월 배당 저장)", date: "2026-12-31" },
    { ver: "v44-66", text: "4건 일괄 개편 — 계좌 배분 [이렇게 배분해 보세요 →] 풀폭 강조 버튼(딥그린 틴트·테두리·아이콘 배지) · 월별 배당 확정(✓ 확정 배지·기록값 고정) vs 예상(현재 포트폴리오) + 포트폴리오 수정 시 지난달까지 확정 저장 원클릭 스냅샷 · 더보기 앱처럼 홈 화면에 추가 앱(standalone/TWA) 환경 자동 숨김 · 세금 계산기 [세금 요약 | 상세 · 구간표] 2탭 + [⚙ 조건 수정] 바텀시트", date: "2026-12-31" },
    { ver: "v44-65", text: "피날레 4건 — 월별 배당 ③ 번호 제거 + 전 분석 탭 남은 ①·②·③ 정리 · 월별 배당 막대 절반(최대 90px)으로 축소해 한 화면에 연간 예상 배당·막대·선택 달 상세까지 · 계좌 배분 [이렇게 배분해 보세요 →] 버튼 → STEP 1·2 바텀시트(핸들·제목·원형 ✕·뒤로가기 닫힘) · 서학개미 인기 지수·레버리지·성장·금·은·원자재·헤지·절세대체 ETF 41종 추가(총 317종 · QQQ·QLD·SOXL·GLDM·KMLM·NTSX·BOXX·BRK.B 검색)", date: "2026-12-30" },
    { ver: "v44-64", text: "UI 7건 일괄 개편 — 홈 빠른 메뉴 이중 테두리 제거(민트 아이콘+라벨만) · 세금 4색 게이지(12px·실수령/원천징수/추가 세금/추가 건보료) + 범례 % · 부부 50:50 절약 카드 민트 틴트·에메랄드 26px · 월별 배당 도미노 막대(툴팁 제거·금액 라벨 상시·이번 달 딥그린·탭 전환) + 선택 달 상세 1장 + 1~12월 전체 보기 접힘 · 계좌 배분 절세 문구 실제 숫자로(일반계좌 몰빵 − 추천 배분, 공제 포함 명시) · 계좌 배분 파이어 스타일 2탭 [배분안 | 절세 상세]", date: "2026-12-30" },
    { ver: "v44-63", text: "전 화면 ⓘ 아이콘 16px 아담하게 통일 — 공용 rl-info.js(18px 버튼·터치 -10px) · fire .f59-info 6개 + 직접 계산 안 ⓘ 설명 보기 · portfolio 기준 종가 ⓘ · home 공시 기준 안내 ⓘ 모두 16px 선 SVG 아이콘", date: "2026-12-30" },
    { ver: "v44-62", text: "파이어 '은퇴 가능 시점' ⓘ 계산식 시트 추가(필요 자산 계산 · 도달 시점 · 배당률 vs 기대수익률 · 국민연금 반영, 현재 값 동적으로 채움) · fire.html 모든 ⓘ 버튼 배경·테두리 없는 투명 22px 선 SVG 아이콘으로 통일", date: "2026-12-30" },
    { ver: "v44-61", text: "ⓘ 버튼 네모 박스 제거(전 페이지 투명 원형 아이콘) · 맨 위로 ↑ 버튼 우측 하단 고정(탭바 위 20px) · 파이어·목표 히어로 숫자 토스 비율(26px/22px/17px) 축소 · 자산 추이 ⓘ 크기 통일 · 배당 실수령 기록 빈 화면 문구 톤 개선", date: "2026-12-30" },
    { ver: "v44-60", text: "앱 전체 네이티브화 마무리 — 브랜드 `배당연구소` 통일 · 남은 탭 설명은 `ⓘ` 바텀시트로(세금·월별 배당·계좌 배분·목표 월배당·백테스트·비교) · 가이드·사례집·소개·개인정보 아코디언 + 내용 최신화(업데이트 내역 최신 5개 + 이전 기록 더 보기) · 하단 `더보기` 탭이 풀 화면 more.html 로 이동 · 파이어 은퇴 분석 ↑ 버튼 겹침 수정", date: "2026-12-30" },
    { ver: "v44-59", text: "파이어 앱 개편 — 그래프·은퇴 분석 2탭 · 시나리오(보수·기본·낙관) 선택 1곡선 · 긴 설명은 ⓘ 바텀시트(파이어 계산 원리·D-데이 기준·은퇴 후 현금흐름·지역 건보료·계산 과정) · 슬림 D-데이 카드 · 홈 파이어 D-데이 0일 일치", date: "2026-12-30" },
    { ver: "v44-58", text: "파이어 데이 홈 1줄 카드 연동 — 파이어 D-데이 카드 [홈에 표시] 토글 + 홈 🔥 목표 나이·D-day·진행률 + 월 10만 원 더 모으면 N일 단축 + ×로 숨기기", date: "2026-12-30" },
    { ver: "v44-57", text: "전 화면 타이포그래피 통일 — 800·900 볼드 제거, 히어로 숫자 26~28px·700, 제목 600, 목록명 500 · 홈·자산 기준", date: "2026-12-30" },
    { ver: "v44-56", text: "홈 다가오는 배당 티커 단독 표기·타이포 통일(제목 500·금액 600) · 계좌 배분 오타 교정 · 파이어 꼭짓점 라벨 잘림 수정", date: "2026-12-30" },
    { ver: "v44-55", text: "배당 데이터 신뢰도 복구(SCHD 5년 배당성장 0.1%→7.1%) · 랭킹 배당 성장률 필터 채권 제외·정렬 확장(성장률/1년 수익률/시총)·종목 한 줄 요약 · 백테스트 차트 툴팁 닫기·곡선 색 구분 · 파이어 경고·원리 3줄 · 홈·자산 타이포·티커 표기 정리 · 계좌 배분 내 플랜 상단·IRP 팁", date: "2026-12-30" },
    { ver: "v44-54", text: "백테스트 앱 개편 — 설정 바텀시트·과거/미래 2탭 · 랭킹 토스식 필터 시트", date: "2026-12-30" },
    { ver: "v44-53", text: "전 화면 시트 뒤로가기 통일 및 예시 체험 끝내기 버튼 추가", date: "2026-12-30" },
    { ver: "v44-52", text: "세금 탭 직접 입력 안내 문구 및 초기값 정리", date: "2026-12-30" },
    { ver: "v44-51", text: "네이티브 앱 대개편 — 부부 50:50 분산 계산 수정(배우자 피부양자 2,000만 기준 · 3,000만 배당 시 연 813,480원 절약) · 멀티 포트폴리오 [전체 | 내 계좌 | + 추가] 저장·전환(전 탭 공유) · 세금 탭 기본 자동 반영 + [직접 입력] 토글 · 계좌 배분 결과 카드 → 리밸런싱 가이드 · 파이어·목표 월배당 결론 화면 + [직접 계산하기] · 월별 배당 중복 제거 · 자산 탭 도미노식 타이포·통화 평단 입력 안내 · 하단 탭 `분석` · `발굴` · `배당 실수령 기록`", date: "2026-12-30" },
    { ver: "v44-50", text: "홈 `이번 달 예상 배당`에 `[세전 | 세후]` 토글 추가(내 포트폴리오·월별 배당과 공유 · 월 목표 게이지 연동) · 더보기의 카페 줄과 기능 요청 링크를 `💬 문의하기` 카드 하나로 통합 — 앱 안 바텀시트(분류·제목·내용·답변받을 이메일 + [보내기] · 구글 폼 새 창 없음) · `플랜 추가` 뒤로가기 시 이전 탭으로 튕기던 버그 수정", date: "2026-12-30" },
    { ver: "v44-49", text: "홈 빈 상태(첫인상) 리뉴얼 — 다크모드 `[+ 내 종목 등록하기]` 밝은 에메랄드로 대비 강화 · `샘플로 체험하기` 아웃라인 보조 버튼 · 바로가기 5개 카드 그리드 · 전 탭 하단 웹 푸터·중복 설명·기능 요청 버튼·홈 화면 추가 안내 제거(가이드·사례집·소개·개인정보·카페·기능 요청은 더보기 그대로)", date: "2026-12-29" },
    { ver: "v44-48", text: "자산 탭 하단 다이어트 — 내 포트폴리오 맨 아래의 `계산 기준 · 한계` · `계산 방법 · 간단 예시 · 자주 묻는 질문` · `💡 기능 요청 / 오류 제보` 버튼 · `홈 화면에 추가하는 법` · 중복 푸터를 걷어 내고 내 종목 리스트 + [관리] · [+ 자산 추가] · `⚙ 환율 · 백업 · 복원 +`만 남김 · `기능 요청 / 오류 제보`는 더보기 시트에 1줄 추가", date: "2026-12-29" },
    { ver: "v44-47", text: "종목 1개만 수정 시트 — 내 포트폴리오에서 종목 행을 탭하면 [관리] 시트에 그 종목 카드 1장만(제목 `SPYI 수정` · 안내·＋ 종목 추가·초기화·전체 연동 숨김 · 하단 [닫기(저장 완료)] + [전체 종목 관리 보기 →]) · [관리] 버튼은 전체 목록 그대로 · 계좌 배분 제목 아래 1줄 부제목 · STEP 1 나머지 금액을 억·만 표기(2억 2,283만 원)", date: "2026-12-29" },
    { ver: "v44-46", text: "도미노급 5탭 통일 — 상단 서브탭을 홈 바로가기 5개와 1:1(`세금 | 월별 배당 | 비중 | 계좌 배분 | 파이어`) · `비중`은 자산에서 분리한 전용 도넛 화면(#weight · 하단 `계산` 활성 · 종목 관리 최소화) · `파이어 · 목표 월배당` 슬림 세그먼트 토글 · 자산 탭은 `[내 포트폴리오 | 배당 기록]` 2탭 유지 · 해외 종목 달러·원화 평단 둘 다 있으면 각각 독립 계산 · 종목 행 탭 → 바로 수정 · 종목 행 손익 금액 표시", date: "2026-12-29" },
    { ver: "v44-45", text: "기준일 하드코딩 제거 — 자산 `기준 YYYY-MM-DD 종가` · 푸터 데이터 기준일 · 환율 날짜 자동 연동 · 홈 목표 OFF 때 중복 문구 숨기고 `목표 설정`만 오른쪽 1줄 · 파이어·목표 월배당 연동 배너를 `적용 조건` 카드 하나로 통합", date: "2026-12-29" },
    { ver: "v44-44", text: "계좌 배분 중복 조건 통합 — 상단 초록 연동 배너 삭제 · `적용 조건` 카드 하나에 [포트폴리오 연동] 배지 + `✓ 2종목 자동 연동 · 자산군 비중 반영` 칩 + 조건 요약 + 수정하기", date: "2026-12-29" },
    { ver: "v44-43", text: "도미노급 미니멀 다이어트 — 자산 히어로 `기준 YYYY-MM-DD 종가 ⓘ` 1줄 · 행 [환차손익 미반영] 알약 배지 삭제 · 하단 접힘 4종 얇은 링크 아코디언 1단 · 홈 `공시 기준 안내 ⓘ` · 백테스트 라벨 `연평균 수익률 (CAGR)`", date: "2026-12-29" },
    { ver: "v44-42-1", text: "더보기 업데이트 내역은 최근 3개만 — 전체 내역은 전체 업데이트 내역 보기 링크로", date: "2026-12-29" },
    { ver: "v44-42", text: "파이어 결과 카드 디테일 폴리싱 — 은퇴 시점 2행 위계 · D-데이 28px 정돈 · 월 +10/+30만 2칸 카드 · 1px 테두리 · 계좌 배분 절세액 라벨 2줄 · 백테스트 각주 줄바꿈", date: "2026-12-29" },
    { ver: "v44-41", text: "계좌 별칭 · 증권사 라벨 + 기존 별칭 원탭 칩 — 내 별칭 자동 완성 · 기본 증권사 추천 · 같은 종목 별칭별 분리 저장", date: "2026-12-29" },
    { ver: "v44-40", text: "해외주식 원화·달러 수익률 분리(원화 평단·매수 환율 입력) · 라이트 쿨 화이트+딥그린 테마 · 한글 고딕 폰트 통일 · 히어로 숫자 타이포 정리 · 별칭 안내", date: "2026-12-29" },
    { ver: "v44-39", text: "딥 포레스트 그린+골드 테마 통일 · 새 배당연구소 아이콘 로고 · 헤더 브랜드명 배당연구소 · 달력 확정 골드/추정 파랑/지급 초록", date: "2026-12-29" },
    { ver: "v44-35", text: "홈 바로가기 세금·월별 배당·비중·계좌 배분·파이어 + [+ 실수령 입력] 버튼 · 계좌 배분 올해 남은 기간 자동 플랜(매도 최소화 · STEP 1·2 · 억·만 표기)", date: "2026-12-29" },
    { ver: "v44-34", text: "자산 [배당] 보기 [세후|세전] 토글 — 히어로·종목 리스트·비중 도넛 연동(월별 배당과 공유) · 홈 라벨 '금융소득종합과세(2,000만)'", date: "2026-12-29" },
    { ver: "v44-33", text: "홈 월별 배당 막대 카드·월별 배당 다가오는 배당 카드 중복 제거 · 링크 정리 · 도넛 바깥·가운데 탭 시 선택 해제", date: "2026-12-29" },
    { ver: "v44-32", text: "자산 탭 비중 토글 양방향 연동 · 평가액 용어 통일 · 도넛 목록 종목 한글명 통일", date: "2026-12-29" },
    { ver: "v44-31", text: "내 포트폴리오에도 공시 달력 정밀 단가 병합 — 홈·월별 배당·달력·포트폴리오 4곳 연간/월간 배당 1원 일치", date: "2026-12-29" },
    { ver: "v44-30", text: "배당 이력 병합 시 공시 확정 이벤트의 정밀 단가 우선 덮어쓰기 — 홈·월별 배당·달력 금액 1원 오차 없이 통일", date: "2026-12-29" },
    { ver: "v44-29", text: "[전체] 달력·리스트에 내 종목 배당락 추정 병합 · 전체 리스트 더 보기 · 자산 추가 자동 키보드 제거 · 배당 보기 '세후' 표기 · SPYI 12월 배당 복구", date: "2026-12-29" },
    { ver: "v44-27", text: "배당락 추정 점·배지를 선명한 파란색으로 개선 · 월·연 목표 라벨 추가", date: "2026-12-28" },
    { ver: "v44-26", text: "배당락 확정(채운 주황)·추정 구분 · 화면 테마 [시스템|라이트|다크] · 홈 목표 끄기", date: "2026-12-28" },
    { ver: "v44-25", text: "정식 웜 다크모드 · 홈 [리스트] 확정 공시 통일 · 배지 실선/점선", date: "2026-12-28" }
  ];

  var GUIDE_TILES = [
    { label: "가이드", href: "./guide.html", icon: "i-book" },
    { label: "사례집", href: "./cases.html", icon: "i-case" },
    { label: "소개", href: "./about.html", icon: "i-info" },
    { label: "개인정보", href: "./privacy.html", icon: "i-shield" }
  ];

  /* ---------- SVG 선 아이콘 ---------- */
  var ICONS = {
    "i-home": '<path d="M3.2 10.4a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6a2 2 0 0 1 .71 1.53V19a2 2 0 0 1-2 2H5.2a2 2 0 0 1-2-2z"/><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/>',
    "i-home-solid": '<path fill="currentColor" stroke="none" d="M3.2 10.4a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6a2 2 0 0 1 .71 1.53V19a2 2 0 0 1-2 2h-3.5a1 1 0 0 1-1-1v-5.1a1 1 0 0 0-1-1h-3.4a1 1 0 0 0-1 1V20a1 1 0 0 1-1 1H5.2a2 2 0 0 1-2-2z"/>',
    "i-asset": '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    "i-calc": '<rect x="4" y="2" width="16" height="20" rx="2.6"/><path d="M8 6.5h8"/><path d="M16 10.5h.01"/><path d="M12 10.5h.01"/><path d="M8 10.5h.01"/><path d="M16 14h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M16 17.5h.01"/><path d="M12 17.5h.01"/><path d="M8 17.5h.01"/>',
    "i-analysis": '<rect x="4.5" y="2.8" width="15" height="18.4" rx="2.6"/><path d="M8.5 16v-2.2"/><path d="M12 16V10"/><path d="M15.5 16v-4"/>',
    "i-stocks": '<circle cx="10.8" cy="10.8" r="6.4"/><path d="m15.6 15.6 4.6 4.6"/>',
    "i-more": '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    "i-mega": '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    "i-chat": '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    "i-arrow-up-right": '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
    "i-chevron": '<path d="m9 6 6 6-6 6"/>',
    "i-book": '<path d="M2.5 4.5h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3h-7z"/><path d="M21.5 4.5h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/>',
    "i-case": '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5"/><path d="M8.5 13h7"/><path d="M8.5 16.5h7"/><path d="M8.5 9.5h2"/>',
    "i-info": '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    "i-shield": '<path d="M12 21.5s7.5-3.8 7.5-9.5V5.2L12 2.3 4.5 5.2v6.8c0 5.7 7.5 9.5 7.5 9.5z"/><path d="m9 11.8 2.1 2.1 4-4.2"/>',
    "i-phone": '<rect x="6" y="2.5" width="12" height="19" rx="2.6"/><path d="M10.5 18.3h3"/><path d="M12 6.5v6"/><path d="m9.4 9.1 2.6 2.6 2.6-2.6"/>',
    "i-close": '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
    "i-check": '<path d="m5 12.5 4.5 4.5L19 7"/>',
    "i-up": '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>'
  };

  function svgIcon(id, cls) {
    return '<svg' + (cls ? ' class="' + cls + '"' : "") +
      ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"' +
      ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      (ICONS[id] || "") + "</svg>";
  }

  /* ---------- CSS ---------- */
  var CSS = [
    ":root{color-scheme:light dark;--rl-nav-h:62px;--rl-tab:#123C2D;--rl-tab-off:#5C6963;--rl-sub-off:#5C6963;",
    "--rl-top-bg:#FFFFFF;--rl-bar-bg:#FFFFFF;--rl-scrim:rgba(10,18,15,.30);}",
    "/* 기존 10탭 가로 스크롤은 SEO 링크만 남기고 숨김 */",
    "nav.top-tabs{display:none!important}",
    "html.rl-more-open,html.rl-more-open body{overflow:hidden}",
    "body{padding-bottom:calc(var(--rl-nav-h) + env(safe-area-inset-bottom,0px) + 28px)!important}",
    "/* 상단 얇은 브랜드 헤더 */",
    "/* v44-74: 상단 헤더·탭 바 = 순백 #FFFFFF 불투명(스크롤 시 뒤 글씨 비침 0) + 1px #ECEEF1 */",
    ".rl-top{position:sticky;top:0;z-index:45;background:var(--rl-top-bg);background-color:var(--rl-top-bg);opacity:1;",
    "border-bottom:1px solid var(--line,#ECEEF1);box-sizing:border-box}",
    ".rl-top-in{max-width:720px;margin:0 auto;height:calc(56px + env(safe-area-inset-top,0px));",
    "padding:env(safe-area-inset-top,0px) 20px 0;display:flex;align-items:center;gap:10px;box-sizing:border-box}",
    ".rl-brand{display:inline-flex;align-items:center;gap:9px;min-width:0;min-height:44px;",
    "text-decoration:none;color:var(--ink,#121916);border-radius:10px;-webkit-tap-highlight-color:transparent}",
    ".rl-brand:active{opacity:.72}",
    ".rl-brand:focus-visible{outline:2px solid var(--accent,#123C2D);outline-offset:2px}",
    ".rl-brand-logo{width:32px;height:32px;flex:0 0 auto;display:block;border-radius:9px;object-fit:cover;",
    "border:1px solid var(--line,#ECEEF1);background:#fff;box-sizing:border-box}",
    ".rl-brand-name{font-size:17px;font-weight:800;letter-spacing:-.03em;line-height:1.2;",
    "white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rl-top-meta{margin-left:auto;flex:0 0 auto;font-size:12.5px;font-weight:600;color:var(--muted,#5C6963);",
    "letter-spacing:-.01em;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".rl-top-meta[hidden]{display:none}",
    "/* v43-7: 금액 가리기 토글 — 눈 아이콘 + 한글 라벨(금액 / 보기) 알약 버튼 */",
    ".rl-hide-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:5px;",
    "height:34px;padding:0 11px 0 9px;margin-left:auto;border:0;border-radius:999px;",
    "background:var(--soft,#F5F6F8);color:var(--ink,#121916);font:inherit;font-size:12.5px;font-weight:800;",
    "letter-spacing:-.02em;line-height:1;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rl-hide-btn svg{width:17px;height:17px;display:block;flex:0 0 auto}",
    ".rl-hide-btn .rl-eye-off{display:none}",
    ".rl-hide-btn[aria-pressed=\"true\"] .rl-eye-on{display:none}",
    ".rl-hide-btn[aria-pressed=\"true\"] .rl-eye-off{display:block}",
    ".rl-top-meta:not([hidden]) + .rl-hide-btn{margin-left:6px}",
    ".rl-hide-btn:active{transform:scale(.94)}",
    ".rl-hide-btn:focus-visible{outline:2px solid var(--accent,#123C2D);outline-offset:2px}",
    ".rl-hide-btn[aria-pressed=\"true\"]{background:var(--accent-soft,#E7F2EC);color:var(--accent-ink,#123C2D)}",
    "@media (max-width:339px){.rl-hide-btn{padding:0 9px 0 7px;gap:4px;font-size:12px}.rl-hide-btn svg{width:16px;height:16px}}",
    "/* v44-83: 홈 헤더 우측 공유 아이콘 버튼(금액 눈 아이콘 옆 · 테두리 0 · 최소 36px · 단색 선형 SVG) */",
    ".rl-top-share-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:34px;padding:0 6px;margin-left:6px;border:0;border-radius:999px;background:transparent;color:var(--ink,#121916);cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rl-top-share-btn svg{width:20px;height:20px;display:block;flex:0 0 auto}",
    ".rl-top-share-btn:active{transform:scale(.94)}",
    ".rl-top-share-btn:focus-visible{outline:2px solid var(--accent,#123C2D);outline-offset:2px}",
    ".rl-top-meta[hidden] + .rl-top-share-btn{margin-left:auto}",
    ".rl-top-share-btn + .rl-hide-btn{margin-left:6px}",
    "/* v41: 맨 위로 버튼 — 플로팅 5탭 바 위(절대 탭을 가리지 않음) */",
    "/* v44-61: 맨 위로 버튼 — 우측 하단 고정(right 16px) · 하단 탭바 위 20px 여유(탭을 절대 가리지 않음) */",
    "/* v44-92: 하단 탭바를 가리지 않도록 한 번 더 위로 — 탭바 높이 + 26px 여유(bottom 88px) */",
    ".rl-topbtn{position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + var(--rl-nav-h) + 26px);",
    "z-index:2147480000;width:38px;height:38px;padding:0;border:1px solid var(--line,#ECEEF1);",
    "border-radius:50%;background:rgba(255,255,255,.92);color:var(--rl-tab);",
    "-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);",
    "box-shadow:0 3px 10px rgba(18,25,22,.12),0 1px 2px rgba(18,25,22,.06);",
    "display:none;align-items:center;justify-content:center;cursor:pointer;",
    "-webkit-tap-highlight-color:transparent}",
    ".rl-topbtn.is-show{display:flex}",
    ".rl-topbtn:active{transform:scale(.94)}",
    ".rl-topbtn:focus-visible{outline:2px solid var(--accent,#123C2D);outline-offset:2px}",
    ".rl-topbtn svg{width:18px;height:18px;display:block}",
    "@media (min-width:768px){.rl-topbtn{right:calc(50% - 360px + 14px)}}",
    "/* 상단 서브탭 (그룹 페이지 전용) */",
    ".rl-subtabs{position:sticky;top:calc(56px + env(safe-area-inset-top,0px));z-index:44;",
    "background:var(--rl-top-bg);background-color:var(--rl-top-bg);opacity:1;",
    "border-bottom:1px solid var(--line,#ECEEF1);box-sizing:border-box}",
    ".rl-subtabs-in{max-width:720px;margin:0 auto;height:46px;display:grid;padding:0 8px;box-sizing:border-box}",
    ".rl-subtab{position:relative;display:flex;align-items:center;justify-content:center;padding:0 2px;",
    "font-size:13px;font-weight:600;color:var(--rl-sub-off);letter-spacing:-.035em;line-height:1.2;",
    "text-align:center;text-decoration:none;white-space:nowrap;-webkit-tap-highlight-color:transparent}",
    ".rl-subtab:active{opacity:.72}",
    ".rl-subtab:focus-visible{outline:2px solid var(--accent,#123C2D);outline-offset:-2px}",
    ".rl-subtab.is-active{color:var(--rl-tab);font-weight:800}",
    ".rl-subtab.is-active::after{content:\"\";position:absolute;left:50%;bottom:-1px;transform:translateX(-50%);",
    "width:30px;height:3px;border-radius:3px 3px 0 0;background:var(--rl-tab)}",
    "@media (max-width:359px){.rl-subtab{font-size:12.2px;letter-spacing:-.04em}}",
    "/* v44-46: 5탭 한 줄 균등 배치 — 390px·320px 에서도 줄바꿈·가로 넘침 0 */",
    ".rl-subtabs.five .rl-subtabs-in{padding:0 4px}",
    ".rl-subtabs.five .rl-subtab{font-size:12.8px;padding:0 1px;letter-spacing:-.045em}",
    "@media (max-width:359px){.rl-subtabs.five .rl-subtab{font-size:11.9px;letter-spacing:-.05em}}",
    "/* v44-69: 자산 3탭 — 390px·320px 에서도 한 줄 (내 포트폴리오 · 월별 배당 · 배당 실수령 기록) */",
    ".rl-subtabs.three .rl-subtabs-in{padding:0 6px}",
    ".rl-subtabs.three .rl-subtab{font-size:13px;letter-spacing:-.035em}",
    "@media (max-width:359px){.rl-subtabs.three .rl-subtab{font-size:12px;letter-spacing:-.045em}}",
    "/* 하단 풀폭 불투명 5탭 바 — v44-73 네이티브 금융앱형(바닥 밀착 · 뒤 콘텐츠 비침 0) */",
    ".rl-tabbar{position:fixed;left:0;right:0;bottom:0;z-index:2147480003;",
    "height:calc(var(--rl-nav-h) + env(safe-area-inset-bottom,0px));border-radius:0;box-sizing:border-box;",
    "background:#FFFFFF;background-color:#FFFFFF;opacity:1;-webkit-backdrop-filter:none;backdrop-filter:none;",
    "border-top:1px solid var(--line,#ECEEF1);box-shadow:0 -4px 16px rgba(18,25,22,.06);",
    "padding-bottom:env(safe-area-inset-bottom,0px);",
    "font-family:\"Pretendard Variable\",Pretendard,-apple-system,BlinkMacSystemFont,\"Apple SD Gothic Neo\",\"Noto Sans KR\",\"Malgun Gothic\",\"Segoe UI\",sans-serif}",
    ".rl-tabbar-in{max-width:720px;margin:0 auto;height:var(--rl-nav-h);display:grid;",
    "grid-template-columns:repeat(5,1fr);padding:0 6px;box-sizing:border-box}",
    ".rl-tab{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;",
    "gap:3px;padding:2px 0 0;margin:0;border:0;background:transparent;color:var(--rl-tab-off);",
    "font:inherit;font-size:10.5px;font-weight:600;letter-spacing:-.02em;line-height:1.2;min-width:0;",
    "text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rl-tab span{display:block;line-height:1.2;visibility:visible;opacity:1}",
    ".rl-tab:active{opacity:.68}",
    ".rl-tab:focus-visible{outline:2px solid var(--accent,#123C2D);outline-offset:-4px;border-radius:10px}",
    ".rl-tab svg{width:24px;height:24px;display:block;stroke-width:1.7;flex:0 0 auto}",
    ".rl-tab[data-tab=\"calc\"] svg{stroke-width:1.75}",
    ".rl-tab .rl-ic-on{display:none}",
    ".rl-tab.is-active{color:var(--rl-tab);font-weight:800}",
    ".rl-tab.is-active svg{stroke-width:2.15}",
    ".rl-tab.is-active .rl-ic-on{display:block}",
    ".rl-tab.is-active .rl-ic-off{display:none}",
    "/* PC(>=768px)에서도 바닥에 밀착한 풀폭 불투명 탭바(내용만 720px 중앙 정렬) */",
    "@media (min-width:768px){",
    "body{padding-bottom:calc(var(--rl-nav-h) + env(safe-area-inset-bottom,0px) + 28px)!important}",
    ".rl-tabbar{left:0;right:0;bottom:0;width:auto;transform:none;overflow:visible;border-radius:0}",
    "}",
    "/* 더보기 바텀 시트 */",
    ".rl-more-scrim{position:fixed;inset:0;z-index:2147480001;background:var(--rl-scrim);",
    "opacity:0;visibility:hidden;transition:opacity .22s ease,visibility 0s linear .22s;",
    "-webkit-tap-highlight-color:transparent}",
    ".rl-more-scrim.is-open{opacity:1;visibility:visible;transition:opacity .22s ease}",
    ".rl-more-sheet{position:fixed;left:0;right:0;bottom:calc(var(--rl-nav-h) + env(safe-area-inset-bottom,0px) + 10px);",
    "z-index:2147480002;max-height:calc(100vh - var(--rl-nav-h) - 46px);",
    "display:flex;flex-direction:column;box-sizing:border-box;",
    "background:var(--bg,#FFFFFF);color:var(--ink,#121916);",
    "border-radius:24px 24px 0 0;box-shadow:0 -14px 40px rgba(18,25,22,.28);",
    "padding:8px 16px calc(12px + env(safe-area-inset-bottom,0px));",
    "transform:translateY(105%);visibility:hidden;outline:none;",
    "transition:transform .26s cubic-bezier(.2,.8,.2,1),visibility 0s linear .26s;",
    "font-family:\"Pretendard Variable\",Pretendard,-apple-system,BlinkMacSystemFont,\"Apple SD Gothic Neo\",\"Noto Sans KR\",\"Malgun Gothic\",\"Segoe UI\",sans-serif}",
    ".rl-more-sheet.is-open{transform:translateY(0);visibility:visible;",
    "transition:transform .26s cubic-bezier(.2,.8,.2,1)}",
    "@media (min-width:768px){.rl-more-sheet{left:50%;right:auto;width:min(560px,calc(100% - 32px));",
    "bottom:86px;border-radius:22px;transform:translate(-50%,24px);opacity:0;",
    "transition:transform .24s cubic-bezier(.2,.8,.2,1),opacity .2s ease,visibility 0s linear .24s}",
    ".rl-more-sheet.is-open{transform:translate(-50%,0);opacity:1;transition:transform .24s cubic-bezier(.2,.8,.2,1),opacity .2s ease}}",
    ".rl-sheet-handle{width:40px;height:4px;border-radius:999px;background:#DFE2E7;margin:0 auto 6px;flex:0 0 auto}",
    ".rl-sheet-head{display:flex;align-items:center;justify-content:space-between;height:32px;margin-bottom:8px;flex:0 0 auto}",
    ".rl-sheet-head h2{margin:0;font-size:19px;font-weight:800;letter-spacing:-.035em;line-height:1.2}",
    ".rl-sheet-close{width:30px;height:30px;padding:0;border:0;border-radius:50%;",
    "background:var(--soft,#F5F6F8);color:var(--muted,#5C6963);display:grid;place-items:center;",
    "cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rl-sheet-close svg{width:15px;height:15px}",
    ".rl-sheet-close:active{background:var(--accent-soft,#E7F2EC)}",
    ".rl-sheet-close:focus-visible{outline:2px solid var(--accent,#123C2D);outline-offset:2px}",
    ".rl-sheet-body{overflow-y:auto;-webkit-overflow-scrolling:touch;flex:1 1 auto;min-height:0}",
    ".rl-blk-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;padding:0 2px}",
    ".rl-blk-t{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:800;letter-spacing:-.02em}",
    ".rl-blk-t svg{width:15px;height:15px;color:var(--accent-ink,#123C2D);flex:0 0 auto}",
    ".rl-blk-link{font-size:11.5px;font-weight:800;color:var(--accent-ink,#123C2D);letter-spacing:-.02em;text-decoration:none;white-space:nowrap}",
    ".rl-blk-t.plain{font-size:12px;font-weight:700;color:var(--muted,#5C6963)}",
    ".rl-notice{background:var(--card,#FFFFFF);border:1px solid var(--line,#ECEEF1);border-radius:16px;padding:3px 12px}",
    ".rl-nmore{display:flex;align-items:center;justify-content:center;gap:4px;height:36px;margin-top:6px;border-radius:12px;border:1px solid var(--line,#ECEEF1);background:var(--card,#FFFFFF);color:var(--accent-ink,#123C2D);font-size:12px;font-weight:800;letter-spacing:-.02em;text-decoration:none;-webkit-tap-highlight-color:transparent}",
    ".rl-nmore:active{opacity:.7}",
    ".rl-nrow{display:flex;align-items:center;gap:8px;height:37px;border-top:1px dashed #ECEEF1;",
    "color:inherit;text-decoration:none;min-width:0}",
    ".rl-nrow:first-child{border-top:0}",
    ".rl-nrow:active{opacity:.7}",
    ".rl-nrow .rl-ver{flex:0 0 auto;min-width:34px;text-align:center;padding:2px 6px 1px;border-radius:7px;",
    "background:var(--accent-soft,#E7F2EC);color:var(--accent-ink,#123C2D);font-size:10.5px;font-weight:800}",
    ".rl-ntxt{flex:1 1 auto;min-width:0;font-size:12.5px;font-weight:700;letter-spacing:-.025em;",
    "white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rl-ndate{flex:0 0 auto;font-size:10.5px;color:var(--muted,#5C6963);white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".rl-cafe{display:flex;align-items:center;gap:10px;margin-top:10px;padding:11px 12px;",
    "background:var(--card,#FFFFFF);border:1px solid var(--line,#ECEEF1);border-radius:16px;",
    "color:inherit;text-decoration:none}",
    ".rl-cafe:active{opacity:.75}",
    ".rl-ico-bub{flex:0 0 auto;width:28px;height:28px;border-radius:12px;background:transparent;border:0;",
    "color:var(--accent-ink,#123C2D);display:grid;place-items:center}",
    ".rl-ico-bub svg{width:21px;height:21px}",
    ".rl-cafe-t{flex:1 1 auto;min-width:0;line-height:1.35}",
    ".rl-cafe-t b{display:block;font-size:13.5px;font-weight:800;letter-spacing:-.03em}",
    ".rl-cafe-t small{display:block;font-size:11px;color:var(--muted,#5C6963);letter-spacing:-.02em;margin-top:1px}",
    ".rl-cafe .rl-chev-ext{width:18px;height:18px;color:var(--accent-ink,#123C2D);flex:0 0 auto}",
    ".rl-guide-blk{margin-top:11px}",
    ".rl-guide-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}",
    ".rl-tile{display:flex;align-items:center;gap:8px;height:42px;padding:0 11px;",
    "background:var(--card,#FFFFFF);border:1px solid var(--line,#ECEEF1);border-radius:13px;",
    "color:inherit;text-decoration:none;min-width:0}",
    ".rl-tile:active{opacity:.75}",
    ".rl-tile .rl-ti{width:18px;height:18px;color:var(--accent-ink,#123C2D);flex:0 0 auto}",
    ".rl-tile span{flex:1 1 auto;font-size:12.5px;font-weight:700;letter-spacing:-.025em;white-space:nowrap}",
    ".rl-tile .rl-chev{width:14px;height:14px;color:#9AA7A0;flex:0 0 auto}",
    ".rl-add-btn{width:100%;height:50px;margin-top:13px;display:flex;align-items:center;justify-content:center;",
    "gap:8px;border:0;border-radius:15px;cursor:pointer;-webkit-tap-highlight-color:transparent;",
    "background:linear-gradient(180deg,#25604A 0%,#123C2D 100%);color:#FFFFFF;",
    "font:inherit;font-size:14px;font-weight:800;letter-spacing:-.02em;",
    "box-shadow:0 8px 18px rgba(28,72,54,.26)}",
    ".rl-add-btn:active{filter:brightness(.95)}",
    ".rl-add-btn:focus-visible{outline:2px solid var(--accent,#123C2D);outline-offset:2px}",
    ".rl-add-btn svg{width:19px;height:19px;flex:0 0 auto}",
    ".rl-sheet-note{margin-top:8px;text-align:center;font-size:10px;color:#5C6963;letter-spacing:-.01em}",
    ".rl-sheet-ver{margin-top:6px;padding-top:8px;border-top:1px dashed var(--line,#ECEEF1);",
    "text-align:center;font-size:11px;font-weight:700;color:var(--muted,#5C6963);letter-spacing:-.01em}",
    ".rl-sheet-ver b{color:var(--accent-ink,#123C2D);font-weight:800}",
    /* v44-26: 더보기 시트 화면 테마 3단 토글 (시스템 · 라이트 · 다크) */
    ".rl-theme-blk{margin-top:10px}",
    ".rl-theme-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:3px;border-radius:14px;background:#F5F6F8}",
    ".rl-theme-seg button{appearance:none;border:0;height:36px;padding:0 4px;border-radius:11px;background:transparent;color:#5C6963;font:inherit;font-size:12.5px;font-weight:700;letter-spacing:-.01em;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rl-theme-seg button[aria-pressed=\"true\"]{background:#FFFFFF;color:#123C2D;font-weight:800;box-shadow:0 1px 3px rgba(18,25,22,.12)}",
    ".rl-theme-seg button:focus-visible{outline:2px solid var(--accent,#123C2D);outline-offset:2px}",
    /* v44-50: 더보기 → 💬 문의하기 카드(버튼) + 앱 내 문의하기 바텀시트 (분류·제목·내용·답변받을 이메일 + [보내기]) */
    ".rl-cafe.rl-inq-open{width:100%;font:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rl-cafe .rl-chev{width:18px;height:18px;color:var(--accent-ink,#123C2D);flex:0 0 auto}",
    ".rl-inq-scrim{z-index:2147480005!important}",
    ".rl-inq-sheet{z-index:2147480006!important;bottom:0!important;max-height:calc(100vh - 16px)!important;max-height:calc(100dvh - 16px)!important;border-radius:24px 24px 0 0!important}",
    "@media (min-width:768px){.rl-inq-sheet{bottom:24px!important;border-radius:22px!important;max-height:calc(100vh - 48px)!important}}",
    ".rl-inq-lead{margin:0 0 2px;font-size:12.5px;font-weight:600;color:var(--muted,#5C6963);line-height:1.5;letter-spacing:-.01em;word-break:keep-all}",
    ".rl-inq-field{margin-top:12px}",
    ".rl-inq-field label{display:block;margin-bottom:6px;padding-left:2px;font-size:12.5px;font-weight:800;color:var(--ink,#121916);letter-spacing:-.02em}",
    ".rl-inq-field label .opt{margin-left:4px;font-weight:700;color:var(--muted,#5C6963)}",
    ".rl-inq-field select,.rl-inq-field input,.rl-inq-field textarea{display:block;width:100%;box-sizing:border-box;border:1px solid var(--line,#ECEEF1);border-radius:12px;background-color:var(--card,#FFFFFF);color:var(--ink,#121916);font:inherit;font-size:14.5px;font-weight:600;letter-spacing:-.02em;padding:0 12px}",
    ".rl-inq-field select,.rl-inq-field input{height:46px}",
    ".rl-inq-field select{-webkit-appearance:none;appearance:none;padding-right:36px;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235C6963' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\");background-repeat:no-repeat;background-position:right 12px center;background-size:16px 16px}",
    ".rl-inq-field textarea{min-height:132px;padding:11px 12px;line-height:1.55;resize:vertical}",
    ".rl-inq-field select:focus,.rl-inq-field input:focus,.rl-inq-field textarea:focus{outline:2px solid var(--accent,#123C2D);outline-offset:-1px}",
    ".rl-inq-field ::placeholder{color:#8B9792;opacity:1;font-weight:500}",
    ".rl-inq-msg{margin:10px 0 0;font-size:12px;font-weight:700;color:#c94a3c;letter-spacing:-.01em}",
    ".rl-inq-msg:empty{display:none}",
    ".rl-inq-send{width:100%;height:50px;margin-top:14px;border:0;border-radius:15px;cursor:pointer;-webkit-tap-highlight-color:transparent;background:linear-gradient(180deg,#25604A 0%,#123C2D 100%);color:#FFFFFF;font:inherit;font-size:15px;font-weight:800;letter-spacing:-.02em;box-shadow:0 8px 18px rgba(28,72,54,.26)}",
    ".rl-inq-send:active{filter:brightness(.95)}",
    ".rl-inq-send:disabled{opacity:.6;cursor:default}",
    ".rl-inq-send:focus-visible{outline:2px solid var(--accent,#123C2D);outline-offset:2px}",
    ".rl-inq-fallback{margin:10px 0 0;text-align:center;font-size:12px;font-weight:700;color:var(--muted,#5C6963);letter-spacing:-.01em;word-break:keep-all}",
    ".rl-inq-fallback[hidden]{display:none}",
    ".rl-inq-fallback a{color:var(--accent-ink,#123C2D);font-weight:800;text-decoration:underline;text-underline-offset:2px}",
    ".rl-inq-done{display:flex;flex-direction:column;align-items:center;text-align:center;padding:22px 6px 6px}",
    ".rl-inq-done[hidden]{display:none}",
    ".rl-inq-done .rl-inq-ic{width:58px;height:58px;border-radius:50%;background:var(--accent-soft,#E7F2EC);color:var(--accent-ink,#123C2D);display:grid;place-items:center}",
    ".rl-inq-done .rl-inq-ic svg{width:30px;height:30px}",
    ".rl-inq-done h3{margin:14px 0 0;font-size:18px;font-weight:800;letter-spacing:-.03em}",
    ".rl-inq-done p{margin:8px 0 0;font-size:13px;font-weight:600;color:var(--muted,#5C6963);line-height:1.55;letter-spacing:-.01em;word-break:keep-all}",
    ".rl-inq-form[hidden]{display:none}",
    "/* v44-25: 공식 웜 다크 테마 — 강제 반전 대신 로냥랩 다크 팔레트 */",
    /* v44-26: 3단 테마 다크 규칙 — (1) 시스템 다크[라이트 강제 제외]  (2) data-theme=dark */
    "@media (prefers-color-scheme: dark){",
    "  :root:not([data-theme=\"light\"]){color-scheme:dark;--rl-nav-h:62px;--rl-tab:#4EA885;--rl-tab-off:#9A8F85;--rl-sub-off:#B6ABA0; --rl-top-bg:rgba(20,18,16,.93);--rl-bar-bg:rgba(30,27,24,.97);--rl-scrim:rgba(0,0,0,.58);}",
    "  :root:not([data-theme=\"light\"]) .rl-top{border-bottom-color:#322C26;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}",
    "  :root:not([data-theme=\"light\"]) .rl-subtabs{-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}",
    "  :root:not([data-theme=\"light\"]) .rl-brand{color:#F3EDE6}",
    "  :root:not([data-theme=\"light\"]) .rl-brand-logo{background:#1E1B18;border-color:#322C26}",
    "  :root:not([data-theme=\"light\"]) .rl-top-meta{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rl-hide-btn{background:#26221E;color:#F3EDE6}",
    "  :root:not([data-theme=\"light\"]) .rl-hide-btn[aria-pressed=\"true\"]{background:#152E24;color:#5EBD97}",
    "  :root:not([data-theme=\"light\"]) .rl-top-share-btn{color:#F3EDE6}",
    "  :root:not([data-theme=\"light\"]) .rl-tabbar{background:#1E1B18;background-color:#1E1B18;border:0;border-top:1px solid #322C26;box-shadow:0 -4px 16px rgba(0,0,0,.32)}",
    "  :root:not([data-theme=\"light\"]) .rl-topbtn{border-color:#322C26;box-shadow:0 6px 18px rgba(0,0,0,.45),0 1px 2px rgba(0,0,0,.35)}",
    "  :root:not([data-theme=\"light\"]) .rl-subtabs{border-bottom-color:#322C26}",
    "  :root:not([data-theme=\"light\"]) .rl-subsw.is-active{background:#3E8A6B;color:#10201C;box-shadow:none}",
    "  :root:not([data-theme=\"light\"]) .rl-more-scrim{background:var(--rl-scrim)}",
    "  :root:not([data-theme=\"light\"]) .rl-more-sheet{background:#1E1B18;color:#F3EDE6;box-shadow:0 -14px 40px rgba(0,0,0,.6)}",
    "  :root:not([data-theme=\"light\"]) .rl-sheet-handle{background:#4A4138}",
    "  :root:not([data-theme=\"light\"]) .rl-sheet-close{background:#26221E;color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rl-sheet-close:active{background:#152E24}",
    "  :root:not([data-theme=\"light\"]) .rl-notice, :root:not([data-theme=\"light\"]) .rl-nmore, :root:not([data-theme=\"light\"]) .rl-cafe, :root:not([data-theme=\"light\"]) .rl-tile{background:#1E1B18;border-color:#322C26}",
    "  :root:not([data-theme=\"light\"]) .rl-nrow{border-top-color:#322C26}",
    "  :root:not([data-theme=\"light\"]) .rl-nrow .rl-ver{background:#152E24;color:#5EBD97}",
    "  :root:not([data-theme=\"light\"]) .rl-ndate{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rl-ico-bub{background:#152E24;color:#5EBD97}",
    "  :root:not([data-theme=\"light\"]) .rl-cafe-t small{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rl-cafe .rl-chev-ext, :root:not([data-theme=\"light\"]) .rl-tile .rl-ti{color:#5EBD97}",
    "  :root:not([data-theme=\"light\"]) .rl-tile .rl-chev{color:#9A8F85}",
    "  :root:not([data-theme=\"light\"]) .rl-add-btn{background:linear-gradient(180deg,#4EA885 0%,#3E8A6B 100%);color:#10201C;box-shadow:0 8px 18px rgba(0,0,0,.4)}",
    "  :root:not([data-theme=\"light\"]) .rl-sheet-note{color:#9A8F85}",
    "  :root:not([data-theme=\"light\"]) .rl-sheet-ver{border-top-color:#322C26;color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rl-sheet-ver b{color:#5EBD97}",
    "  :root:not([data-theme=\"light\"]) .rl-theme-seg{background:#26221E}",
    "  :root:not([data-theme=\"light\"]) .rl-theme-seg button{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rl-theme-seg button[aria-pressed=\"true\"]{background:#3E8A6B;color:#10201C;box-shadow:none}",
    "  :root:not([data-theme=\"light\"]) .rl-inq-field select,:root:not([data-theme=\"light\"]) .rl-inq-field input,:root:not([data-theme=\"light\"]) .rl-inq-field textarea{background-color:#26221E;border-color:#322C26;color:#F3EDE6}",
    "  :root:not([data-theme=\"light\"]) .rl-inq-field select{background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23B6ABA0' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")}",
    "  :root:not([data-theme=\"light\"]) .rl-inq-field label{color:#F3EDE6}",
    "  :root:not([data-theme=\"light\"]) .rl-inq-field label .opt,:root:not([data-theme=\"light\"]) .rl-inq-lead,:root:not([data-theme=\"light\"]) .rl-inq-fallback{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rl-inq-fallback a{color:#5EBD97}",
    "  :root:not([data-theme=\"light\"]) .rl-inq-done .rl-inq-ic{background:#152E24;color:#5EBD97}",
    "  :root:not([data-theme=\"light\"]) .rl-inq-done p{color:#B6ABA0}",
    "  :root:not([data-theme=\"light\"]) .rl-inq-field ::placeholder{color:#8E8277}",
    "  :root:not([data-theme=\"light\"]) .rl-inq-send{background:#35A472;color:#08170F;box-shadow:0 8px 18px rgba(53,164,114,.3)}",
    "  :root:not([data-theme=\"light\"]) .rl-cafe.rl-inq-open .rl-chev{color:#5EBD97}",
    "  :root:not([data-theme=\"light\"]) .rl-inq-field select:focus,:root:not([data-theme=\"light\"]) .rl-inq-field input:focus,:root:not([data-theme=\"light\"]) .rl-inq-field textarea:focus{outline-color:#5EBD97}",
    "}",
    ":root[data-theme=\"dark\"]{color-scheme:dark;--rl-nav-h:62px;--rl-tab:#4EA885;--rl-tab-off:#9A8F85;--rl-sub-off:#B6ABA0; --rl-top-bg:rgba(20,18,16,.93);--rl-bar-bg:rgba(30,27,24,.97);--rl-scrim:rgba(0,0,0,.58);}",
    ":root[data-theme=\"dark\"] .rl-top{border-bottom-color:#322C26;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}",
    ":root[data-theme=\"dark\"] .rl-subtabs{-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}",
    ":root[data-theme=\"dark\"] .rl-brand{color:#F3EDE6}",
    ":root[data-theme=\"dark\"] .rl-brand-logo{background:#1E1B18;border-color:#322C26}",
    ":root[data-theme=\"dark\"] .rl-top-meta{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rl-hide-btn{background:#26221E;color:#F3EDE6}",
    ":root[data-theme=\"dark\"] .rl-hide-btn[aria-pressed=\"true\"]{background:#152E24;color:#5EBD97}",
    ":root[data-theme=\"dark\"] .rl-top-share-btn{color:#F3EDE6}",
    ":root[data-theme=\"dark\"] .rl-tabbar{background:#1E1B18;background-color:#1E1B18;border:0;border-top:1px solid #322C26;box-shadow:0 -4px 16px rgba(0,0,0,.32)}",
    ":root[data-theme=\"dark\"] .rl-topbtn{border-color:#322C26;box-shadow:0 6px 18px rgba(0,0,0,.45),0 1px 2px rgba(0,0,0,.35)}",
    ":root[data-theme=\"dark\"] .rl-subtabs{border-bottom-color:#322C26}",
    ":root[data-theme=\"dark\"] .rl-subsw.is-active{background:#3E8A6B;color:#10201C;box-shadow:none}",
    ":root[data-theme=\"dark\"] .rl-more-scrim{background:var(--rl-scrim)}",
    ":root[data-theme=\"dark\"] .rl-more-sheet{background:#1E1B18;color:#F3EDE6;box-shadow:0 -14px 40px rgba(0,0,0,.6)}",
    ":root[data-theme=\"dark\"] .rl-sheet-handle{background:#4A4138}",
    ":root[data-theme=\"dark\"] .rl-sheet-close{background:#26221E;color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rl-sheet-close:active{background:#152E24}",
    ":root[data-theme=\"dark\"] .rl-notice, :root[data-theme=\"dark\"] .rl-nmore, :root[data-theme=\"dark\"] .rl-cafe, :root[data-theme=\"dark\"] .rl-tile{background:#1E1B18;border-color:#322C26}",
    ":root[data-theme=\"dark\"] .rl-nrow{border-top-color:#322C26}",
    ":root[data-theme=\"dark\"] .rl-nrow .rl-ver{background:#152E24;color:#5EBD97}",
    ":root[data-theme=\"dark\"] .rl-ndate{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rl-ico-bub{background:#152E24;color:#5EBD97}",
    ":root[data-theme=\"dark\"] .rl-cafe-t small{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rl-cafe .rl-chev-ext, :root[data-theme=\"dark\"] .rl-tile .rl-ti{color:#5EBD97}",
    ":root[data-theme=\"dark\"] .rl-tile .rl-chev{color:#9A8F85}",
    ":root[data-theme=\"dark\"] .rl-add-btn{background:linear-gradient(180deg,#4EA885 0%,#3E8A6B 100%);color:#10201C;box-shadow:0 8px 18px rgba(0,0,0,.4)}",
    ":root[data-theme=\"dark\"] .rl-sheet-note{color:#9A8F85}",
    ":root[data-theme=\"dark\"] .rl-sheet-ver{border-top-color:#322C26;color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rl-sheet-ver b{color:#5EBD97}",
    ":root[data-theme=\"dark\"] .rl-theme-seg{background:#26221E}",
    ":root[data-theme=\"dark\"] .rl-theme-seg button{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rl-theme-seg button[aria-pressed=\"true\"]{background:#3E8A6B;color:#10201C;box-shadow:none}",
    ":root[data-theme=\"dark\"] .rl-inq-field select,:root[data-theme=\"dark\"] .rl-inq-field input,:root[data-theme=\"dark\"] .rl-inq-field textarea{background-color:#26221E;border-color:#322C26;color:#F3EDE6}",
    ":root[data-theme=\"dark\"] .rl-inq-field select{background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23B6ABA0' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")}",
    ":root[data-theme=\"dark\"] .rl-inq-field label{color:#F3EDE6}",
    ":root[data-theme=\"dark\"] .rl-inq-field label .opt,:root[data-theme=\"dark\"] .rl-inq-lead,:root[data-theme=\"dark\"] .rl-inq-fallback{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rl-inq-fallback a{color:#5EBD97}",
    ":root[data-theme=\"dark\"] .rl-inq-done .rl-inq-ic{background:#152E24;color:#5EBD97}",
    ":root[data-theme=\"dark\"] .rl-inq-done p{color:#B6ABA0}",
    ":root[data-theme=\"dark\"] .rl-inq-field ::placeholder{color:#8E8277}",
    ":root[data-theme=\"dark\"] .rl-inq-send{background:#35A472;color:#08170F;box-shadow:0 8px 18px rgba(53,164,114,.3)}",
    ":root[data-theme=\"dark\"] .rl-cafe.rl-inq-open .rl-chev{color:#5EBD97}",
    ":root[data-theme=\"dark\"] .rl-inq-field select:focus,:root[data-theme=\"dark\"] .rl-inq-field input:focus,:root[data-theme=\"dark\"] .rl-inq-field textarea:focus{outline-color:#5EBD97}",
    "/* 앵커 이동 시 sticky 헤더에 가리지 않도록 */",
    "#changelog,#rl-updates,.article h2,article.card[id]{scroll-margin-top:76px!important}",
    "@media (prefers-reduced-motion:reduce){.rl-more-scrim,.rl-more-sheet,.rl-more-scrim.is-open,.rl-more-sheet.is-open{transition:none}}",
  ].join("");

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function prefersReducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) { return false; }
  }

  function groupOf(file) {
    for (var i = 0; i < TABS.length; i++) {
      if (TABS[i].files.indexOf(file) !== -1) return TABS[i].id;
    }
    return null;
  }
  var GROUP = groupOf(CUR);
  /* v44-46: portfolio.html 은 해시로 화면이 갈린다 — #weight 는 분석 그룹(5탭), 그 외는 자산 그룹(3탭) */
  function currentGroup() {
    if (CUR === "portfolio.html") return (window.location.hash === "#weight") ? "calc" : "asset";
    return GROUP;
  }

  /* ---------- 상단 브랜드 헤더 (+ 홈 우측 메타: USD 환율 · 버전) ---------- */
  function refreshTopMeta() {
    var el = document.getElementById("rlTopMeta");
    if (!el) return;
    var v = window.__rlTopMeta;
    if (typeof v === "function") { try { v = v(); } catch (e) { v = ""; } }
    var txt = (v == null) ? "" : String(v);
    if (el.textContent !== txt) el.textContent = txt;
    el.hidden = !txt;
  }

  function buildTop() {
    var isHome = CUR === "home.html";
    var h = document.createElement("header");
    h.id = TOP_ID;
    h.className = "rl-top";
    h.innerHTML =
      '<div class="rl-top-in">' +
        '<a class="rl-brand" href="/" aria-label="배당연구소 홈으로">' +
          '<img class="rl-brand-logo" src="' + LOGO_SRC + '" alt="" width="32" height="32" decoding="async" />' +
          '<span class="rl-brand-name">배당연구소</span>' +
        "</a>" +
        '<span class="rl-top-meta" id="rlTopMeta" hidden></span>' +
        (isHome ? '<button type="button" class="rl-top-share-btn" id="rlTopShareBtn" aria-haspopup="dialog" aria-label="포트폴리오 공유" title="포트폴리오 공유"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="M15.4 6.5l-6.8 4"/></svg></button>' : '') +
        '<button type="button" class="rl-hide-btn" id="rlHideBtn" aria-pressed="false" aria-label="금액 가리기" title="금액 가리기">' +
          '<svg class="rl-eye-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg>' +
          '<svg class="rl-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 18-.72-3.25"/><path d="M2 8a10.645 10.645 0 0 0 20 0"/><path d="m20 15-1.73-2.05"/><path d="m4 15 1.73-2.05"/><path d="m9 18 .72-3.25"/></svg>' +
          '<span class="rl-hide-txt">금액</span>' +
        "</button>" +
      "</div>";
    return h;
  }

  /* ---------- 상단 서브탭 ---------- */
  var subtabEls = {};
  var builtGroup = null;
  function buildSubtabs(grp) {
    grp = grp || currentGroup();
    if (!grp || !SUBTABS[grp]) return null;
    var items = SUBTABS[grp];
    var wrap = document.createElement("nav");
    wrap.id = SUB_ID;
    wrap.className = "rl-subtabs" + (items.length === 5 ? " five" : (items.length === 3 ? " three" : ""));
    wrap.setAttribute("aria-label", "하위 메뉴");
    var inner = document.createElement("div");
    inner.className = "rl-subtabs-in";
    inner.style.gridTemplateColumns = "repeat(" + items.length + ",minmax(0,1fr))";
    subtabEls = {};
    builtGroup = grp;
    for (var i = 0; i < items.length; i++) {
      (function (it) {
        var a = document.createElement("a");
        a.className = "rl-subtab";
        a.href = resolve(it.href);
        a.textContent = it.label;
        a.setAttribute("data-sub", it.key);
        a.addEventListener("click", function (ev) {
          // 이미 portfolio.html 이면 페이지 이동 없이 내부 세그먼트 탭 전환
          if (CUR === "portfolio.html" && (it.key === "holdings" || it.key === "ledger")) {
            ev.preventDefault();
            var btn = document.getElementById(it.key === "ledger" ? "tabLedger" : "tabHoldings");
            if (btn) btn.click();
            setSubActive(it.key);
            try { window.scrollTo(0, 0); } catch (e) {}
          }
        });
        subtabEls[it.key] = a;
        inner.appendChild(a);
      })(items[i]);
    }
    wrap.appendChild(inner);
    return wrap;
  }

  function setSubActive(key) {
    if (!subtabEls) return;
    for (var k in subtabEls) {
      if (!subtabEls.hasOwnProperty(k)) continue;
      var on = k === key;
      subtabEls[k].classList.toggle("is-active", on);
      if (on) subtabEls[k].setAttribute("aria-current", "page");
      else subtabEls[k].removeAttribute("aria-current");
    }
  }

  function isLedgerUrl() {
    try {
      if (new URLSearchParams(window.location.search || "").get("tab") === "ledger") return true;
    } catch (e) {}
    return window.location.hash === "#ledger";
  }

  function markSubtabs() {
    var grp = currentGroup();
    if (!grp || !SUBTABS[grp]) return;
    var items = SUBTABS[grp];
    if (grp === "asset" && CUR === "portfolio.html") {
      var tl = document.getElementById("tabLedger");
      // URL(#ledger · ?tab=ledger) 우선 — portfolio.html 내부 init 은 DOMContentLoaded 뒤에 돏기 때문
      var ledgerOn = isLedgerUrl();
      if (!ledgerOn && tl && tl.getAttribute("aria-selected") === "true") ledgerOn = true;
      setSubActive(ledgerOn ? "ledger" : "holdings");
      return;
    }
    var key = null;
    if (grp === "calc" && CUR === "portfolio.html") key = "weight"; /* v44-46: #weight → 비중 활성 */
    else {
      for (var i = 0; i < items.length; i++) {
        if (items[i].files.indexOf(CUR) !== -1) { key = items[i].key; break; }
      }
    }
    if (key) setSubActive(key);
  }

  /* v44-69: portfolio.html 안에서 해시(#weight ↔ 일반 자산)가 바뀌면 상단 서브탭·하단 탭 활성을 함께 스왑 */
  function syncPortfolioChrome() {
    if (CUR !== "portfolio.html") return;
    var grp = currentGroup();
    if (grp !== builtGroup) {
      var old = document.getElementById(SUB_ID);
      var fresh = buildSubtabs(grp);
      if (old && fresh) old.parentNode.replaceChild(fresh, old);
      else if (old && !fresh) old.parentNode.removeChild(old);
      else if (!old && fresh) {
        var topEl = document.getElementById(TOP_ID);
        if (topEl && topEl.parentNode) topEl.parentNode.insertBefore(fresh, topEl.nextSibling);
      }
    }
    markSubtabs();
    syncTabbarActive();
  }

  function bindPortfolioSync() {
    if (CUR !== "portfolio.html") return;
    var th = document.getElementById("tabHoldings");
    var tl = document.getElementById("tabLedger");
    if (th) th.addEventListener("click", function () { setSubActive("holdings"); });
    if (tl) tl.addEventListener("click", function () { setSubActive("ledger"); });
    window.addEventListener("hashchange", function () {
      if (window.location.hash === "#ledger" && tl) {
        if (tl.getAttribute("aria-selected") !== "true") tl.click();
      }
      syncPortfolioChrome();
    });
  }

  /* v44-69: 파이어·목표 월배당 슬림 세그먼트 토글은 제거 — 분석 5탭에 `배당 목표`가 정식 서브탭으로 들어감 */

  /* v44-46: 하단 5탭 활성 — portfolio.html#weight 는 '분석', 일반 portfolio.html 은 '자산' */
  function syncTabbarActive() {
    var grp = currentGroup();
    var bar = document.getElementById(BAR_ID);
    if (!bar) return;
    var tabs = bar.querySelectorAll(".rl-tab");
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute("data-tab") === grp;
      tabs[i].classList.toggle("is-active", on);
      if (tabs[i].tagName === "A") {
        if (on) tabs[i].setAttribute("aria-current", "page");
        else tabs[i].removeAttribute("aria-current");
      }
    }
  }

  /* ---------- 하단 5탭 바 ---------- */
  function buildTabbar() {
    var nav = document.createElement("nav");
    nav.id = BAR_ID;
    nav.className = "rl-tabbar";
    nav.setAttribute("aria-label", "주요 메뉴");
    var inner = document.createElement("div");
    inner.className = "rl-tabbar-in";

    for (var i = 0; i < TABS.length; i++) {
      var t = TABS[i];
      var isActive = currentGroup() === t.id;
      var el;
      if (t.action === "more") {
        el = document.createElement("button");
        el.type = "button";
        el.id = MORE_BTN_ID;
        el.setAttribute("aria-haspopup", "dialog");
        el.setAttribute("aria-controls", SHEET_ID);
        el.setAttribute("aria-expanded", "false");
      } else {
        el = document.createElement("a");
        el.href = resolve(t.href);
        if (isActive) el.setAttribute("aria-current", "page");
      }
      el.className = "rl-tab" + (isActive ? " is-active" : "");
      el.setAttribute("data-tab", t.id);
      if (ICONS[t.icon + "-solid"]) {
        el.innerHTML = svgIcon(t.icon, "rl-ic-off") + svgIcon(t.icon + "-solid", "rl-ic-on") + "<span>" + t.label + "</span>";
      } else {
        el.innerHTML = svgIcon(t.icon) + "<span>" + t.label + "</span>";
      }
      inner.appendChild(el);
    }
    nav.appendChild(inner);
    return nav;
  }

  /* ---------- 더보기 시트 ---------- */
  var sheetEl = null, scrimEl = null, moreBtnEl = null, closeEl = null;
  var moreOpen = false, lastFocus = null;

  function buildMoreSheet() {
    var scrim = document.createElement("div");
    scrim.id = SCRIM_ID;
    scrim.className = "rl-more-scrim";
    scrim.setAttribute("aria-hidden", "true");
    scrim.addEventListener("click", function () { closeMore(true); });
    document.body.appendChild(scrim);

    var sheet = document.createElement("section");
    sheet.id = SHEET_ID;
    sheet.className = "rl-more-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-label", "더보기");
    sheet.setAttribute("aria-hidden", "true");
    sheet.setAttribute("tabindex", "-1");

    /* v44-42-1: 더보기 시트에는 최근 3개만 노출 — 전체 내역은 바로 아래 `전체 업데이트 내역 보기 →`(about.html) */
    var RECENT_UPDATES = 3;
    var rows = "";
    for (var i = 0; i < Math.min(UPDATES.length, RECENT_UPDATES); i++) {
      var u = UPDATES[i];
      rows +=
        '<a class="rl-nrow" href="' + resolve("./about.html#changelog") + '">' +
          '<span class="rl-ver">' + u.ver + "</span>" +
          '<span class="rl-ntxt">' + u.text + "</span>" +
          '<span class="rl-ndate">' + u.date + "</span>" +
        "</a>";
    }
    var tiles = "";
    for (var j = 0; j < GUIDE_TILES.length; j++) {
      var g = GUIDE_TILES[j];
      tiles +=
        '<a class="rl-tile" href="' + resolve(g.href) + '">' +
          svgIcon(g.icon, "rl-ti") +
          "<span>" + g.label + "</span>" +
          svgIcon("i-chevron", "rl-chev") +
        "</a>";
    }

    sheet.innerHTML =
      '<div class="rl-sheet-handle" aria-hidden="true"></div>' +
      '<div class="rl-sheet-head">' +
        "<h2>더보기</h2>" +
        '<button type="button" class="rl-sheet-close" id="' + CLOSE_ID + '" aria-label="닫기">' + svgIcon("i-close") + "</button>" +
      "</div>" +
      '<div class="rl-sheet-body">' +
        '<div class="rl-blk">' +
          '<div class="rl-blk-head">' +
            '<span class="rl-blk-t">' + svgIcon("i-mega") + "공지·업데이트</span>" +
          "</div>" +
          '<div class="rl-notice">' + rows + "</div>" +
          '<a class="rl-nmore" href="' + resolve("./about.html#changelog") + '">전체 업데이트 내역 보기 →</a>' +
        "</div>" +
        '<div class="rl-theme-blk">' +
          '<div class="rl-blk-head"><span class="rl-blk-t plain">화면 테마</span></div>' +
          '<div class="rl-theme-seg" id="rlThemeSeg" role="group" aria-label="화면 테마 (시스템 · 라이트 · 다크)">' +
            '<button type="button" data-rl-theme="system" aria-pressed="true">시스템</button>' +
            '<button type="button" data-rl-theme="light" aria-pressed="false">라이트</button>' +
            '<button type="button" data-rl-theme="dark" aria-pressed="false">다크</button>' +
          "</div>" +
        "</div>" +
        /* v44-50: `네이버 카페 (질문·요청)` · `💡 기능 요청 / 오류 제보` 두 줄을 `💬 문의하기` 카드 하나로 통합 — 앱 안 바텀시트에서 바로 문의 */
        '<button type="button" class="rl-cafe rl-inq-open" id="' + INQ_OPEN_ID + '">' +
          '<span class="rl-ico-bub">' + svgIcon("i-chat") + "</span>" +
          '<span class="rl-cafe-t"><b>' + svgIcon("i-chat") + '문의하기</b><small>기능 요청 · 오류 제보 · 기타 의견</small></span>' +
          svgIcon("i-chevron", "rl-chev") +
        "</button>" +
        '<div class="rl-guide-blk">' +
          '<div class="rl-blk-head"><span class="rl-blk-t plain">가이드·정보</span></div>' +
          '<div class="rl-guide-grid">' + tiles + "</div>" +
        "</div>" +
        '<button type="button" class="rl-add-btn" id="' + PWA_BTN_ID + '">' + svgIcon("i-phone") + "앱처럼 홈 화면에 추가</button>" +
        '<div class="rl-sheet-note">로그인·회원가입 없이 무료 · 입력값은 기기에만 저장</div>' +
        '<div class="rl-sheet-ver" id="rlSheetVer">배당연구소 · <b>' + APP_VERSION + '</b></div>' +
      "</div>";

    document.body.appendChild(sheet);
    sheetEl = sheet;
    scrimEl = scrim;
    closeEl = sheet.querySelector("#" + CLOSE_ID);
    if (closeEl) closeEl.addEventListener("click", function () { closeMore(true); });

    var pwaBtn = sheet.querySelector("#" + PWA_BTN_ID);
    if (pwaBtn) pwaBtn.addEventListener("click", function () {
      /* v44-53: 히스토리 되돌림이 끝난 뒤 설치 안내 모달을 연다 (back 직후 pushState 경합 방지) */
      closeMore(false, false, function () { onAddHomeClick(); });
    });

    // 시트 안 링크로 이동하면 열림 상태 정리
    var links = sheet.querySelectorAll("a[href]");
    for (var k = 0; k < links.length; k++) {
      links[k].addEventListener("click", function () { closeMore(false); });
    }
    bindTheme();
    /* v44-50: `💬 문의하기` 카드 → 더보기 시트를 닫고 앱 내 문의하기 바텀시트 열기 */
    var inqBtn = sheet.querySelector("#" + INQ_OPEN_ID);
    if (inqBtn) inqBtn.addEventListener("click", function () { closeMore(false, true); openInquiry(); });
  }

  /* ---------- v44-50: 앱 내 문의하기 바텀시트 ----------
   *  · 더보기 시트 `💬 문의하기` 카드에서 열림 — 외부 구글 폼 새 창 없이 앱 안에서 완료
   *  · 구성: 분류(필수 select) · 제목(선택) · 내용(필수 textarea) · 답변받을 이메일(선택) + [보내기]
   *  · 전송: 기존 Google Form 의 formResponse 로 fetch(POST · no-cors · URLSearchParams → application/x-www-form-urlencoded)
   *      - entry.1100313133 = 문의 유형 (필수 라디오 · 정확한 선택값: 기능 요청 | 계산·오류 제보 | 문구·UI 개선 | 기타 의견)
   *      - entry.1096486355 = 상세 내용 (필수) ← 제목이 있으면 `[제목] 제목` 줄을 앞에 붙여 함께 보낸다
   *      - entry.878424370 = 답변 받을 연락처 (선택) ← 이메일을 입력했을 때만
   *  · 성공(no-cors opaque 응답 resolve) 시 시트 안 완료 화면 · 실패(네트워크) 시에만 구글 폼 새 창 링크 폴백
   *  · 백드롭 탭 · ✕ · ESC · 뒤로가기(popstate)로 닫힘 */
  var inqSheetEl = null, inqScrimEl = null, inqOpen = false, inqLastFocus = null, inqSending = false, inqSent = false;

  function buildInquirySheet() {
    if (inqSheetEl) return;
    var scrim = document.createElement("div");
    scrim.id = INQ_SCRIM_ID;
    scrim.className = "rl-more-scrim rl-inq-scrim";
    scrim.setAttribute("aria-hidden", "true");
    scrim.addEventListener("click", function () { closeInquiry(true); });
    document.body.appendChild(scrim);

    var sheet = document.createElement("section");
    sheet.id = INQ_SHEET_ID;
    sheet.className = "rl-more-sheet rl-inq-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-label", "문의하기");
    sheet.setAttribute("aria-hidden", "true");
    sheet.setAttribute("tabindex", "-1");

    var opts = "";
    for (var i = 0; i < INQ_TYPES.length; i++) {
      opts += '<option value="' + INQ_TYPES[i] + '">' + INQ_TYPES[i] + "</option>";
    }

    sheet.innerHTML =
      '<div class="rl-sheet-handle" aria-hidden="true"></div>' +
      '<div class="rl-sheet-head">' +
        "<h2>문의하기</h2>" +
        '<button type="button" class="rl-sheet-close" id="rlInqClose" aria-label="닫기">' + svgIcon("i-close") + "</button>" +
      "</div>" +
      '<div class="rl-sheet-body">' +
        '<form class="rl-inq-form" id="rlInqForm" novalidate>' +
          '<p class="rl-inq-lead">기능 요청·오류 제보·기타 의견을 자유롭게 남겨 주세요. 로그인 없이 보낼 수 있어요.</p>' +
          '<div class="rl-inq-field">' +
            '<label for="rlInqType">분류</label>' +
            '<select id="rlInqType" name="type" required><option value="" selected>선택해주세요</option>' + opts + "</select>" +
          "</div>" +
          '<div class="rl-inq-field">' +
            '<label for="rlInqTitle">제목<span class="opt">(선택)</span></label>' +
            '<input id="rlInqTitle" name="title" type="text" maxlength="80" autocomplete="off" placeholder="무엇을 도와드릴까요?" />' +
          "</div>" +
          '<div class="rl-inq-field">' +
            '<label for="rlInqBody">내용</label>' +
            '<textarea id="rlInqBody" name="body" required maxlength="2000" placeholder="어떤 화면에서 무엇이 불편했는지 적어 주세요. 오류라면 입력했던 값(연봉·배당 등)과 보이는 숫자를 함께 적어 주시면 빠르게 확인할 수 있어요."></textarea>' +
          "</div>" +
          '<div class="rl-inq-field">' +
            '<label for="rlInqEmail">답변받을 이메일<span class="opt">(선택)</span></label>' +
            '<input id="rlInqEmail" name="email" type="email" maxlength="120" autocomplete="email" inputmode="email" placeholder="답변을 받고 싶을 때만 적어 주세요" />' +
          "</div>" +
          '<p class="rl-inq-msg" id="rlInqMsg" role="alert"></p>' +
          '<button type="submit" class="rl-inq-send" id="rlInqSend">보내기</button>' +
          '<p class="rl-inq-fallback" id="rlInqFallback" hidden>바로 전송되지 않으면 <a href="' + FEEDBACK_URL + '" target="_blank" rel="noopener">구글 폼으로 보내기 →</a></p>' +
        "</form>" +
        '<div class="rl-inq-done" id="rlInqDone" hidden>' +
          '<span class="rl-inq-ic">' + svgIcon("i-check") + "</span>" +
          "<h3>접수되었습니다!</h3>" +
          "<p>남겨 주신 의견은 빠르게 확인하고<br>다음 업데이트에 반영할게요.</p>" +
          '<button type="button" class="rl-inq-send" id="rlInqDoneClose">닫기</button>' +
        "</div>" +
      "</div>";

    document.body.appendChild(sheet);
    inqSheetEl = sheet;
    inqScrimEl = scrim;

    var xBtn = sheet.querySelector("#rlInqClose");
    if (xBtn) xBtn.addEventListener("click", function () { closeInquiry(true); });
    var doneBtn = sheet.querySelector("#rlInqDoneClose");
    if (doneBtn) doneBtn.addEventListener("click", function () { closeInquiry(true); });
    var form = sheet.querySelector("#rlInqForm");
    if (form) {
      form.addEventListener("submit", submitInquiry);
      /* 고치기 시작하면 이전 안내 문구는 지운다 */
      form.addEventListener("input", function () { inqSetMsg(""); });
      form.addEventListener("change", function () { inqSetMsg(""); });
    }
  }

  function inqSetMsg(t) { var m = document.getElementById("rlInqMsg"); if (m) m.textContent = t || ""; }

  function resetInquiryForm() {
    var f = document.getElementById("rlInqForm"), d = document.getElementById("rlInqDone");
    if (f) f.hidden = false;
    if (d) d.hidden = true;
    var fb = document.getElementById("rlInqFallback"); if (fb) fb.hidden = true;
    var s = document.getElementById("rlInqType"); if (s) s.value = "";
    var t = document.getElementById("rlInqTitle"); if (t) t.value = "";
    var b = document.getElementById("rlInqBody"); if (b) b.value = "";
    var e = document.getElementById("rlInqEmail"); if (e) e.value = "";
    var btn = document.getElementById("rlInqSend"); if (btn) { btn.disabled = false; btn.textContent = "보내기"; }
    inqSetMsg("");
    inqSending = false;
    inqSent = false;
  }

  /* Google Form 필드 매핑 — 제목은 상세 내용 앞 `[제목] …` 줄로 (폼에 제목 항목이 없어 데이터 손실 없이 합쳐 보냄) */
  function inquiryPayload(o) {
    var params = new URLSearchParams();
    params.set(INQ_ENTRY.type, o.type);
    var detail = o.body;
    if (o.title) detail = "[제목] " + o.title + "\n" + o.body;
    params.set(INQ_ENTRY.detail, detail);
    if (o.email) params.set(INQ_ENTRY.contact, o.email);
    return params;
  }

  window.RLInquiry = {
    open: function () { openInquiry(); },
    close: function () { closeInquiry(true); },
    isOpen: function () { return inqOpen; },
    types: INQ_TYPES.slice(),
    payload: function (o) {
      var p = inquiryPayload(o || {});
      return { url: FORM_RESPONSE_URL, encoded: p.toString(), fields: { type: INQ_ENTRY.type, detail: INQ_ENTRY.detail, contact: INQ_ENTRY.contact } };
    }
  };

  function submitInquiry(ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (inqSending) return;
    var typeEl = document.getElementById("rlInqType");
    var titleEl = document.getElementById("rlInqTitle");
    var bodyEl = document.getElementById("rlInqBody");
    var emailEl = document.getElementById("rlInqEmail");
    var type = typeEl ? String(typeEl.value || "") : "";
    var title = titleEl ? String(titleEl.value || "").replace(/\s+/g, " ").trim().slice(0, 80) : "";
    var body = bodyEl ? String(bodyEl.value || "").trim() : "";
    var email = emailEl ? String(emailEl.value || "").trim() : "";
    if (INQ_TYPES.indexOf(type) === -1) { inqSetMsg("분류를 선택해 주세요."); try { if (typeEl) typeEl.focus(); } catch (e0) {} return; }
    if (!body) { inqSetMsg("내용을 적어 주세요."); try { if (bodyEl) bodyEl.focus(); } catch (e1) {} return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { inqSetMsg("이메일 주소 형식을 확인해 주세요."); try { if (emailEl) emailEl.focus(); } catch (e2) {} return; }
    inqSetMsg("");
    var fb = document.getElementById("rlInqFallback"); if (fb) fb.hidden = true;
    var sendBtn = document.getElementById("rlInqSend");
    inqSending = true;
    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = "보내는 중…"; }
    var params = inquiryPayload({ type: type, title: title, body: body, email: email });
    function done() {
      inqSending = false;
      if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = "보내기"; }
      inqSent = true;
      var f = document.getElementById("rlInqForm"), d = document.getElementById("rlInqDone");
      if (f) f.hidden = true;
      if (d) d.hidden = false;
    }
    function fail() {
      inqSending = false;
      if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = "보내기"; }
      inqSetMsg("전송하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.");
      var fb2 = document.getElementById("rlInqFallback"); if (fb2) fb2.hidden = false;
    }
    if (typeof fetch !== "function" || !FORM_RESPONSE_URL) { fail(); return; }
    try {
      fetch(FORM_RESPONSE_URL, { method: "POST", mode: "no-cors", body: params, keepalive: true })
        .then(done, fail);
    } catch (e3) { fail(); }
  }

  function openInquiry() {
    if (!inqSheetEl) buildInquirySheet();
    if (inqOpen || !inqSheetEl) return;
    if (inqSent) resetInquiryForm();
    inqOpen = true;
    inqLastFocus = document.activeElement;
    inqSheetEl.classList.add("is-open");
    inqScrimEl.classList.add("is-open");
    inqSheetEl.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("rl-more-open");
    /* v44-53: 뒤로가기 = 시트 닫기 (RLBackStack — 더보기 시트에서 넘어오면 같은 히스토리 칸을 그대로 쓴다) */
    RLBackStack.push("rlNavOverlay", navOverlayBack);
    try { var s = document.getElementById("rlInqType"); if (s) s.focus({ preventScroll: true }); } catch (e2) {}
  }

  function closeInquiry(restoreFocus) {
    if (!inqOpen || !inqSheetEl) return;
    inqOpen = false;
    inqSheetEl.classList.remove("is-open");
    inqScrimEl.classList.remove("is-open");
    inqSheetEl.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("rl-more-open");
    RLBackStack.close("rlNavOverlay");
    if (restoreFocus !== false) {
      try { if (inqLastFocus && inqLastFocus.focus) inqLastFocus.focus({ preventScroll: true }); } catch (e2) {}
    }
  }

  /* v44-53: 뒤로가기(popstate) → 열려 있는 내비 시트(문의하기 / 더보기)만 닫는다 (RLBackStack 이 호출) */
  function navOverlayBack() {
    if (inqOpen) closeInquiry(true);
    if (moreOpen) closeMore(true);
  }

  /* ---------- v44-26: 화면 테마 3단 토글 (시스템 · 라이트 · 다크) ----------
   *  · localStorage rl_theme_v1 = 'system' | 'light' | 'dark' (기본 system)
   *  · system : html 의 data-theme 속성을 없앰 → rl-dark.css 의 @media (prefers-color-scheme: dark) 를 따름
   *  · light  : html[data-theme="light"] → OS 가 다크여도 완전 라이트
   *  · dark   : html[data-theme="dark"]  → OS 가 라이트여도 완전 다크
   *  · FOUC 방지: 각 HTML <head> 의 짧은 인라인 스크립트가 같은 키를 먼저 읽어 data-theme 을 바로 적용한다
   *  · 바꾸면 window 에 'rl-theme-change' 이벤트 → 캔버스 차트가 다시 그림 (rlThemeListen) */
  var THEME_KEY = "rl_theme_v1";
  function normTheme(t) { return (t === "light" || t === "dark") ? t : "system"; }
  function readTheme() { try { return normTheme(localStorage.getItem(THEME_KEY)); } catch (e) { return "system"; } }
  function currentTheme() {
    var a = document.documentElement.getAttribute("data-theme");
    return (a === "light" || a === "dark") ? a : "system";
  }
  function syncThemeSeg() {
    var seg = document.getElementById("rlThemeSeg");
    if (!seg) return;
    var cur = currentTheme();
    var bs = seg.querySelectorAll("button[data-rl-theme]");
    for (var i = 0; i < bs.length; i++) bs[i].setAttribute("aria-pressed", bs[i].getAttribute("data-rl-theme") === cur ? "true" : "false");
  }
  function applyTheme(t) {
    t = normTheme(t);
    try {
      if (t === "system") document.documentElement.removeAttribute("data-theme");
      else document.documentElement.setAttribute("data-theme", t);
    } catch (e) {}
    syncThemeSeg();
    try { window.dispatchEvent(new CustomEvent("rl-theme-change", { detail: { theme: t } })); } catch (e) {}
  }
  function setTheme(t) {
    t = normTheme(t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
    applyTheme(t);
  }
  function bindTheme() {
    var seg = document.getElementById("rlThemeSeg");
    if (!seg) return;
    syncThemeSeg();
    seg.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("button[data-rl-theme]") : null;
      if (!b) return;
      setTheme(b.getAttribute("data-rl-theme"));
    });
  }
  window.RLTheme = {
    get: readTheme,
    current: currentTheme,
    set: setTheme,
    isDark: function () {
      if (typeof window.rlIsDark === "function") return !!window.rlIsDark();
      var t = currentTheme();
      if (t === "dark") return true;
      if (t === "light") return false;
      try { return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches); } catch (e) { return false; }
    }
  };

  function onAddHomeClick() {
    // pwa-banner.js 가 노출한 설치/안내 진입점
    if (window.RLPwa && typeof window.RLPwa.install === "function") {
      window.RLPwa.install();
      return;
    }
    // 예비: 페이지 안 접이식 안내 펼치기
    var dets = document.querySelectorAll("details");
    for (var i = 0; i < dets.length; i++) {
      var summary = dets[i].querySelector("summary");
      if (summary && /홈 화면에 추가/.test(summary.textContent || "")) {
        dets[i].open = true;
        try { dets[i].scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" }); } catch (e) {}
        return;
      }
    }
  }

  function sheetFocusables() {
    if (!sheetEl) return [];
    var list = sheetEl.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])');
    var out = [];
    for (var i = 0; i < list.length; i++) if (list[i].offsetParent !== null) out.push(list[i]);
    return out;
  }

  function openMore() {
    if (moreOpen || !sheetEl) return;
    moreOpen = true;
    lastFocus = document.activeElement;
    sheetEl.classList.add("is-open");
    scrimEl.classList.add("is-open");
    sheetEl.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("rl-more-open");
    if (moreBtnEl) {
      moreBtnEl.setAttribute("aria-expanded", "true");
      moreBtnEl.classList.add("is-active");
    }
    try { (closeEl || sheetEl).focus({ preventScroll: true }); }
    catch (e) { try { (closeEl || sheetEl).focus(); } catch (e2) {} }
    /* v44-53: 뒤로가기 = 더보기 시트 닫기 (페이지 이탈 X) */
    RLBackStack.push("rlNavOverlay", navOverlayBack);
  }

  function closeMore(restoreFocus, keepHistory, after) {
    if (!moreOpen || !sheetEl) return;
    moreOpen = false;
    sheetEl.classList.remove("is-open");
    scrimEl.classList.remove("is-open");
    sheetEl.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("rl-more-open");
    if (moreBtnEl) {
      moreBtnEl.setAttribute("aria-expanded", "false");
      if (GROUP !== "more") moreBtnEl.classList.remove("is-active");
    }
    if (!keepHistory) RLBackStack.close("rlNavOverlay", after);
    if (restoreFocus !== false) {
      var target = (lastFocus && lastFocus.focus && lastFocus !== document.body) ? lastFocus : moreBtnEl;
      try { if (target) target.focus({ preventScroll: true }); }
      catch (e) { try { if (target) target.focus(); } catch (e2) {} }
    }
  }

  function onKeyDown(e) {
    /* v44-50: 문의하기 시트가 열려 있으면 ESC = 닫기 */
    if (inqOpen) {
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        closeInquiry(true);
      }
      return;
    }
    if (!moreOpen) return;
    if (e.key === "Escape" || e.key === "Esc") {
      e.preventDefault();
      closeMore(true);
      return;
    }
    if (e.key === "Tab") {
      var f = sheetFocusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !sheetEl.contains(active)) { e.preventDefault(); last.focus(); }
      } else if (active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  /* ---------- v41: 금액 가리기 (👁 / 🙈) ----------
   *  - 헤더 우측 토글 버튼, localStorage rl_hide_amount_v1 (전 페이지 공유)
   *  - 켜면 원화/달러 "금액"만 ••••••원(달러)로 가림 · 비중%·달성률%·종목명·날짜는 그대로
   *  - 페이지가 다시 그려져도 MutationObserver로 새로 생긴 금액도 자동으로 가림
   *  - 끄면 저장해 둔 원문을 그대로 되돌림 */
  var HIDE_KEY = "rl_hide_amount_v1";
  var hideOn = false;
  var hideBtnEl = null;
  var hideObserver = null;
  var hideOrig = new WeakMap();   // Text node -> { orig, masked }
  var hideTracked = [];           // 복원용 목록 (필요할 때 정리)
  var hideQueue = [];
  var hideRaf = 0;
  var AMT_RE = /(?:\d[\d,]*(?:\.\d+)?\s*억(?:\s*\d[\d,]*(?:\.\d+)?\s*만)?(?:\s*원)?)|(?:\d[\d,]*(?:\.\d+)?\s*만(?!\s*문턱)(?:\s*원)?)|(?:\d[\d,]*(?:\.\d+)?\s*원)|(?:\$\s?\d[\d,]*(?:\.\d+)?)|(?:\d[\d,]*(?:\.\d+)?\s*(?:달러|USD))/g;
  var BARE_NUM_RE = /^(\s*[+\-]?)(\d[\d,]*(?:\.\d+)?)(\s*)$/;
  var UNIT_RE = /^\s*(원|만\s*원|만원|\$|달러|USD)\s*$/;
  /* v43-9: 환율 표기는 금액 가리기에서 제외 — '환율 1,450원' · 'USD 1,450원' · '환율(실패 시 1,350원)' · '기본값 1,350원' · '실패하면 1,350원' */
  var FX_KEEP_RE = /(?:환율|USD)\s*[:：]?\s*(?:[\(（][^0-9()（）\n]{0,14}[\)）]?\s*)?\d[\d,]*(?:\.\d+)?\s*(?:원|달러)?|(?:기본값|실패\s*시|실패하면)\s*\d[\d,]*(?:\.\d+)?\s*원/g;
  var FX_PREV_RE = /(?:환율|USD)\s*[:：]?\s*$/;

  function readHide() { try { return localStorage.getItem(HIDE_KEY) === "1"; } catch (e) { return false; } }
  function writeHide(on) { try { localStorage.setItem(HIDE_KEY, on ? "1" : "0"); } catch (e) {} }

  function hideSkipNode(node) {
    var p = node.parentElement;
    if (!p) return true;
    var tag = p.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "TEXTAREA" || tag === "OPTION" || tag === "SELECT" || tag === "TITLE") return true;
    if (p.closest(".rl-top, .rl-tabbar, .rl-more-sheet, .rl-more-scrim, .sr-only, [data-no-hide]")) return true;
    return false;
  }
  function hasUnitSibling(node) {
    /* 숫자만 있는 텍스트 노드 옆에 단위(원/만 원/$)가 붙어 있는지 — 자기 다음 형제 또는 부모(예: 큰 숫자 span)의 다음 형제 */
    var cands = [node.nextSibling];
    var p = node.parentElement;
    if (p && p.nextSibling) cands.push(p.nextSibling);
    for (var i = 0; i < cands.length; i++) {
      var nx = cands[i];
      if (!nx) continue;
      var t = nx.nodeType === 3 ? nx.nodeValue : (nx.textContent || "");
      if (UNIT_RE.test(t)) return true;
    }
    return false;
  }
  function maskAmountString(str) {
    /* v43-9: 환율 표기 구간은 토큰으로 잠시 빼 두었다가 그대로 되돌린다 */
    var keep = [];
    var rest = str.replace(FX_KEEP_RE, function (m) {
      keep.push(m);
      return "\u0001" + (keep.length - 1) + "\u0002";
    });
    var masked = rest.replace(AMT_RE, function (m) {
      var t = m.replace(/\s+/g, " ").trim();
      if (t.charAt(0) === "$") return "$••••••";
      if (/달러|USD/.test(t)) return "••••••달러";
      if (/원$/.test(t)) return "••••••원";
      if (/만$/.test(t)) return "••••만";
      if (/억$/.test(t)) return "••••억";
      return "••••••원";
    });
    return masked.replace(/\u0001(\d+)\u0002/g, function (_, i) { return keep[+i]; });
  }
  function prevTextContext(node) {
    /* 바로 앞 텍스트 노드(최대 3단계 위 형제) — '환율 ' 뒤에 숫자만 따로 그려진 경우를 잡기 위함 */
    var cur = node;
    for (var i = 0; i < 3 && cur; i++) {
      var prev = cur.previousSibling;
      while (prev && prev.nodeType !== 3) prev = prev.previousSibling;
      if (prev && /\S/.test(prev.nodeValue || "")) return String(prev.nodeValue).replace(/\s+/g, " ").slice(-24);
      cur = cur.parentElement;
    }
    return "";
  }
  function maskTextValue(node) {
    var cur = node.nodeValue;
    if (!cur || cur.indexOf("\u2022") !== -1) return null;
    if (!/\d/.test(cur)) return null;
    var out = null;
    var pref = prevTextContext(node);
    var m = BARE_NUM_RE.exec(cur);
    if (m && hasUnitSibling(node)) {
      if (FX_PREV_RE.test(pref)) return null;   // v43-9: '환율 ' + 숫자 + '원' 분리 표기
      out = m[1] + "••••••" + m[3];
    } else {
      if (FX_PREV_RE.test(pref)) return null;
      out = maskAmountString(cur);
    }
    return (out !== cur) ? out : null;
  }
  function applyNodeHide(node, on) {
    if (!node || node.nodeType !== 3) return;
    var rec = hideOrig.get(node);
    if (!on) {
      if (rec && node.nodeValue === rec.masked) node.nodeValue = rec.orig;
      if (rec) hideOrig.delete(node);
      return;
    }
    if (hideSkipNode(node)) return;
    var cur = node.nodeValue;
    if (rec && cur === rec.masked) return;
    var masked = maskTextValue(node);
    if (masked != null) {
      hideOrig.set(node, { orig: cur, masked: masked });
      if (hideTracked.indexOf(node) === -1) hideTracked.push(node);
      node.nodeValue = masked;
    } else if (rec) {
      hideOrig.delete(node);
    }
  }
  function queueHideNode(node) { hideQueue.push(node); }
  function queueHideTree(root) {
    if (!root) return;
    if (root.nodeType === 3) { queueHideNode(root); return; }
    if (root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) queueHideNode(n);
  }
  function flushHideQueue() {
    hideRaf = 0;
    var q = hideQueue; hideQueue = [];
    for (var i = 0; i < q.length; i++) applyNodeHide(q[i], true);
  }
  function scheduleHideFlush() {
    if (hideRaf) return;
    hideRaf = (window.requestAnimationFrame || setTimeout)(flushHideQueue, 60);
  }
  function maskAll() {
    if (!document.body) return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) applyNodeHide(n, true);
  }
  function restoreAll() {
    var list = hideTracked; hideTracked = [];
    for (var i = 0; i < list.length; i++) {
      var node = list[i];
      try { applyNodeHide(node, false); } catch (e) {}
    }
  }
  function applyHideState() {
    hideOn = readHide();
    document.documentElement.classList.toggle("rl-hide-amount", hideOn);
    if (hideBtnEl) {
      /* v43-7: 아이콘(SVG)은 aria-pressed로, 한글 라벨은 금액/보기로 바꾼다 */
      var hideLab = hideBtnEl.querySelector(".rl-hide-txt");
      if (hideLab) hideLab.textContent = hideOn ? "보기" : "금액";
      hideBtnEl.setAttribute("aria-pressed", hideOn ? "true" : "false");
      hideBtnEl.setAttribute("aria-label", hideOn ? "금액 가리기 끄기" : "금액 가리기");
      hideBtnEl.title = hideOn ? "금액 가리기 끄기" : "금액 가리기";
    }
    if (hideOn) maskAll(); else restoreAll();
    try { document.dispatchEvent(new CustomEvent("rl-hide-change", { detail: { on: hideOn } })); } catch (e) {}
  }
  function toggleHide() {
    writeHide(!hideOn);
    applyHideState();
  }
  function initHideAmount() {
    hideBtnEl = document.getElementById("rlHideBtn");
    if (hideBtnEl) hideBtnEl.addEventListener("click", toggleHide);
    if (window.MutationObserver && document.body) {
      hideObserver = new MutationObserver(function (muts) {
        if (!hideOn) return;
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.type === "characterData") queueHideNode(m.target);
          else if (m.type === "childList") {
            for (var j = 0; j < m.addedNodes.length; j++) queueHideTree(m.addedNodes[j]);
          }
        }
        scheduleHideFlush();
      });
      hideObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
    applyHideState();
  }
  window.RLHideAmount = {
    isOn: function () { return hideOn; },
    toggle: toggleHide,
    refresh: function () { if (hideOn) maskAll(); }
  };
  window.RLHideAmountOn = function () { return hideOn; };

  /* ---------- v41: 맨 위로 버튼 (플로팅 5탭 바 위 · 탭을 가리지 않음) ---------- */
  var topBtnEl = null;
  var topBtnLastY = 0;
  var topBtnHideT = 0;
  /* v44-60: 맨 위로 ↑ 버튼이 읽는 중인 내용(예: 파이어 은퇴 분석 `세후·건보 후 월 실수령 …원`)을 가리던 문제 수정 —
     스크롤을 내릴 때는 숨기고, 위로 스크롤할 때만 잠깐 보여 준 뒤 스크롤이 멈추고 1.6초 뒤 자동으로 숨긴다. */
  function setTopBtnShow(on) {
    if (!topBtnEl) return;
    topBtnEl.classList.toggle("is-show", !!on);
  }
  function updateTopBtn() {
    if (!topBtnEl) return;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var dy = y - topBtnLastY;
    topBtnLastY = y;
    if (y <= 360) {
      if (topBtnHideT) { clearTimeout(topBtnHideT); topBtnHideT = 0; }
      setTopBtnShow(false);
      return;
    }
    if (dy < -1) {
      setTopBtnShow(true);
      if (topBtnHideT) clearTimeout(topBtnHideT);
      topBtnHideT = setTimeout(function () { topBtnHideT = 0; setTopBtnShow(false); }, 1600);
    } else if (dy > 1) {
      if (topBtnHideT) { clearTimeout(topBtnHideT); topBtnHideT = 0; }
      setTopBtnShow(false);
    }
  }
  function initTopButton() {
    if (document.getElementById("rlTopBtn")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "rlTopBtn";
    btn.className = "rl-topbtn";
    btn.setAttribute("aria-label", "맨 위로");
    btn.innerHTML = svgIcon("i-up");
    btn.addEventListener("click", function () {
      try { window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" }); }
      catch (e) { window.scrollTo(0, 0); }
    });
    document.body.appendChild(btn);
    topBtnEl = btn;
    window.addEventListener("scroll", updateTopBtn, { passive: true });
    window.addEventListener("resize", updateTopBtn);
    updateTopBtn();
  }

  /* ---------- 초기화 ---------- */
  function init() {
    if (!document.body) return;
    if (document.getElementById(BAR_ID)) return;
    // 404 등 top-tabs 가 없는 페이지에는 붙이지 않음
    if (!document.querySelector("nav.top-tabs")) return;

    injectStyle();

    var top = buildTop();
    var subs = buildSubtabs();
    var bar = buildTabbar();
    var anchor = document.body.firstChild;
    document.body.insertBefore(top, anchor);
    if (subs) document.body.insertBefore(subs, top.nextSibling);
    document.body.appendChild(bar);
    /* v44-60: 하단 `더보기` 탭은 <a href="./more.html"> 로 이동 — 옛 더보기 드로어 시트(buildMoreSheet)는 더 이상 만들지 않는다.
       문의하기 바텀시트(RLInquiry)는 more.html 에서도 그대로 호출하므로 계속 준비해 둔다. */
    buildInquirySheet();
    initHideAmount();
    initTopButton();
    markSubtabs();
    bindPortfolioSync();
    refreshTopMeta();
    document.addEventListener("rl-topmeta", refreshTopMeta);
    // portfolio.html 내부 스크립트의 init(DOMContentLoaded) 뒤 실제 탭 상태로 한 번 더 맞춤
    document.addEventListener("DOMContentLoaded", markSubtabs);
    window.addEventListener("load", function () { markSubtabs(); refreshTopMeta(); });
    document.addEventListener("keydown", onKeyDown, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/* v44-74: 서비스워커 구버전 고착 방지 보조 —
 *   ① sw.js 를 updateViaCache:'none' 으로 다시 등록해 브라우저 HTTP 캐시에 남은 옛 sw.js 를 건너뛴다.
 *   ② 새 서비스워커가 skipWaiting + clients.claim 으로 교체되면(controllerchange) 이미 열려 있던 화면도
 *      새 HTML·nav-drawer.js·CSS 로 한 번 새로고침한다. (첫 방문에는 원래 컨트롤러가 없어 새로고침하지 않음) */
(function () {
  if (!("serviceWorker" in navigator)) return;
  try {
    var hadController = !!navigator.serviceWorker.controller;
    var reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!hadController || reloaded) return;
      reloaded = true;
      try { window.location.reload(); } catch (e) {}
    });
    var cs = document.currentScript;
    var swUrl = null;
    try { if (cs && cs.src) swUrl = new URL("sw.js", cs.src).href; } catch (e) {}
    if (swUrl) {
      var p = navigator.serviceWorker.register(swUrl, { updateViaCache: "none" });
      if (p && p.then) p.then(function (r) { try { r.update(); } catch (e) {} }).catch(function () {});
    }
  } catch (e) {}
})();
