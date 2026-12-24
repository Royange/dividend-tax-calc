/*
 * 로냥랩 PWA 설치 안내 바 (pwa-banner.js)
 * ------------------------------------------------------------
 * 첫 방문자에게 화면 하단에 1줄 설치 안내 바를 띄웁니다.
 *  - 이미 홈 화면 앱(standalone)으로 실행 중이면 표시하지 않음
 *  - × 를 누르면 localStorage(rl_pwa_banner_dismissed_v1)에 저장해 다시 뜨지 않음
 *  - Android Chrome / 삼성 인터넷 등 beforeinstallprompt 지원 환경:
 *      "앱처럼 홈 화면에 추가" + [추가] 버튼(deferredPrompt.prompt()) + [×]
 *  - iOS Safari(beforeinstallprompt 미지원):
 *      "공유 버튼(□↑) → 홈 화면에 추가" + [×]
 *  - 카톡·인스타·네이버 등 인앱 브라우저:
 *      "브라우저로 열면 홈 화면에 추가 가능" + [×]
 * 기존 접이식 안내(<details> 📱 앱처럼 홈 화면에 추가하는 법)는 그대로 둡니다.
 */
(function () {
  "use strict";

  var DISMISS_KEY = "rl_pwa_banner_dismissed_v1";
  var STYLE_ID = "rl-pwa-style";
  var BAR_ID = "rlPwaBar";

  if (window.__rlPwaBannerLoaded) return;
  window.__rlPwaBannerLoaded = true;

  var ua = navigator.userAgent || "";
  var isInApp = /KAKAOTALK|Instagram|NAVER|FBAN|FBAV/i.test(ua);
  var isIOS = /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  var deferredPrompt = null;
  var barEl = null;

  var CSS = [
    "body.rl-pwa-open{padding-bottom:calc(52px + env(safe-area-inset-bottom,0px))!important}",
    ".rl-pwa-bar{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;box-sizing:border-box;",
    "background:var(--card,#ffffff);color:var(--ink,var(--text,#111827));",
    "border-top:1px solid var(--line,var(--border,#e5e7eb));",
    "box-shadow:0 -4px 16px rgba(15,23,42,0.10);",
    "padding-bottom:env(safe-area-inset-bottom,0px);",
    "font-family:Pretendard,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;",
    "font-size:13px;line-height:1.3;animation:rlPwaIn .22s ease-out}",
    ".rl-pwa-inner{max-width:720px;margin:0 auto;display:flex;align-items:center;gap:8px;",
    "padding:6px 8px 6px 14px;box-sizing:border-box}",
    ".rl-pwa-msg{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;",
    "font-weight:700;letter-spacing:-0.01em}",
    ".rl-pwa-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;",
    "min-height:40px;min-width:40px;padding:0 14px;border-radius:10px;",
    "border:1px solid var(--accent,#2563eb);background:var(--accent,#2563eb);color:#ffffff;",
    "font:inherit;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rl-pwa-btn:active{filter:brightness(.94)}",
    ".rl-pwa-btn:focus-visible{outline:2px solid var(--accent,#2563eb);outline-offset:2px}",
    ".rl-pwa-close{width:40px;height:40px;min-height:40px;min-width:40px;padding:0;",
    "border:0;background:transparent;color:var(--muted,#5b6472);font-size:22px;line-height:1;font-weight:500}",
    ".rl-pwa-close:active{background:var(--accent-soft,#eff6ff)}",
    "@keyframes rlPwaIn{from{transform:translateY(100%);opacity:.6}to{transform:translateY(0);opacity:1}}",
    "@media (prefers-reduced-motion:reduce){.rl-pwa-bar{animation:none}}"
  ].join("");

  function isStandalone() {
    try {
      if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true;
      if (window.navigator.standalone === true) return true;
    } catch (e) {}
    return false;
  }

  function isDismissed() {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function rememberDismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch (e) {}
  }

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function textFor(mode) {
    if (mode === "ios") return "공유 버튼(□↑) → 홈 화면에 추가";
    if (mode === "inapp") return "브라우저로 열면 홈 화면에 추가 가능";
    return "앱처럼 홈 화면에 추가";
  }

  function hide() {
    if (barEl && barEl.parentNode) barEl.parentNode.removeChild(barEl);
    barEl = null;
    try {
      document.body.classList.remove("rl-pwa-open");
    } catch (e) {}
  }

  function onInstallClick() {
    var p = deferredPrompt;
    deferredPrompt = null;
    if (!p || typeof p.prompt !== "function") {
      hide();
      return;
    }
    try {
      p.prompt();
      if (p.userChoice && typeof p.userChoice.then === "function") {
        p.userChoice.then(function (choice) {
          if (choice && choice.outcome === "accepted") {
            hide();
          } else {
            rememberDismiss();
            hide();
          }
        }).catch(function () {
          hide();
        });
      } else {
        hide();
      }
    } catch (e) {
      hide();
    }
  }

  function show(mode) {
    if (barEl || isStandalone() || isDismissed()) return;
    if (!document.body) return;
    injectStyle();

    var bar = document.createElement("div");
    bar.id = BAR_ID;
    bar.className = "rl-pwa-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "홈 화면에 추가 안내");

    var inner = document.createElement("div");
    inner.className = "rl-pwa-inner";

    var msg = document.createElement("span");
    msg.className = "rl-pwa-msg";
    msg.textContent = textFor(mode);
    inner.appendChild(msg);

    if (mode === "prompt") {
      var addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "rl-pwa-btn rl-pwa-install";
      addBtn.textContent = "추가";
      addBtn.addEventListener("click", onInstallClick);
      inner.appendChild(addBtn);
    }

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "rl-pwa-btn rl-pwa-close";
    closeBtn.setAttribute("aria-label", "닫기");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", function () {
      rememberDismiss();
      hide();
    });
    inner.appendChild(closeBtn);

    bar.appendChild(inner);
    document.body.appendChild(bar);
    document.body.classList.add("rl-pwa-open");
    barEl = bar;
  }

  function init() {
    if (isStandalone() || isDismissed()) return;
    if (isInApp) {
      show("inapp");
    } else if (isIOS) {
      show("ios");
    }
    // 그 외(Android Chrome·삼성 인터넷·데스크톱 Chrome 등)는
    // beforeinstallprompt 이벤트가 오면 그때 [추가] 버튼이 있는 바로 띄웁니다.
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    if (isStandalone() || isDismissed()) return;
    if (isInApp || isIOS) return;
    e.preventDefault();
    deferredPrompt = e;
    show("prompt");
  });

  window.addEventListener("appinstalled", function () {
    rememberDismiss();
    hide();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
