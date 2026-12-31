/*
 * 배당연구소 — v44-60 ⓘ 정보 바텀시트 (공용 · rl-info.js) · v44-61 ⓘ 버튼 네모 박스 제거 · v44-63 ⓘ 아이콘 16px 통일
 * ----------------------------------------------------------------------------
 *  · 카드 제목 옆 작은 ⓘ 버튼을 누르면, 그 카드의 설명·원리·가정 문구를
 *    아래에서 올라오는 바텀시트로 깔끔하게 보여 준다.
 *    디자인은 v44-59 fire.html / portfolio.html `현재가 기준 안내` 시트와 같은 톤:
 *      상단 드래그 핸들 + 제목 + 원형 ✕ + 연회색 둥근 카드 목록 (다크 토큰 자동)
 *  · 쓰는 법 (페이지 HTML):
 *      1) 화면에 숨겨 둔 소스 정의 (자식 요소 하나가 카드 1장이 됨)
 *         <div class="rli-src" id="rli-<key>" data-title="시트 제목" hidden>
 *           <p>설명 …</p>
 *           <ul><li>…</li></ul>
 *         </div>
 *      2) 카드 제목 옆 버튼
 *         <button type="button" class="rl-info-btn" data-rlinfo="<key>" aria-label="… 안내">ⓘ</button>
 *      3) <script src="./rl-info.js?v=44-63" defer></script>
 *      · 기존에 화면에 펼쳐져 있던 <p class="hint" id="…"> 를 소스 div 안으로 그대로 옮겨도 된다
 *        (같은 id 를 페이지 스크립트가 계속 갱신하므로 동적 문구도 그대로 따라온다)
 *  · 열면 RLBackStack.push("rlInfo") → 뒤로가기로 닫힘 · ✕ · 배경 탭 · Esc 로도 닫힘
 *  · 잠깐: `.ct-l` (제목 + ⓘ 가로 정렬) · `.rl-info-btn` (18px 투명 원형 버튼 · 16px 선 SVG 아이콘) 스타일도 여기서 주입
 *  · v44-61: 스타일 주입이 시트를 처음 열 때(build)만 돌아서, 열기 전에는 `ⓘ` 버튼이 브라우저 기본
 *    `<button>` 네모 박스로 보이던 버그 수정 — 스크립트 로드 즉시 injectStyle() + 버튼마다 SVG ⓘ 아이콘 장식.
 */
