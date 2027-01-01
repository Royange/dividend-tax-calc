/*
 * 배당연구소 — v44-90 공용 세전/세후 드롭다운 (window.RLTaxDrop)
 * ----------------------------------------------------------------------------
 *  기존 [세전 | 세후] 세그먼트 스위치를 공간을 확 줄이는 깔끔한 드롭다운(`세후 ▾`)으로 통일.
 *  - 홈(heroTaxSeg) · 자산(taxModeSeg · wcTaxSeg) · 월별 배당(v39TaxToggle · taxModeChips) 공용
 *  - 각 화면의 기존 버튼(button[data-tax] · button[data-wctax] · .chip[data-mode])을 그대로 옵션으로 품고
 *    클릭 선택·저장(localStorage) 로직은 화면 JS가 그대로 처리한다(이 파일은 열기/닫기·라벨만 담당).
 *
 *  마크업:
 *  <div class="taxdrop" data-taxdrop data-taxdrop-name="배당 기준">
 *    <button type="button" class="taxdrop-btn" aria-haspopup="listbox" aria-expanded="false">
 *      <span class="taxdrop-val">세후</span><span class="taxdrop-caret" aria-hidden="true">▾</span>
 *    </button>
 *    <div class="taxdrop-menu" role="listbox" hidden>
 *      <button type="button" role="option" data-taxdrop-mode="after" data-taxdrop-label="세후">세후</button>
 *      <button type="button" role="option" data-taxdrop-mode="before" data-taxdrop-label="세전">세전</button>
 *    </div>
 *  </div>
 */
