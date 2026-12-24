/*
 * 로냥랩 배당 연구소 모바일 슬라이더 가드 (range-guard.js)
 * ------------------------------------------------------------
 * 문제: 모바일에서 세로 스크롤하다가 <input type="range">를 스치면 값이 바뀜.
 * 해결: 터치 기기에서는 슬라이더 위에 투명한 가드 판을 덮고,
 *   - 세로로 움직이면 → 페이지 스크롤에 맡기고 값은 절대 바꾸지 않음
 *   - 가로로 드래그하면(가로 이동이 세로보다 뚜렷할 때) → 값 조절
 *   - 짧게 톡 탭하면 → 탭한 위치로 값 이동
 * 데스크톱(마우스)에서는 원래 슬라이더를 그대로 사용합니다.
 */
(function () {
  "use strict";

  var mqCoarse = false;
  try {
    mqCoarse = !!(window.matchMedia && (
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(hover: none)").matches
    ));
  } catch (e) {}

  // 터치 기기 판별: coarse 미디어 쿼리 또는 터치 포인트가 있고 hover 불가
  var isTouch = mqCoarse;
  if (!isTouch) {
    try {
      var noHover = window.matchMedia && !window.matchMedia("(any-hover: hover)").matches;
      if ((navigator.maxTouchPoints > 0 || "ontouchstart" in window) && noHover) isTouch = true;
    } catch (e) {}
  }
  if (!isTouch) return;

  document.documentElement.classList.add("rg-touch");

  var THUMB = 18;        // 네이티브 썸(thumb) 대략 폭(px)
  var H_START = 12;      // 가로 드래그로 인정하는 최소 이동(px)
  var V_START = 6;       // 세로 스크롤로 판정하는 이동(px)
  var TAP_SLOP = 8;      // 탭으로 인정하는 최대 이동(px)
  var TAP_MS = 350;      // 탭으로 인정하는 최대 시간(ms)

  function enhance(input) {
    if (!input || input.__rgDone) return;
    if (input.type !== "range") return;
    input.__rgDone = true;

    var wrap = document.createElement("span");
    wrap.className = "rg-wrap";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);

    var guard = document.createElement("span");
    guard.className = "rg-guard";
    guard.setAttribute("aria-hidden", "true");
    wrap.appendChild(guard);

    var drag = null;

    function snapValue(clientX) {
      var r = input.getBoundingClientRect();
      var w = r.width;
      if (w <= 0) return Number(input.value);
      var usable = Math.max(1, w - THUMB);
      var frac = (clientX - r.left - THUMB / 2) / usable;
      frac = Math.max(0, Math.min(1, frac));
      var min = Number(input.min || 0);
      var max = Number(input.max || 100);
      if (!isFinite(min)) min = 0;
      if (!isFinite(max)) max = 100;
      var step = Number(input.step || 1);
      var raw = min + frac * (max - min);
      var snapped;
      if (step > 0 && isFinite(step)) {
        snapped = Math.round((raw - min) / step) * step + min;
      } else {
        snapped = raw;
      }
      snapped = Math.max(min, Math.min(max, snapped));
      var decimals = (String(step).split(".")[1] || "").length;
      return Number(snapped.toFixed(Math.min(decimals, 6)));
    }

    function applyValue(clientX) {
      var v = snapValue(clientX);
      if (String(input.value) === String(v)) return;
      input.value = v;
      try {
        input.dispatchEvent(new Event("input", { bubbles: true }));
      } catch (e) {}
    }

    guard.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { drag = null; return; }
      var t = e.touches[0];
      drag = {
        id: t.identifier,
        x0: t.clientX,
        y0: t.clientY,
        t0: Date.now(),
        mode: "pending"
      };
      // preventDefault 하지 않음 → 세로 스크롤은 브라우저가 그대로 처리
    }, { passive: true });

    guard.addEventListener("touchmove", function (e) {
      if (!drag) return;
      var t = null;
      for (var i = 0; i < e.touches.length; i++) {
        if (e.touches[i].identifier === drag.id) { t = e.touches[i]; break; }
      }
      if (!t) return;
      var dx = t.clientX - drag.x0;
      var dy = t.clientY - drag.y0;
      var adx = Math.abs(dx), ady = Math.abs(dy);

      if (drag.mode === "pending") {
        if (ady > V_START && ady >= adx) {
          // 세로 스크롤 → 값 고정, 이후 이동은 무시
          drag.mode = "scroll";
          return;
        }
        if (adx > H_START && adx > ady * 1.2) {
          drag.mode = "drag";
          wrap.classList.add("rg-dragging");
          applyValue(t.clientX);
        }
      }
      if (drag.mode === "drag") {
        if (e.cancelable) e.preventDefault();
        applyValue(t.clientX);
      }
    }, { passive: false });

    function finish(e, cancelled) {
      if (!drag) return;
      var d = drag;
      drag = null;
      wrap.classList.remove("rg-dragging");
      if (cancelled || d.mode !== "pending") return;
      // 거의 움직이지 않은 짧은 탭 → 탭한 위치로 값 이동
      if (!e.changedTouches || !e.changedTouches.length) return;
      var t = e.changedTouches[0];
      if (Math.abs(t.clientX - d.x0) < TAP_SLOP &&
          Math.abs(t.clientY - d.y0) < TAP_SLOP &&
          Date.now() - d.t0 < TAP_MS) {
        applyValue(t.clientX);
      }
    }
    guard.addEventListener("touchend", function (e) { finish(e, false); }, { passive: true });
    guard.addEventListener("touchcancel", function (e) { finish(e, true); }, { passive: true });

    // 마우스/펜 포인터가 함께 있는 기기(투인원 등)에서도 마우스는 원래대로 동작하도록
    // 가드는 터치 이벤트만 처리하고, 포인터 이벤트는 통과시키지 않는다(아래 CSS에서 pointer-events 조정).
  }

  function init() {
    var list = document.querySelectorAll('input[type="range"]');
    for (var i = 0; i < list.length; i++) enhance(list[i]);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
