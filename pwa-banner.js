/*
 * 로냥랩 배당 연구소 PWA 설치 안내 바 (pwa-banner.js)
 * ------------------------------------------------------------
 * 첫 방문자에게 화면 하단에 1줄 설치 안내 바를 띄웁니다.
 *  - 이미 홈 화면 앱(standalone)으로 실행 중이면 표시하지 않음
 *  - × 를 누르면 localStorage(rl_pwa_banner_dismissed_v1)에 저장해 다시 뜨지 않음
 *  - Android Chrome 등 beforeinstallprompt 지원 환경:
 *      "앱처럼 사용가능 · 홈 화면에 추가" + [추가] 버튼(deferredPrompt.prompt()) + [×]
 *  - beforeinstallprompt를 보내지 않는 Android 브라우저(삼성 인터넷 등)·데스크톱:
 *      1.2초 뒤에도 이벤트가 없으면 fallback 바로 표시
 *      "앱처럼 사용가능 · 홈 화면에 추가" + [방법] 버튼(안내 모달) + [×]
 *      (이후 beforeinstallprompt가 늦게 오면 기존 바를 [추가] 버튼 바로 교체)
 *  - iOS Safari(beforeinstallprompt 미지원):
 *      "앱처럼 사용가능 · 홈 화면에 추가" + [방법] 버튼(안내 모달) + [×]
 *  - 카톡·인스타·네이버 등 인앱 브라우저:
 *      "앱처럼 사용가능 · 브라우저로 열기" + [방법] 버튼(안내 모달 + 주소 복사) + [×]
 *  - 문구 자체를 눌러도 방법 모달이 열립니다(prompt 모드 제외 시).
 * 기존 접이식 안내(<details> 📱 앱처럼 홈 화면에 추가하는 법)는 그대로 둡니다.
 */