(function () {
  "use strict";

  var CSS_ID = "rlTaxDropCss";
  var CSS_TEXT = [
    ".taxdrop{position:relative;display:inline-flex;flex:none;align-items:center;vertical-align:middle}",
    ".taxdrop[hidden]{display:none}",
    ".taxdrop-btn{display:inline-flex;align-items:center;gap:2px;height:30px;padding:0 9px 0 11px;border:0;border-radius:999px;background:var(--v-soft, var(--c-soft, var(--soft, #F5F6F8)));color:var(--v-ink, var(--c-ink, var(--ink, #121916)));font:inherit;font-size:12px;font-weight:700;letter-spacing:-.02em;line-height:1;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".taxdrop-btn:active{transform:scale(.97)}",
    ".taxdrop-btn:focus-visible{outline:2px solid var(--v-accent, var(--c-accent, #123C2D));outline-offset:2px}",
    ".taxdrop-val{font-weight:800}",
    ".taxdrop-caret{font-size:9px;line-height:1;color:var(--v-muted, var(--c-muted, var(--muted, #5C6963)));margin-left:1px;transition:transform .15s ease}",
    ".taxdrop.is-open .taxdrop-caret{transform:rotate(180deg)}",
    ".taxdrop-menu{position:absolute;top:calc(100% + 6px);right:0;z-index:2147480000;min-width:108px;padding:4px;border-radius:14px;background:var(--v-card, var(--c-card, var(--card, #FFFFFF)));box-shadow:0 10px 26px rgba(18,25,22,.18), 0 0 0 1px var(--v-line, var(--c-line, var(--line, #ECEEF1)));display:flex;flex-direction:column;gap:2px}",
    ".taxdrop-menu[hidden]{display:none}",
    ".taxdrop-menu.is-wide{min-width:230px}",
    ".taxdrop-menu button{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:38px;padding:0 11px;border:0;border-radius:10px;background:transparent;color:var(--v-ink, var(--c-ink, var(--ink, #121916)));font:inherit;font-size:13px;font-weight:600;letter-spacing:-.02em;line-height:1.3;text-align:left;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".taxdrop-menu.is-wide button{white-space:normal;padding:8px 11px}",
    ".taxdrop-menu button.on{background:var(--v-accent-soft, var(--c-accent-soft, #E7F2EC));color:var(--v-accent-ink, var(--c-accent-ink, #123C2D));font-weight:800}",
    ".taxdrop-menu button:focus-visible{outline:2px solid var(--v-accent, var(--c-accent, #123C2D));outline-offset:-2px}",
    /* 왼쪽 정렬이 필요한 자리(드롭다운이 화면 왼쪽에 붙을 때) */
    ".taxdrop.is-left .taxdrop-menu{right:auto;left:0}",
    /* 월별 배당 상단 컨트롤 바 — 연도 버튼과 같은 높이·결 */
    ".c39-top .taxdrop-btn{height:32px;padding:0 9px 0 11px}",
    /* 자산 비중 카드 안 — [원|$] 옆에 붙는 작은 드롭다운 */
    ".wc-top-r .taxdrop-btn{height:30px}",
    /* 월별 배당 설정 '세금 적용' — 입력칸 오른쪽 정렬 */
    ".field .taxdrop{display:flex;margin-top:2px}",
    ".field .taxdrop-btn{height:42px;width:100%;justify-content:space-between;padding:0 13px;border-radius:12px;background:var(--field, #F5F6F8);box-shadow:inset 0 0 0 1.5px var(--line, #ECEEF1);font-size:14px;font-weight:700}",
    ".field .taxdrop-menu{left:0;right:0}",
    ".field .taxdrop-caret{font-size:11px}"
  ].join("\n");

  function injectCss() {
    if (document.getElementById(CSS_ID)) return;
    var st = document.createElement("style");
    st.id = CSS_ID;
    st.textContent = CSS_TEXT;
    (document.head || document.documentElement).appendChild(st);
  }

  function closeAll(except) {
    var nodes = document.querySelectorAll(".taxdrop.is-open");
    for (var i = 0; i < nodes.length; i++) {
      if (except && nodes[i] === except) continue;
      if (typeof nodes[i]._rlTaxDropSetOpen === "function") nodes[i]._rlTaxDropSetOpen(false);
    }
  }

  function attach(root) {
    if (!root) return null;
    injectCss();
    if (root.getAttribute("data-taxdrop-ready") === "1") return root;
    var btn = root.querySelector(".taxdrop-btn");
    var menu = root.querySelector(".taxdrop-menu");
    if (!btn || !menu) return root;
    root.setAttribute("data-taxdrop-ready", "1");

    function setOpen(open) {
      root.classList.toggle("is-open", !!open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      menu.hidden = !open;
    }
    root._rlTaxDropSetOpen = setOpen;

    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var willOpen = menu.hidden;
      closeAll(root);
      setOpen(willOpen);
    });
    menu.addEventListener("click", function (ev) {
      var o = ev.target && ev.target.closest ? ev.target.closest("[data-taxdrop-mode]") : null;
      if (!o) return;
      /* 화면 JS의 선택 처리(같은 클릭 버블)가 끝난 뒤 닫는다 */
      setTimeout(function () { setOpen(false); }, 0);
    });
    document.addEventListener("click", function (ev) {
      if (!root.classList.contains("is-open")) return;
      if (root.contains(ev.target)) return;
      setOpen(false);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && root.classList.contains("is-open")) setOpen(false);
    });
    return root;
  }

  function set(root, mode) {
    if (!root) return;
    var opts = root.querySelectorAll("[data-taxdrop-mode]");
    var label = "";
    for (var i = 0; i < opts.length; i++) {
      var on = opts[i].getAttribute("data-taxdrop-mode") === mode;
      opts[i].classList.toggle("on", on);
      opts[i].setAttribute("aria-selected", on ? "true" : "false");
      if (on) label = opts[i].getAttribute("data-taxdrop-label") || opts[i].textContent || "";
    }
    var val = root.querySelector(".taxdrop-val");
    if (val && label && val.textContent !== label) val.textContent = label;
    var btn = root.querySelector(".taxdrop-btn");
    if (btn) {
      var nm = root.getAttribute("data-taxdrop-name") || "기준";
      var want = nm + " " + label + " · 눌러서 바꾸기";
      if (btn.getAttribute("aria-label") !== want) btn.setAttribute("aria-label", want);
    }
  }

  window.RLTaxDrop = { attach: attach, set: set, closeAll: closeAll };
})();
