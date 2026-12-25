/*
 * 로냥랩 배당 연구소 전체 메뉴 드로어 (nav-drawer.js)
 * ------------------------------------------------------------
 * 상단 브랜드 바(.rl-brand-bar) 오른쪽에 ☰ 메뉴 버튼을 붙이고, 누르면 왼쪽에서
 * 슬라이드되는 전체 메뉴 드로어를 엽니다.
 *  - ☰ 버튼은 아이콘 + '메뉴' 짧은 글자를 함께 표시해 처음 온 사용자도
 *    전체 메뉴가 있음을 바로 알 수 있게 합니다(터치 높이 40px).
 *  - 상단 .top-tabs 는 핵심 10개 탭을 가로로 슬라이드(터치 스크롤)하며,
 *    깔끔한 웜톤 알약/세그먼트 스타일을 유지합니다. 모바일에서는 오른쪽 끝 탭이
 *    반쯤 걸쳐(peek) 보여 가로 스크롤을 힌트합니다.
 *  - window.load 시 현재 페이지 탭(aria-current="page")이 가로 스크롤 컨테이너
 *    밖에 있으면 scrollIntoView({inline:'center', block:'nearest'})로 화면 안에 보정합니다.
 *  - 전체 14개 도구·가이드는 드로어에 홈 → 1. 내 자산 → 2. 세금·배당 확인 → 3. 종목·은퇴 설계
 *    → 가이드·정보 순으로 제공하고, 맨 아래 가이드·정보 묶음 끝에 공식 네이버 카페(질문·요청, 외부 링크)를 둡니다.
 *  - 닫기: 배경(딤) 클릭 · × 버튼 · ESC 키 · 메뉴 항목 클릭
 *  - 현재 페이지는 location.pathname 기준으로 강조(aria-current="page")
 *  - prefers-reduced-motion 존중, safe-area inset 반영
 *  - 기존 CSS 변수(--card, --ink, --line, --accent, --accent-soft, --muted)만 사용
 *  - 브랜드 바 로고/이름 클릭 시 /(홈 대시보드)로 이동
 *  - 헤더 로고는 96×96 경량 아이콘(icons/ronyangi-logo-96.png) 사용
 */