(function () {
  "use strict";
  if (window.RLInfo) return;

  var STYLE_ID = "rl-info-style";
  var SCRIM_ID = "rlInfoScrim";
  var SHEET_ID = "rlInfoSheet";
  var TITLE_ID = "rlInfoTitle";
  var BODY_ID = "rlInfoBody";
  var CLOSE_ID = "rlInfoClose";
  var STACK_ID = "rlInfo";

  var CSS = [
    ".rli-src{display:none !important}",
    ".ct-l{display:inline-flex;align-items:center;gap:6px;min-width:0}",
    ".rl-info-btn{flex:0 0 auto;position:relative;display:inline-grid;place-items:center;width:18px;height:18px;",
    "margin:0;padding:0;border:0 !important;border-radius:50%;background:transparent !important;",
    "box-shadow:none !important;color:var(--muted,#5C6963);font:inherit;line-height:1;cursor:pointer;",
    "-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent}",
    ".rl-info-btn svg{width:16px;height:16px;display:block;pointer-events:none}",
    ".rl-info-btn::after{content:\"\";position:absolute;inset:-10px;border-radius:50%}",
    ".rl-info-btn:active{transform:scale(.92);opacity:.6}",
    ".rl-info-btn:focus-visible{outline:2px solid var(--accent,#123C2D);outline-offset:2px}",
    ".rli-scrim{position:fixed;inset:0;z-index:2147480020;background:rgba(10,18,15,.32)}",
    ".rli-scrim[hidden],.rli-sheet[hidden]{display:none !important}",
    "html.rli-open,html.rli-open body{overflow:hidden}",
    ".rli-sheet{position:fixed;left:0;right:0;bottom:0;z-index:2147480021;max-height:86vh;overflow-y:auto;",
    "-webkit-overflow-scrolling:touch;box-sizing:border-box;background:var(--card,#fff);color:var(--ink,#121916);",
    "border-radius:28px 28px 0 0;padding:10px 20px calc(22px + env(safe-area-inset-bottom,0px));",
    "box-shadow:0 -14px 44px rgba(12,20,17,.24);animation:rliUp .2s ease-out}",
    "@keyframes rliUp{from{transform:translateY(18px);opacity:.35}to{transform:none;opacity:1}}",
    "@media(min-width:768px){.rli-sheet{left:50%;right:auto;width:min(560px,calc(100% - 32px));transform:translateX(-50%)}}",
    "@media(prefers-reduced-motion:reduce){.rli-sheet{animation:none}}",
    ".rli-handle{width:40px;height:4px;border-radius:99px;background:#DFE2E7;margin:0 auto 14px}",
    ".rli-shead{display:flex;align-items:center;justify-content:space-between;gap:8px}",
    ".rli-shead h2{margin:0;font-size:20px;font-weight:700;letter-spacing:-0.035em}",
    ".rli-x{width:34px;height:34px;border:0;border-radius:50%;background:var(--soft,#F5F6F8);color:var(--muted,#5C6963);",
    "display:grid;place-items:center;font:inherit;font-size:14px;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".rli-x:active{transform:scale(.95)}",
    ".rli-x svg{width:15px;height:15px;display:block}",
    ".rli-list{margin-top:12px;display:flex;flex-direction:column;gap:8px}",
    ".rli-item{padding:11px 13px;border-radius:14px;background:var(--bg,#FFFFFF);box-shadow:inset 0 0 0 1px var(--hairline,#ECEEF1);font-size:12.5px;font-weight:500;",
    "color:var(--muted,#5C6963);line-height:1.55;letter-spacing:-0.02em;word-break:keep-all}",
    ".rli-item p{margin:0 0 6px;font-size:12.5px;line-height:1.55}",
    ".rli-item p:last-child{margin-bottom:0}",
    ".rli-item b,.rli-item strong{color:var(--ink,#121916);font-weight:700}",
    ".rli-item ul,.rli-item ol{margin:0;padding-left:16px}",
    ".rli-item li{margin-bottom:4px}",
    ".rli-item li:last-child{margin-bottom:0}",
    ".rli-item a{color:var(--accent-ink,#123C2D);font-weight:600}",
    ".rli-item .hint{margin:0;font-size:12.5px}"
  ].join("");

  var sheet = null, scrim = null, body = null, titleEl = null, closeEl = null;
  var isOpen = false, currentKey = null;

  /* v44-61: 모든 페이지의 `ⓘ` 버튼을 같은 모양(테두리·배경 없는 투명 원형 + 선 아이콘)으로 통일 · v44-63: 아이콘 16px(버튼 18px · 터치 ::after inset -10px) */
  var ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function decorateButtons() {
    var list = document.querySelectorAll("[data-rlinfo]");
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (b.getAttribute("data-rli-deco") === "1") continue;
      if (!b.querySelector("svg")) b.innerHTML = ICON_SVG;
      b.setAttribute("data-rli-deco", "1");
    }
  }

  function boot() {
    injectStyle();
    decorateButtons();
  }

  function build() {
    if (sheet) return;
    injectStyle();
    scrim = document.createElement("div");
    scrim.id = SCRIM_ID;
    scrim.className = "rli-scrim";
    scrim.setAttribute("aria-hidden", "true");
    scrim.addEventListener("click", close);
    document.body.appendChild(scrim);

    sheet = document.createElement("section");
    sheet.id = SHEET_ID;
    sheet.className = "rli-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-labelledby", TITLE_ID);
    sheet.setAttribute("tabindex", "-1");
    sheet.hidden = true;
    sheet.innerHTML =
      '<div class="rli-handle" aria-hidden="true"></div>' +
      '<div class="rli-shead">' +
        '<h2 id="' + TITLE_ID + '"></h2>' +
        '<button type="button" class="rli-x" id="' + CLOSE_ID + '" aria-label="닫기">' + '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6 6 18"/></svg>' + '</button>' +
      "</div>" +
      '<div class="rli-list" id="' + BODY_ID + '"></div>';
    document.body.appendChild(sheet);
    body = sheet.querySelector("#" + BODY_ID);
    titleEl = sheet.querySelector("#" + TITLE_ID);
    closeEl = sheet.querySelector("#" + CLOSE_ID);
    closeEl.addEventListener("click", close);
  }

  function applyClose() {
    if (!sheet) return;
    sheet.hidden = true;
    scrim.hidden = true;
    document.documentElement.classList.remove("rli-open");
    isOpen = false;
    currentKey = null;
  }

  function close() {
    if (!isOpen) return;
    applyClose();
    if (window.RLBackStack) window.RLBackStack.close(STACK_ID);
  }

  function fill(key) {
    var src = document.getElementById("rli-" + key);
    if (!src) return false;
    titleEl.textContent = src.getAttribute("data-title") || "";
    while (body.firstChild) body.removeChild(body.firstChild);
    var kids = src.children;
    for (var i = 0; i < kids.length; i++) {
      var item = document.createElement("div");
      item.className = "rli-item";
      item.appendChild(kids[i].cloneNode(true));
      body.appendChild(item);
    }
    /* 소스가 텍스트 노드만 있는 경우 */
    if (!kids.length && (src.textContent || "").trim()) {
      var it = document.createElement("div");
      it.className = "rli-item";
      it.textContent = src.textContent.trim();
      body.appendChild(it);
    }
    return true;
  }

  function open(key) {
    if (!key) return;
    build();
    if (isOpen && currentKey === key) return;
    if (!fill(key)) return;
    if (isOpen) { currentKey = key; return; }
    isOpen = true;
    currentKey = key;
    scrim.hidden = false;
    sheet.hidden = false;
    document.documentElement.classList.add("rli-open");
    try { sheet.focus({ preventScroll: true }); } catch (e) {}
    if (window.RLBackStack) window.RLBackStack.push(STACK_ID, function () { applyClose(); });
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var btn = t.closest("[data-rlinfo]");
    if (!btn) return;
    ev.preventDefault();
    open(btn.getAttribute("data-rlinfo"));
  });

  document.addEventListener("keydown", function (ev) {
    if (isOpen && (ev.key === "Escape" || ev.key === "Esc")) {
      ev.preventDefault();
      close();
    }
  });

  window.RLInfo = {
    open: open,
    close: close,
    isOpen: function () { return isOpen; }
  };

  /* v44-61: 첫 화면부터 스타일·아이콘 적용 (시트를 열기 전에도 ⓘ 가 깔끔하게 보이도록) */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