(function () {
  "use strict";

  var DISMISS_KEY = "rl_pwa_banner_dismissed_v1";
  var STYLE_ID = "rl-pwa-style";
  var BAR_ID = "rlPwaBar";
  var MODAL_ID = "rlPwaModal";

  if (window.__rlPwaBannerLoaded) return;
  window.__rlPwaBannerLoaded = true;

  var ua = navigator.userAgent || "";
  var isInApp = /KAKAOTALK|Instagram|NAVER|FBAN|FBAV/i.test(ua);
  var isIOS = /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  var deferredPrompt = null;
  var barEl = null;
  var currentMode = null;
  var modalEl = null;

  var CSS = [
    "body.rl-pwa-open{padding-bottom:calc(52px + env(safe-area-inset-bottom,0px))!important}",
    ".rl-pwa-bar{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;box-sizing:border-box;",
    "background:var(--card,#fffdfa);color:var(--ink,var(--text,#2d241e));",
    "border-top:1px solid var(--line,var(--border,#e8dfd1));",
    "box-shadow:0 -4px 16px rgba(45,36,30,0.10);",
    "padding-bottom:env(safe-area-inset-bottom,0px);",
    "font-family:Pretendard,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;",
    "font-size:13px;line-height:1.3;animation:rlPwaIn .22s ease-out}",
    ".rl-pwa-inner{max-width:720px;margin:0 auto;display:flex;align-items:center;gap:8px;",
    "padding:6px 8px 6px 14px;box-sizing:border-box}",
    ".rl-pwa-msg{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;",
    "font-weight:700;letter-spacing:-0.01em;background:transparent;border:0;padding:0;margin:0;",
    "color:inherit;font-family:inherit;font-size:inherit;text-align:left}",
    ".rl-pwa-msg.is-tap{cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rl-pwa-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;",
    "min-height:40px;min-width:40px;padding:0 14px;border-radius:10px;",
    "border:1px solid var(--accent-ink,#a8501f);background:var(--accent-ink,#a8501f);color:var(--on-accent,#fffdfa);",
    "font:inherit;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rl-pwa-btn.rl-pwa-help{background:var(--accent-soft,#faece2);color:var(--accent-ink,#a8501f);",
    "border-color:transparent}",
    ".rl-pwa-btn:active{filter:brightness(.94)}",
    ".rl-pwa-btn:focus-visible{outline:2px solid var(--accent,#c86d3b);outline-offset:2px}",
    ".rl-pwa-close{width:40px;height:40px;min-height:40px;min-width:40px;padding:0;",
    "border:0;background:transparent;color:var(--muted,#74665b);font-size:22px;line-height:1;font-weight:500}",
    ".rl-pwa-close:active{background:var(--accent-soft,#faece2)}",
    ".rl-pwa-backdrop{position:fixed;inset:0;z-index:2147483001;background:rgba(45,36,30,0.48);",
    "display:flex;align-items:flex-end;justify-content:center;padding:12px;",
    "padding-bottom:calc(12px + env(safe-area-inset-bottom,0px));box-sizing:border-box;",
    "font-family:Pretendard,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif}",
    ".rl-pwa-sheet{width:100%;max-width:460px;background:var(--card,#fffdfa);",
    "color:var(--ink,var(--text,#2d241e));border-radius:16px;",
    "border:1px solid var(--line,var(--border,#e8dfd1));",
    "box-shadow:0 16px 40px rgba(45,36,30,0.22);padding:18px 18px 16px;box-sizing:border-box;",
    "animation:rlPwaIn .18s ease-out}",
    ".rl-pwa-sheet h3{margin:0 0 12px;font-size:16px;line-height:1.35;font-weight:800}",
    ".rl-pwa-steps{margin:0 0 14px;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px;",
    "font-size:13.5px;line-height:1.45}",
    ".rl-pwa-steps li{background:var(--accent-soft,#faece2);border-radius:10px;padding:9px 11px}",
    ".rl-pwa-steps b{display:block;font-size:12.5px;color:var(--accent-ink,#a8501f);margin-bottom:2px}",
    ".rl-pwa-sheet-actions{display:flex;gap:8px}",
    ".rl-pwa-sheet-actions .rl-pwa-btn{flex:1 1 0;min-height:44px}",
    ".rl-pwa-btn.rl-pwa-secondary{background:transparent;color:var(--ink,var(--text,#2d241e));",
    "border-color:var(--line,var(--border,#e8dfd1))}",
    "@keyframes rlPwaIn{from{transform:translateY(100%);opacity:.6}to{transform:translateY(0);opacity:1}}",
    "@media (prefers-reduced-motion:reduce){.rl-pwa-bar,.rl-pwa-sheet{animation:none}}"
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
    if (mode === "ios") return "앱처럼 사용가능 · 홈 화면에 추가";
    if (mode === "inapp") return "앱처럼 사용가능 · 브라우저로 열기";
    return "앱처럼 사용가능 · 홈 화면에 추가";
  }

  function closeModal() {
    if (modalEl && modalEl.parentNode) modalEl.parentNode.removeChild(modalEl);
    modalEl = null;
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
    copyBtn.addEventListener("click", function () {
      copyCurrentUrl(copyBtn);
    });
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
  }

  function hide() {
    closeModal();
    if (barEl && barEl.parentNode) barEl.parentNode.removeChild(barEl);
    barEl = null;
    currentMode = null;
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
    bar.setAttribute("data-mode", mode);
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "홈 화면에 추가 안내");

    var inner = document.createElement("div");
    inner.className = "rl-pwa-inner";

    if (mode === "prompt") {
      var msgSpan = document.createElement("span");
      msgSpan.className = "rl-pwa-msg";
      msgSpan.textContent = textFor(mode);
      inner.appendChild(msgSpan);

      var addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "rl-pwa-btn rl-pwa-install";
      addBtn.textContent = "추가";
      addBtn.addEventListener("click", onInstallClick);
      inner.appendChild(addBtn);
    } else {
      var msgBtn = document.createElement("button");
      msgBtn.type = "button";
      msgBtn.className = "rl-pwa-msg is-tap";
      msgBtn.textContent = textFor(mode);
      msgBtn.addEventListener("click", openGuideModal);
      inner.appendChild(msgBtn);

      var helpBtn = document.createElement("button");
      helpBtn.type = "button";
      helpBtn.className = "rl-pwa-btn rl-pwa-help";
      helpBtn.textContent = "방법";
      helpBtn.addEventListener("click", openGuideModal);
      inner.appendChild(helpBtn);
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
    currentMode = mode;
  }

  function init() {
    if (isStandalone() || isDismissed()) return;
    if (isInApp) {
      show("inapp");
    } else if (isIOS) {
      show("ios");
    } else {
      // Android Chrome 등은 beforeinstallprompt가 오면 [추가] 버튼 바로 띄우고,
      // 삼성 인터넷처럼 이 이벤트를 보내지 않는 환경은 1.2초 뒤 fallback 바로 표시.
      window.setTimeout(function () {
        if (barEl || deferredPrompt) return;
        if (isStandalone() || isDismissed()) return;
        if (isInApp || isIOS) return;
        show("fallback");
      }, 1200);
    }
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    if (isStandalone() || isDismissed()) return;
    if (isInApp || isIOS) return;
    e.preventDefault();
    deferredPrompt = e;
    // fallback 바가 이미 떠 있으면 [방법] 바를 [추가] 버튼 바로 교체
    if (barEl && currentMode === "fallback") {
      hide();
    }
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