(function () {
  "use strict";

  if (window.__rlNavDrawerLoaded) return;
  window.__rlNavDrawerLoaded = true;

  var STYLE_ID = "rl-nav-style";
  var BRAND_ID = "rlBrandBar";
  var BTN_ID = "rlNavBtn";
  var DRAWER_ID = "rlNavDrawer";
  var BACKDROP_ID = "rlNavBackdrop";

  // 이 스크립트가 /dividend-tax-calc/nav-drawer.js 처럼 하위 경로에서 로드되어도
  // 도메인 루트(/) 페이지에서 링크·아이콘이 깨지지 않도록 스크립트 경로 기준 베이스를 쓴다.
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
  function resolveHref(h) {
    return (typeof h === "string" && h.indexOf("./") === 0) ? (BASE + h.slice(2)) : h;
  }
  var ICON_SRC = BASE + "icons/ronyangi-logo-96.png"; // 헤더용 96×96 경량 로고(원본 256px는 별도 유지)

  // 드로어 메뉴: 홈 → 1. 내 자산 → 2. 세금·배당 확인 → 3. 종목·은퇴 설계(입력 → 분석 → 설계) → 가이드·정보
  // 항목: [표시 이름, 링크, 현재 페이지 판별 파일명, "ext" | "", (선택) 짧은 설명]
  var SECTIONS = [
    {
      title: "",
      items: [
        ["홈", "/", "home.html"]
      ]
    },
    {
      title: "1. 내 자산",
      items: [
        ["내 포트폴리오", "./portfolio.html", "portfolio.html", "", "1회 입력 · 전 탭 연동"]
      ]
    },
    {
      title: "2. 세금·배당 확인",
      items: [
        ["세금·건보료", "./", "index.html"],
        ["배당 캘린더", "./calendar.html", "calendar.html"]
      ]
    },
    {
      title: "3. 종목·은퇴 설계",
      items: [
        ["ETF 랭킹", "./ranking.html", "ranking.html"],
        ["종목 비교", "./compare.html", "compare.html"],
        ["백테스트", "./backtest.html", "backtest.html"],
        ["계좌 배분", "./allocate.html", "allocate.html"],
        ["목표 월배당", "./goal.html", "goal.html"],
        ["파이어", "./fire.html", "fire.html"]
      ]
    },
    {
      title: "가이드·정보",
      compact: true,
      items: [
        ["가이드", "./guide.html", "guide.html"],
        ["사례집", "./cases.html", "cases.html"],
        ["소개", "./about.html", "about.html"],
        ["개인정보", "./privacy.html", "privacy.html"],
        ["네이버 카페 (질문·요청)", "https://cafe.naver.com/ronyanglab", "cafe", "ext"]
      ]
    }
  ];

  var CSS = [
    "/* 상단 브랜드 헤더 */",
    ".rl-brand-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;",
    "height:44px;min-height:44px;margin:0 0 8px;padding:0;min-width:0;max-width:100%;box-sizing:border-box}",
    ".rl-brand-home{display:inline-flex;align-items:center;gap:8px;flex:0 1 auto;min-width:0;",
    "min-height:44px;overflow:hidden;text-decoration:none;color:var(--ink,#2d241e);",
    "border-radius:10px;-webkit-tap-highlight-color:transparent}",
    ".rl-brand-home:active{opacity:.72}",
    ".rl-brand-home:focus-visible{outline:2px solid var(--accent,#c86d3b);outline-offset:2px}",
    ".rl-brand-logo{width:32px;height:32px;flex:0 0 auto;display:block;box-sizing:border-box;",
    "border-radius:50%;border:1px solid var(--line,#e8dfd1);object-fit:cover;",
    "background:var(--card,#fffdfa)}",
    ".rl-brand-name{min-width:0;overflow:hidden;text-overflow:ellipsis;",
    "font-size:16px;font-weight:800;letter-spacing:-0.02em;line-height:1.2;",
    "color:var(--ink,#2d241e);white-space:nowrap}",
    ".rl-brand-sub{font-size:11px;font-weight:600;letter-spacing:0.01em;line-height:1.2;",
    "color:var(--muted,#74665b);white-space:nowrap}",
    ".rl-brand-right{display:flex;align-items:center;gap:8px;flex:0 0 auto}",
    ".rl-brand-tag{flex:0 0 auto;font-size:11.5px;font-weight:600;letter-spacing:-0.01em;line-height:1.2;",
    "color:var(--muted,#74665b);white-space:nowrap}",
    "@media (max-width:640px){.rl-brand-sub{display:none}}",
    "@media (max-width:520px){.rl-brand-tag{display:none}}",
    "/* ☰ 메뉴 버튼 (아이콘 + 짧은 글자) */",
    ".rl-nav-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:5px;",
    "height:40px;min-height:40px;padding:0 12px;margin:0;box-sizing:border-box;",
    "border:1px solid var(--line,#e8dfd1);border-radius:12px;background:var(--card,#fffdfa);",
    "color:var(--ink,#2d241e);font:inherit;font-size:13px;line-height:1;font-weight:800;",
    "letter-spacing:-0.02em;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;",
    "transition:background-color .15s ease,transform .12s ease}",
    ".rl-nav-btn-icon{display:inline-block;font-size:17px;line-height:1;font-weight:700}",
    ".rl-nav-btn-label{display:inline-block;line-height:1}",
    ".rl-nav-btn:active{transform:scale(.96);background:var(--accent-soft,#faece2)}",
    ".rl-nav-btn:focus-visible{outline:2px solid var(--accent,#c86d3b);outline-offset:2px}",
    "/* 핵심 10개 상단 탭 — 가로 슬라이드(터치 스크롤) 세그먼트형 */",
    ".rl-tabs-shell{display:block;margin:0 0 14px;min-width:0;max-width:100%;box-sizing:border-box}",
    ".rl-tabs-shell>.top-tabs{display:flex;gap:6px;margin:0;padding:0;overflow-x:auto;",
    "overflow-y:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;",
    "touch-action:pan-x pan-y;scrollbar-width:none}",
    ".rl-tabs-shell>.top-tabs::-webkit-scrollbar{display:none}",
    ".rl-tabs-shell>.top-tabs a{flex:0 0 auto;display:inline-flex;align-items:center;",
    "justify-content:center;min-height:40px;padding:0 12px;",
    "border:1px solid var(--line,#e8dfd1);border-radius:12px;",
    "background:var(--card,#fffdfa);color:var(--muted,#74665b);",
    "font-size:12.5px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;",
    "text-align:center;white-space:nowrap;text-decoration:none;-webkit-tap-highlight-color:transparent}",
    ".rl-tabs-shell>.top-tabs a:active{transform:scale(.98)}",
    ".rl-tabs-shell>.top-tabs a:focus-visible{outline:2px solid var(--accent,#c86d3b);outline-offset:-2px}",
    ".rl-tabs-shell>.top-tabs a[aria-current=\"page\"]{",
    "background:var(--accent-ink,#a8501f);border-color:var(--accent-ink,#a8501f);color:var(--on-accent,#fffdfa)}",
    "@media (prefers-color-scheme:dark){",
    ".rl-tabs-shell>.top-tabs a[aria-current=\"page\"]{color:#1c1714}}",
    "@media (max-width:374px){.rl-tabs-shell>.top-tabs a{font-size:12px;padding:0 10px;border-radius:10px}}",
    "/* 드로어 배경 */",
    ".rl-nav-backdrop{position:fixed;inset:0;z-index:2147483100;background:rgba(45,36,30,0.48);",
    "opacity:0;visibility:hidden;transition:opacity .22s ease,visibility 0s linear .22s;",
    "-webkit-tap-highlight-color:transparent}",
    ".rl-nav-backdrop.is-open{opacity:1;visibility:visible;transition:opacity .22s ease}",
    "/* 드로어 패널 */",
    ".rl-nav-drawer{position:fixed;top:0;bottom:0;left:0;z-index:2147483101;",
    "display:flex;flex-direction:column;width:min(82vw,320px);max-width:calc(100vw - 48px);",
    "box-sizing:border-box;background:var(--card,#fffdfa);color:var(--ink,#2d241e);",
    "border-right:1px solid var(--line,#e8dfd1);box-shadow:12px 0 40px rgba(45,36,30,0.24);",
    "transform:translateX(-100%);visibility:hidden;outline:none;",
    "transition:transform .24s cubic-bezier(.2,.8,.2,1),visibility 0s linear .24s;",
    "font-family:Pretendard,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif}",
    ".rl-nav-drawer.is-open{transform:translateX(0);visibility:visible;",
    "transition:transform .24s cubic-bezier(.2,.8,.2,1)}",
    ".rl-nav-head{display:flex;align-items:center;justify-content:space-between;gap:8px;",
    "padding:calc(8px + env(safe-area-inset-top,0px)) 10px 6px 18px;",
    "border-bottom:1px solid var(--line,#e8dfd1)}",
    ".rl-nav-brand{display:inline-flex;align-items:center;gap:8px;min-width:0;",
    "font-size:17px;font-weight:800;letter-spacing:-0.02em;",
    "color:var(--ink,#2d241e);line-height:1.3}",
    ".rl-nav-brand-logo{width:28px;height:28px;flex:0 0 auto;display:block;box-sizing:border-box;",
    "border-radius:50%;border:1px solid var(--line,#e8dfd1);object-fit:cover;",
    "background:var(--card,#fffdfa)}",
    ".rl-nav-close{display:inline-flex;align-items:center;justify-content:center;",
    "width:40px;height:40px;min-width:40px;min-height:40px;padding:0;margin:0;",
    "border:0;border-radius:10px;background:transparent;color:var(--muted,#74665b);",
    "font:inherit;font-size:24px;line-height:1;font-weight:500;cursor:pointer;",
    "-webkit-tap-highlight-color:transparent}",
    ".rl-nav-close:active{background:var(--accent-soft,#faece2)}",
    ".rl-nav-close:focus-visible{outline:2px solid var(--accent,#c86d3b);outline-offset:2px}",
    "/* 메뉴 목록 */",
    ".rl-nav-body{flex:1 1 auto;overflow-y:auto;-webkit-overflow-scrolling:touch;",
    "padding:4px 10px 6px;box-sizing:border-box}",
    ".rl-nav-sec{margin:8px 10px 3px;font-size:11.5px;font-weight:800;letter-spacing:0.01em;",
    "color:var(--accent-ink,#a8501f);line-height:1.3}",
    ".rl-nav-sec.rl-nav-sec-compact{margin-top:10px;padding-top:8px;",
    "border-top:1px solid var(--line,#e8dfd1);font-size:11px;font-weight:700;",
    "letter-spacing:0.02em;color:var(--muted,#74665b)}",
    ".rl-nav-link{display:flex;align-items:center;min-height:40px;padding:0 12px;",
    "border-radius:10px;color:var(--ink,#2d241e);font-size:14px;font-weight:600;",
    "line-height:1.3;text-decoration:none;-webkit-tap-highlight-color:transparent}",
    ".rl-nav-link+.rl-nav-link{margin-top:0}",
    ".rl-nav-link-sub{margin-left:auto;padding-left:8px;font-size:11px;font-weight:600;",
    "letter-spacing:-0.01em;color:var(--muted,#74665b);white-space:nowrap}",
    "@media (max-width:339px){.rl-nav-link-sub{display:none}}",
    ".rl-nav-link.rl-nav-link-compact{min-height:40px;font-size:13px;font-weight:600;",
    "color:var(--muted,#74665b)}",
    ".rl-nav-link:active{background:var(--accent-soft,#faece2)}",
    ".rl-nav-link:focus-visible{outline:2px solid var(--accent,#c86d3b);outline-offset:-2px}",
    ".rl-nav-link[aria-current=\"page\"],.rl-nav-link.is-current{",
    "background:var(--accent-soft,#faece2);color:var(--accent-ink,#a8501f);font-weight:800}",
    ".rl-nav-link.rl-nav-home{font-weight:800}",
    ".rl-nav-link.rl-nav-ext::after{content:\"↗\";margin-left:6px;font-size:12px;",
    "font-weight:700;color:var(--muted,#74665b)}",
    "/* 하단 PWA 버튼 */",
    ".rl-nav-foot{flex:0 0 auto;padding:8px 14px calc(10px + env(safe-area-inset-bottom,0px));",
    "border-top:1px solid var(--line,#e8dfd1);box-sizing:border-box}",
    ".rl-nav-pwa{display:flex;align-items:center;justify-content:center;width:100%;",
    "min-height:40px;padding:0 12px;margin:0;box-sizing:border-box;",
    "border:1px solid var(--line,#e8dfd1);border-radius:10px;background:transparent;",
    "color:var(--accent-ink,#a8501f);font:inherit;font-size:13px;font-weight:700;",
    "cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rl-nav-pwa:active{background:var(--accent-soft,#faece2)}",
    ".rl-nav-pwa:focus-visible{outline:2px solid var(--accent,#c86d3b);outline-offset:2px}",
    "html.rl-nav-open,html.rl-nav-open body{overflow:hidden}",
    "@media (prefers-reduced-motion:reduce){",
    ".rl-nav-btn,.rl-nav-backdrop,.rl-nav-drawer,.rl-nav-backdrop.is-open,.rl-nav-drawer.is-open{",
    "transition:none}}"
  ].join("");

  var btnEl = null;
  var drawerEl = null;
  var backdropEl = null;
  var closeBtnEl = null;
  var isOpen = false;
  var lastFocus = null;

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
    } catch (e) {
      return false;
    }
  }

  function currentFile() {
    var p = (window.location.pathname || "").split("?")[0].split("#")[0].toLowerCase();
    var seg = p.substring(p.lastIndexOf("/") + 1);
    if (!seg || seg.indexOf(".") === -1) {
      // 도메인 루트(/)는 home.html 대시보드를 그대로 보여 주므로 '홈'을 현재 페이지로 표시
      return p === "/" ? "home.html" : "index.html";
    }
    return seg;
  }

  function buildDrawer() {
    var backdrop = document.createElement("div");
    backdrop.id = BACKDROP_ID;
    backdrop.className = "rl-nav-backdrop";
    backdrop.setAttribute("aria-hidden", "true");
    backdrop.addEventListener("click", close);
    document.body.appendChild(backdrop);

    var drawer = document.createElement("aside");
    drawer.id = DRAWER_ID;
    drawer.className = "rl-nav-drawer";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-label", "로냥랩 배당 연구소 전체 메뉴");
    drawer.setAttribute("aria-hidden", "true");
    drawer.setAttribute("tabindex", "-1");

    var head = document.createElement("div");
    head.className = "rl-nav-head";

    var brand = document.createElement("span");
    brand.className = "rl-nav-brand";
    var brandLogo = document.createElement("img");
    brandLogo.className = "rl-nav-brand-logo";
    brandLogo.src = ICON_SRC;
    brandLogo.alt = "";
    brandLogo.width = 28;
    brandLogo.height = 28;
    brand.appendChild(brandLogo);
    var brandName = document.createElement("span");
    brandName.className = "rl-nav-brand-name";
    brandName.textContent = "로냥랩 배당 연구소";
    brand.appendChild(brandName);
    head.appendChild(brand);

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "rl-nav-close";
    closeBtn.setAttribute("aria-label", "메뉴 닫기");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", close);
    head.appendChild(closeBtn);
    drawer.appendChild(head);

    var body = document.createElement("nav");
    body.className = "rl-nav-body";
    body.setAttribute("aria-label", "전체 카테고리 메뉴");

    var cur = currentFile();
    for (var s = 0; s < SECTIONS.length; s++) {
      var isCompact = !!SECTIONS[s].compact;
      if (SECTIONS[s].title) {
        var sec = document.createElement("div");
        sec.className = "rl-nav-sec" + (isCompact ? " rl-nav-sec-compact" : "");
        sec.textContent = SECTIONS[s].title;
        body.appendChild(sec);
      }

      for (var i = 0; i < SECTIONS[s].items.length; i++) {
        var item = SECTIONS[s].items[i];
        var a = document.createElement("a");
        a.className = "rl-nav-link" + (item[2] === "home.html" ? " rl-nav-home" : "") +
          (isCompact ? " rl-nav-link-compact" : "");
        a.href = resolveHref(item[1]);
        a.textContent = item[0];
        if (item[4]) {
          var sub = document.createElement("span");
          sub.className = "rl-nav-link-sub";
          sub.textContent = item[4];
          a.appendChild(sub);
        }
        a.setAttribute("data-file", item[2]);
        if (item[3] === "ext") {
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.classList.add("rl-nav-ext");
          a.setAttribute("aria-label", item[0] + " (새 창)");
        }
        if (item[2] === cur) {
          a.setAttribute("aria-current", "page");
          a.classList.add("is-current");
        }
        a.addEventListener("click", function () {
          // 이동 자체는 링크가 처리하고, 드로어 상태만 정리
          close(false);
        });
        body.appendChild(a);
      }
    }
    drawer.appendChild(body);

    var foot = document.createElement("div");
    foot.className = "rl-nav-foot";
    var pwaBtn = document.createElement("button");
    pwaBtn.type = "button";
    pwaBtn.className = "rl-nav-pwa";
    pwaBtn.textContent = "앱처럼 홈 화면에 추가";
    pwaBtn.addEventListener("click", onPwaClick);
    foot.appendChild(pwaBtn);
    drawer.appendChild(foot);

    document.body.appendChild(drawer);

    return { backdrop: backdrop, drawer: drawer, closeBtn: closeBtn };
  }

  function onPwaClick() {
    close(false);
    // 1) pwa-banner.js 하단 바가 있으면 그 안내/설치 버튼을 활용
    var barBtn = document.querySelector(
      "#rlPwaBar .rl-pwa-help, #rlPwaBar .rl-pwa-msg.is-tap, #rlPwaBar .rl-pwa-install"
    );
    if (barBtn) {
      try { barBtn.click(); return; } catch (e) {}
    }
    // 2) 기존 접이식 안내(<details> 📱 앱처럼 홈 화면에 추가하는 법) 펼치기
    var dets = document.querySelectorAll("details");
    for (var i = 0; i < dets.length; i++) {
      var summary = dets[i].querySelector("summary");
      if (summary && /홈 화면에 추가/.test(summary.textContent || "")) {
        dets[i].open = true;
        try {
          dets[i].scrollIntoView({
            behavior: prefersReducedMotion() ? "auto" : "smooth",
            block: "center"
          });
        } catch (e) {
          try { dets[i].scrollIntoView(); } catch (e2) {}
        }
        return;
      }
    }
  }

  function focusables() {
    if (!drawerEl) return [];
    var list = drawerEl.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])');
    var out = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].offsetParent !== null) out.push(list[i]);
    }
    return out;
  }

  function open() {
    if (isOpen || !drawerEl) return;
    isOpen = true;
    lastFocus = document.activeElement;
    drawerEl.classList.add("is-open");
    backdropEl.classList.add("is-open");
    drawerEl.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("rl-nav-open");
    if (btnEl) btnEl.setAttribute("aria-expanded", "true");
    try {
      closeBtnEl.focus({ preventScroll: true });
    } catch (e) {
      try { closeBtnEl.focus(); } catch (e2) {}
    }
  }

  function close(restoreFocus) {
    if (!isOpen) return;
    isOpen = false;
    drawerEl.classList.remove("is-open");
    backdropEl.classList.remove("is-open");
    drawerEl.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("rl-nav-open");
    if (btnEl) btnEl.setAttribute("aria-expanded", "false");
    if (restoreFocus !== false) {
      var target = lastFocus && lastFocus.focus ? lastFocus : btnEl;
      try { target.focus({ preventScroll: true }); } catch (e) {
        try { target.focus(); } catch (e2) {}
      }
    }
  }

  function onKeyDown(e) {
    if (!isOpen) return;
    if (e.key === "Escape" || e.key === "Esc") {
      e.preventDefault();
      close(true);
      return;
    }
    if (e.key === "Tab") {
      var f = focusables();
      if (!f.length) return;
      var first = f[0];
      var last = f[f.length - 1];
      var active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !drawerEl.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  function buildBrandBar() {
    var bar = document.createElement("header");
    bar.id = BRAND_ID;
    bar.className = "rl-brand-bar";

    var home = document.createElement("a");
    home.className = "rl-brand-home";
    home.href = "/";
    home.setAttribute("aria-label", "로냥랩 배당 연구소 홈으로");

    var logo = document.createElement("img");
    logo.className = "rl-brand-logo";
    logo.src = ICON_SRC;
    logo.alt = "";
    logo.width = 32;
    logo.height = 32;
    logo.decoding = "async";
    home.appendChild(logo);

    var name = document.createElement("span");
    name.className = "rl-brand-name";
    name.textContent = "로냥랩 배당 연구소";
    home.appendChild(name);

    var sub = document.createElement("span");
    sub.className = "rl-brand-sub";
    sub.textContent = "RonyangLab";
    home.appendChild(sub);
    bar.appendChild(home);

    var right = document.createElement("div");
    right.className = "rl-brand-right";
    var tag = document.createElement("span");
    tag.className = "rl-brand-tag";
    tag.textContent = "무료 배당·세금 계산기";
    right.appendChild(tag);
    bar.appendChild(right);

    return bar;
  }

  function init() {
    if (!document.body) return;
    var nav = document.querySelector("nav.top-tabs");
    if (!nav || !nav.parentNode) return;
    if (document.getElementById(BTN_ID)) return;

    injectStyle();

    var bar = document.getElementById(BRAND_ID);
    if (!bar) {
      bar = buildBrandBar();
      nav.parentNode.insertBefore(bar, nav);
    }
    var right = bar.querySelector(".rl-brand-right");

    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = BTN_ID;
    btn.className = "rl-nav-btn";
    btn.setAttribute("aria-label", "전체 메뉴");
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-controls", DRAWER_ID);
    btn.setAttribute("aria-expanded", "false");
    var btnIcon = document.createElement("span");
    btnIcon.className = "rl-nav-btn-icon";
    btnIcon.setAttribute("aria-hidden", "true");
    btnIcon.textContent = "☰";
    var btnLabel = document.createElement("span");
    btnLabel.className = "rl-nav-btn-label";
    btnLabel.textContent = "메뉴";
    btn.appendChild(btnIcon);
    btn.appendChild(btnLabel);
    btn.addEventListener("click", function () {
      if (isOpen) close(true);
      else open();
    });
    btnEl = btn;
    if (right) right.appendChild(btn);
    else bar.appendChild(btn);

    var shell = document.createElement("div");
    shell.className = "rl-tabs-shell";
    nav.parentNode.insertBefore(shell, nav);
    shell.appendChild(nav);

    var parts = buildDrawer();
    backdropEl = parts.backdrop;
    drawerEl = parts.drawer;
    closeBtnEl = parts.closeBtn;

    document.addEventListener("keydown", onKeyDown, true);

    if (document.readyState === "complete") revealActiveTab();
    else window.addEventListener("load", revealActiveTab);
  }

  // 현재 페이지 탭이 가로 스크롤 컨테이너 밖에 있으면 가운데로 부드럽게 보정
  function revealActiveTab() {
    try {
      var nav = document.querySelector(".rl-tabs-shell > nav.top-tabs, nav.top-tabs");
      if (!nav) return;
      var cur = nav.querySelector('a[aria-current="page"]');
      if (!cur) return;
      cur.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        inline: "center",
        block: "nearest"
      });
    } catch (e) {
      try {
        var cur2 = document.querySelector('nav.top-tabs a[aria-current="page"]');
        if (cur2) cur2.scrollIntoView();
      } catch (e2) {}
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
