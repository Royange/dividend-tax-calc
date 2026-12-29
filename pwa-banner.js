/*
 * 로냥랩 배당 연구소 PWA 설치 도우미 (pwa-banner.js) — v37
 * ------------------------------------------------------------
 * v37 부터 하단 고정 5탭 바가 생기면서, 기존의 하단 1줄 설치 안내 바(#rlPwaBar)는
 * '더보기' 바텀 시트 안의 [앱처럼 홈 화면에 추가] 버튼으로 통합했습니다.
 * 이 스크립트는 그 버튼이 부르는 window.RLPwa.install() 과 설치 안내 모달을 담당합니다.
 *  - 이미 홈 화면 앱(standalone)으로 실행 중이면 짧은 토스트만 표시
 *  - Android Chrome 등 beforeinstallprompt 를 보내는 환경: 저장해 둔 프롬프트 실행
 *  - 그 밖의 브라우저(삼성 인터넷·iOS Safari·인앱 브라우저·데스크톱): 단계별 안내 모달
 *      + 인앱 브라우저면 '주소 복사' 버튼 제공
 *  - 기존 접이식 안내(<details> 📱 앱처럼 홈 화면에 추가하는 법)는 그대로 둡니다.
 */
(function () {
  "use strict";

  var MODAL_ID = "rlPwaModal";
  var STYLE_ID = "rl-pwa-style";

  if (window.__rlPwaBannerLoaded) return;
  window.__rlPwaBannerLoaded = true;

  var ua = navigator.userAgent || "";
  var isInApp = /KAKAOTALK|Instagram|NAVER|FBAN|FBAV/i.test(ua);
  var isIOS = /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  var deferredPrompt = null;
  try { if (window.__rlDeferredPrompt && typeof window.__rlDeferredPrompt.prompt === "function") deferredPrompt = window.__rlDeferredPrompt; } catch (e0) {}
  var modalEl = null;

  var CSS = [
    ".rl-pwa-backdrop{position:fixed;inset:0;z-index:2147483001;background:rgba(18,25,22,0.48);",
    "display:flex;align-items:flex-end;justify-content:center;padding:12px;",
    "padding-bottom:calc(12px + env(safe-area-inset-bottom,0px));box-sizing:border-box;",
    "font-family:\"Pretendard Variable\",Pretendard,-apple-system,BlinkMacSystemFont,\"Apple SD Gothic Neo\",\"Noto Sans KR\",\"Malgun Gothic\",\"Segoe UI\",sans-serif}",
    ".rl-pwa-sheet{width:100%;max-width:460px;background:var(--card,#FFFFFF);",
    "color:var(--ink,var(--text,#121916));border-radius:16px;",
    "border:1px solid var(--line,var(--border,#E1E7E4));",
    "box-shadow:0 16px 40px rgba(18,25,22,0.22);padding:18px 18px 16px;box-sizing:border-box;",
    "animation:rlPwaIn .18s ease-out}",
    ".rl-pwa-sheet h3{margin:0 0 12px;font-size:16px;line-height:1.35;font-weight:800}",
    ".rl-pwa-steps{margin:0 0 14px;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px;",
    "font-size:13.5px;line-height:1.45}",
    ".rl-pwa-steps li{background:var(--accent-soft,#EBF2EE);border-radius:10px;padding:9px 11px}",
    ".rl-pwa-steps b{display:block;font-size:12.5px;color:var(--accent-ink,#163A2B);margin-bottom:2px}",
    ".rl-pwa-sheet-actions{display:flex;gap:8px}",
    ".rl-pwa-sheet-actions .rl-pwa-btn{flex:1 1 0;min-height:44px}",
    ".rl-pwa-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;",
    "min-height:40px;min-width:40px;padding:0 14px;border-radius:10px;",
    "border:1px solid var(--accent-ink,#163A2B);background:var(--accent-ink,#163A2B);color:var(--on-accent,#FFFFFF);",
    "font:inherit;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rl-pwa-btn:active{filter:brightness(.94)}",
    ".rl-pwa-btn:focus-visible{outline:2px solid var(--accent,#1C4836);outline-offset:2px}",
    ".rl-pwa-btn.rl-pwa-secondary{background:transparent;color:var(--ink,var(--text,#121916));",
    "border-color:var(--line,var(--border,#E1E7E4))}",
    "@keyframes rlPwaIn{from{transform:translateY(100%);opacity:.6}to{transform:translateY(0);opacity:1}}",
    "@media (prefers-reduced-motion:reduce){.rl-pwa-sheet{animation:none}}",
    "/* 설치 완료 토스트 */",
    ".rl-pwa-toast{position:fixed;left:50%;bottom:calc(62px + env(safe-area-inset-bottom,0px) + 18px);",
    "transform:translateX(-50%);z-index:2147483002;max-width:calc(100% - 32px);",
    "background:rgba(18,25,22,.92);color:#FFFFFF;border-radius:999px;padding:9px 16px;",
    "font-size:12.5px;font-weight:700;letter-spacing:-.01em;line-height:1.3;text-align:center;",
    "box-shadow:0 8px 22px rgba(18,25,22,.26);animation:rlPwaIn .18s ease-out}",
    "@media (min-width:768px){.rl-pwa-toast{bottom:96px}}"
  ].join("");

  function isStandalone() {
    try {
      if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true;
      if (window.navigator.standalone === true) return true;
    } catch (e) {}
    return false;
  }

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function showToast(msg) {
    injectStyle();
    var old = document.querySelector(".rl-pwa-toast");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var t = document.createElement("div");
    t.className = "rl-pwa-toast";
    t.setAttribute("role", "status");
    t.textContent = msg;
    document.body.appendChild(t);
    window.setTimeout(function () {
      if (t.parentNode) t.parentNode.removeChild(t);
    }, 2200);
  }

  function closeModal() {
    if (!modalEl) return;
    if (modalEl.parentNode) modalEl.parentNode.removeChild(modalEl);
    modalEl = null;
    /* v44-53: 뒤로가기로 닫았으면 RLBackStack 이 이미 레이어를 뺐으므로 no-op */
    if (window.RLBackStack) window.RLBackStack.close("pwaGuide");
  }

  function copyCurrentUrl(btn) {
    var url = window.location.href;
    function done(ok) {
      btn.textContent = ok ? "복사했어요!" : "직접 복사해 주세요";
      setTimeout(function () {
        if (btn && btn.parentNode) btn.textContent = "주소 복사";
      }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { done(true); }).catch(function () { fallbackCopy(); });
      return;
    }
    fallbackCopy();
    function fallbackCopy() {
      try {
        var ta = document.createElement("textarea");
        ta.value = url;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        done(ok);
      } catch (e) {
        done(false);
      }
    }
  }

  function openGuideModal() {
    if (modalEl) return;
    injectStyle();

    var backdrop = document.createElement("div");
    backdrop.id = MODAL_ID;
    backdrop.className = "rl-pwa-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "앱처럼 홈 화면에 추가하는 법");
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeModal();
    });

    var sheet = document.createElement("div");
    sheet.className = "rl-pwa-sheet";

    var title = document.createElement("h3");
    title.textContent = "앱처럼 홈 화면에 추가하는 법";
    sheet.appendChild(title);

    var list = document.createElement("ul");
    list.className = "rl-pwa-steps";

    var items = isInApp
      ? [
          ["1. 먼저 외부 브라우저로 열기", "오른쪽 아래/위 메뉴(⋮ 또는 ⋯) → ‘다른 브라우저로 열기’ (안드로이드는 크롬·삼성인터넷, 아이폰은 사파리)"],
          ["2. 홈 화면에 추가", "안드로이드: 메뉴(⋮) → ‘홈 화면에 추가’ 또는 ‘앱 설치’ / 아이폰: 공유(□↑) → ‘홈 화면에 추가’"]
        ]
      : isIOS
      ? [
          ["아이폰 사파리(Safari)", "아래 가운데 공유 버튼(□↑)을 누르고 ‘홈 화면에 추가’ → 오른쪽 위 ‘추가’를 누르면 끝이에요."],
          ["주의", "카카오톡·인스타 안에서는 바로 추가가 안 되니 꼭 사파리로 열어 주세요."]
        ]
      : [
          ["크롬(안드로이드)", "오른쪽 위 메뉴(⋮) → ‘홈 화면에 추가’ 또는 ‘앱 설치’를 누르면 끝이에요."],
          ["삼성 인터넷", "오른쪽 아래 메뉴(≡) → ‘현재 페이지 추가’ → ‘홈 화면’을 눌러 주세요."],
          ["아이폰(사파리)", "아래 공유 버튼(□↑) → ‘홈 화면에 추가’를 눌러 주세요."]
        ];

    for (var i = 0; i < items.length; i++) {
      var li = document.createElement("li");
      var b = document.createElement("b");
      b.textContent = items[i][0];
      li.appendChild(b);
      li.appendChild(document.createTextNode(items[i][1]));
      list.appendChild(li);
    }
    sheet.appendChild(list);

    var actions = document.createElement("div");
    actions.className = "rl-pwa-sheet-actions";

    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "rl-pwa-btn";
    copyBtn.textContent = "주소 복사";
    copyBtn.addEventListener("click", function () { copyCurrentUrl(copyBtn); });
    actions.appendChild(copyBtn);

    var okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.className = "rl-pwa-btn rl-pwa-secondary";
    okBtn.textContent = "닫기";
    okBtn.addEventListener("click", closeModal);
    actions.appendChild(okBtn);

    sheet.appendChild(actions);
    backdrop.appendChild(sheet);
    document.body.appendChild(backdrop);
    modalEl = backdrop;
    /* v44-53: 뒤로가기 = 설치 안내 모달만 닫기 (페이지 이탈 X) */
    if (window.RLBackStack) window.RLBackStack.push("pwaGuide", function () { closeModal(); });
  }

  /* v38: head 인라인 스크립트가 가장 먼저 잡아 둔 window.__rlDeferredPrompt 도 함께 확인 */
  function getDeferredPrompt() {
    var g = null;
    try { g = window.__rlDeferredPrompt; } catch (e) { g = null; }
    if (g && typeof g.prompt === "function") return g;
    if (deferredPrompt && typeof deferredPrompt.prompt === "function") return deferredPrompt;
    return null;
  }
  function clearDeferredPrompt() {
    deferredPrompt = null;
    try { window.__rlDeferredPrompt = null; } catch (e) {}
  }

  function install() {
    if (isStandalone()) {
      showToast("이미 앱처럼 설치되어 있어요");
      return;
    }
    var p = getDeferredPrompt();
    if (p) {
      clearDeferredPrompt();
      try {
        var res = p.prompt();
        if (p.userChoice && typeof p.userChoice.then === "function") {
          p.userChoice.then(function (choice) {
            if (choice && choice.outcome === "accepted") showToast("홈 화면에 추가되었어요");
          }).catch(function () {});
        } else if (res && typeof res.then === "function") {
          res.then(function (choice) {
            if (choice && choice.outcome === "accepted") showToast("홈 화면에 추가되었어요");
          }).catch(function () {});
        }
      } catch (e) {
        openGuideModal();
      }
      return;
    }
    openGuideModal();
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    if (isStandalone()) return;
    e.preventDefault();
    deferredPrompt = e;
    try { window.__rlDeferredPrompt = e; } catch (err) {}
  });
  window.addEventListener("appinstalled", clearDeferredPrompt);

  window.RLPwa = {
    install: install,
    openGuide: openGuideModal,
    isStandalone: isStandalone,
    hasDeferredPrompt: function () { return !!getDeferredPrompt(); }
  };

  document.addEventListener("keydown", function (e) {
    if (modalEl && (e.key === "Escape" || e.key === "Esc")) closeModal();
  });
})();
