/*
 * 로냥랩 배당 연구소 — v44-51 멀티 포트폴리오 저장·전환 헬퍼 (window.RLPortfolio)
 * ----------------------------------------------------------------------------
 *  - 저장 키: `rl_portfolios_v1` = { v: 1, active, list: [{ id, name, data }] }
 *      · data = 기존 `rl_portfolio_v1` 페이로드 그대로 (items · fxRate · totalValue · byAcct · generalBeforeUS/KR ...)
 *      · 기존 단일 포트폴리오 저장값(`rl_portfolio_v1`)은 100% 하위 호환으로 자동 마이그레이션 → 기본 `내 계좌`
 *  - 활성 선택 키: `rl_active_portfolio_v1` = 포트폴리오 id 또는 "all"(전체 합산)
 *  - 미러: 모든 기존 탭이 읽는 `rl_portfolio_v1` 에는 **지금 선택된 포트폴리오(또는 전체 합산)** 데이터를 항상 써 둔다.
 *      → 홈 · 자산 · 세금 · 월별 배당 · 계좌 배분 · 파이어 · 목표 월배당이 상단 선택만 바꾸면 앱 전체가 그 계좌 기준으로 바뀐다.
 */
(function (root) {
  "use strict";

  var LIST_KEY = "rl_portfolios_v1";
  var ACTIVE_KEY = "rl_active_portfolio_v1";
  var MIRROR_KEY = "rl_portfolio_v1";
  var DEFAULT_ID = "p_default";
  var DEFAULT_NAME = "내 계좌";
  var MAX = 8;
  var NAME_MAX = 16;
  var ALL_ID = "all";
  var listeners = [];

  function nowIso() { return new Date().toISOString(); }
  function rand() { return Math.random().toString(36).slice(2, 7); }
  function num(v) { var n = Number(v); return isFinite(n) && n > 0 ? n : 0; }
  function parse(key) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function readStr(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function writeStr(key, val) {
    try { localStorage.setItem(key, val); return true; } catch (e) { return false; }
  }
  function removeKey(key) { try { localStorage.removeItem(key); } catch (e) {} }

  function validData(d) { return !!(d && typeof d === "object" && Array.isArray(d.items)); }
  function emptyData(fxRate) {
    return { items: [], fxRate: (fxRate && isFinite(fxRate) ? fxRate : 1350), updatedAt: nowIso() };
  }
  function cleanName(raw, fallback) {
    var s = String(raw == null ? "" : raw).replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
    return s || fallback || "새 계좌";
  }

  function normalizeList(raw) {
    var out = [];
    if (!raw || !Array.isArray(raw.list)) return out;
    var seen = {};
    for (var i = 0; i < raw.list.length && out.length < MAX; i++) {
      var e = raw.list[i] || {};
      var id = String(e.id || "").trim() || (DEFAULT_ID + (i ? "_" + i : ""));
      while (seen[id]) id = id + "_" + rand();
      seen[id] = true;
      var data = validData(e.data) ? e.data : emptyData();
      out.push({ id: id, name: cleanName(e.name, i === 0 ? DEFAULT_NAME : ("계좌 " + (i + 1))), data: data });
    }
    return out;
  }

  function loadStore() {
    var raw = parse(LIST_KEY);
    var list = normalizeList(raw);
    if (!list.length) {
      /* 하위 호환: 기존 단일 rl_portfolio_v1 → 기본 `내 계좌` 로 승격 */
      var legacy = parse(MIRROR_KEY);
      var data = validData(legacy) ? legacy : emptyData();
      list = [{ id: DEFAULT_ID, name: DEFAULT_NAME, data: data }];
      writeJson(LIST_KEY, { v: 1, active: DEFAULT_ID, list: list });
    }
    return { v: 1, list: list };
  }
  function readActiveIdRaw() {
    var id = readStr(ACTIVE_KEY);
    return id || "";
  }
  function findItem(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function resolveActive(list) {
    var id = readActiveIdRaw();
    if (id === ALL_ID) return ALL_ID;
    if (id && findItem(list, id)) return id;
    return list[0] ? list[0].id : DEFAULT_ID;
  }

  /* ---------- 전체 합산 ---------- */
  function itemKeyOf(it) {
    it = it || {};
    return String(it.symbol || "").trim().toUpperCase() + "|" + String(it.acct || "general").trim().toLowerCase() + "|" + String(it.memo || "").trim();
  }
  function zeroAcct() { return { value: 0, annualBefore: 0, count: 0, beforeUS: 0, beforeKR: 0 }; }
  var ACCTS = ["general", "isa", "pension", "irp"];
  function aggregate(list) {
    var itemsByKey = {};
    var items = [];
    var byAcct = {};
    for (var a = 0; a < ACCTS.length; a++) byAcct[ACCTS[a]] = zeroAcct();
    var totalValue = 0, totalBefore = 0, totalAfter = 0;
    var generalBeforeUS = 0, generalBeforeKR = 0;
    var hasAnySplit = false, hasAnyGeneralBefore = false;
    var fxRate = 0, updatedAt = "";
    var demoPreview = true, any = false;

    for (var i = 0; i < list.length; i++) {
      var d = list[i].data;
      if (!validData(d)) continue;
      any = true;
      if (d.demoPreview !== true) demoPreview = false;
      if (!fxRate && isFinite(Number(d.fxRate))) fxRate = Number(d.fxRate);
      if (d.updatedAt && String(d.updatedAt) > updatedAt) updatedAt = String(d.updatedAt);
      totalValue += num(d.totalValue);
      totalBefore += num(d.totalBefore);
      totalAfter += num(d.totalAfter);
      if (d.byAcct && typeof d.byAcct === "object") {
        for (var k = 0; k < ACCTS.length; k++) {
          var r = d.byAcct[ACCTS[k]];
          if (!r) continue;
          byAcct[ACCTS[k]].value += num(r.value);
          byAcct[ACCTS[k]].annualBefore += num(r.annualBefore);
          byAcct[ACCTS[k]].count += num(r.count);
          byAcct[ACCTS[k]].beforeUS += num(r.beforeUS);
          byAcct[ACCTS[k]].beforeKR += num(r.beforeKR);
        }
      }
      var gUS = d.generalBeforeUS, gKR = d.generalBeforeKR;
      if (gUS !== undefined && gUS !== null && gKR !== undefined && gKR !== null && isFinite(Number(gUS)) && isFinite(Number(gKR))) {
        hasAnySplit = true;
        generalBeforeUS += num(gUS);
        generalBeforeKR += num(gKR);
      } else if (d.byAcct && d.byAcct.general) {
        if (d.byAcct.general.beforeUS !== undefined || d.byAcct.general.beforeKR !== undefined) {
          hasAnySplit = true;
          generalBeforeUS += num(d.byAcct.general.beforeUS);
          generalBeforeKR += num(d.byAcct.general.beforeKR);
        } else if (isFinite(Number(d.byAcct.general.annualBefore))) {
          hasAnyGeneralBefore = true;
          generalBeforeUS += num(d.byAcct.general.annualBefore);
        }
      } else if (d.generalBefore !== undefined && d.generalBefore !== null && isFinite(Number(d.generalBefore))) {
        hasAnyGeneralBefore = true;
        generalBeforeUS += num(d.generalBefore);
      }
      for (var j = 0; j < d.items.length; j++) {
        var it = d.items[j] || {};
        var sym = String(it.symbol || "").trim().toUpperCase();
        if (!sym) continue;
        var key = itemKeyOf(it);
        if (itemsByKey[key]) {
          itemsByKey[key].shares += Math.max(0, Math.floor(Number(it.shares) || 0));
        } else {
          var copy = {};
          for (var p in it) if (Object.prototype.hasOwnProperty.call(it, p)) copy[p] = it[p];
          copy.shares = Math.max(0, Math.floor(Number(it.shares) || 0));
          copy.weight = null; /* 합산 보기의 비중은 평가액 기준으로 다시 계산 */
          itemsByKey[key] = copy;
          items.push(copy);
        }
      }
    }
    for (var b = 0; b < ACCTS.length; b++) {
      byAcct[ACCTS[b]].value = Math.round(byAcct[ACCTS[b]].value);
      byAcct[ACCTS[b]].annualBefore = Math.round(byAcct[ACCTS[b]].annualBefore);
      byAcct[ACCTS[b]].beforeUS = Math.round(byAcct[ACCTS[b]].beforeUS);
      byAcct[ACCTS[b]].beforeKR = Math.round(byAcct[ACCTS[b]].beforeKR);
    }
    var out = {
      aggregate: true,
      updatedAt: updatedAt || nowIso(),
      fxRate: fxRate || 1350,
      items: items,
      totalValue: Math.round(totalValue),
      totalBefore: Math.round(totalBefore),
      yieldPct: totalValue > 0 ? Math.round((totalBefore / totalValue) * 10000) / 100 : 0,
      byAcct: byAcct,
      generalValue: byAcct.general.value,
      taxFreeValue: byAcct.isa.value + byAcct.pension.value + byAcct.irp.value
    };
    if (totalAfter > 0) out.totalAfter = Math.round(totalAfter);
    if (hasAnySplit) {
      out.generalBeforeUS = Math.round(generalBeforeUS);
      out.generalBeforeKR = Math.round(generalBeforeKR);
      out.generalBefore = out.generalBeforeUS + out.generalBeforeKR;
    } else if (hasAnyGeneralBefore) {
      out.generalBefore = Math.round(generalBeforeUS);
    }
    if (any && demoPreview) out.demoPreview = true;
    return out;
  }

  /* ---------- 미러(rl_portfolio_v1) 동기화 ---------- */
  function effectiveData(list, activeId) {
    if (activeId === ALL_ID) return aggregate(list);
    var it = findItem(list, activeId) || list[0];
    return it ? it.data : emptyData();
  }
  function writeMirror(list, activeId) {
    var eff = effectiveData(list, activeId);
    if (activeId === ALL_ID) {
      writeJson(MIRROR_KEY, eff);
      return eff;
    }
    if (!eff || !Array.isArray(eff.items) || !eff.items.length) {
      removeKey(MIRROR_KEY);
      return eff;
    }
    writeJson(MIRROR_KEY, eff);
    return eff;
  }

  /* ---------- 공개 API ---------- */
  function list() {
    var store = loadStore();
    var out = [];
    for (var i = 0; i < store.list.length; i++) {
      var e = store.list[i];
      out.push({
        id: e.id, name: e.name,
        count: Array.isArray(e.data.items) ? e.data.items.length : 0,
        updatedAt: e.data.updatedAt || ""
      });
    }
    return out;
  }
  function getActiveId() {
    var store = loadStore();
    return resolveActive(store.list);
  }
  function getActive() {
    var store = loadStore();
    var id = resolveActive(store.list);
    if (id === ALL_ID) return { id: ALL_ID, name: "전체", count: 0 };
    var it = findItem(store.list, id);
    return it ? { id: it.id, name: it.name, count: Array.isArray(it.data.items) ? it.data.items.length : 0 } : { id: DEFAULT_ID, name: DEFAULT_NAME, count: 0 };
  }
  function activeName() { return getActive().name; }
  function activeData() {
    var store = loadStore();
    var id = resolveActive(store.list);
    return effectiveData(store.list, id);
  }
  function emit(reason) {
    for (var i = 0; i < listeners.length; i++) { try { listeners[i](reason || "change"); } catch (e) {} }
    try {
      var ev = new CustomEvent("rl-portfolio-change", { detail: { reason: reason || "change", activeId: getActiveId() } });
      if (root.dispatchEvent) root.dispatchEvent(ev);
    } catch (e2) {}
  }
  function setActive(id) {
    var store = loadStore();
    if (id !== ALL_ID && !findItem(store.list, id)) return false;
    writeStr(ACTIVE_KEY, id);
    writeJson(LIST_KEY, { v: 1, active: id, list: store.list });
    writeMirror(store.list, id);
    emit("active");
    return true;
  }
  function add(name) {
    var store = loadStore();
    if (store.list.length >= MAX) return null;
    var id = "p_" + Date.now().toString(36) + rand();
    var entry = { id: id, name: cleanName(name, "새 계좌"), data: emptyData() };
    store.list.push(entry);
    writeStr(ACTIVE_KEY, id);
    writeJson(LIST_KEY, { v: 1, active: id, list: store.list });
    writeMirror(store.list, id);
    emit("add");
    return entry;
  }
  function rename(id, name) {
    var store = loadStore();
    var it = findItem(store.list, id);
    if (!it) return false;
    it.name = cleanName(name, it.name);
    writeJson(LIST_KEY, { v: 1, active: resolveActive(store.list), list: store.list });
    emit("rename");
    return true;
  }
  function remove(id) {
    var store = loadStore();
    if (store.list.length <= 1) return false;
    var idx = -1;
    for (var i = 0; i < store.list.length; i++) if (store.list[i].id === id) idx = i;
    if (idx < 0) return false;
    store.list.splice(idx, 1);
    var cur = resolveActive(store.list);
    if (cur === id || (cur !== ALL_ID && !findItem(store.list, cur))) cur = store.list[0].id;
    writeStr(ACTIVE_KEY, cur);
    writeJson(LIST_KEY, { v: 1, active: cur, list: store.list });
    writeMirror(store.list, cur);
    emit("remove");
    return true;
  }
  /* 활성 포트폴리오 데이터를 저장한다. portfolio.html saveState 가 부른다. */
  function saveActiveData(data) {
    var store = loadStore();
    var id = resolveActive(store.list);
    if (id === ALL_ID) return false;
    var it = findItem(store.list, id) || store.list[0];
    it.data = data;
    writeJson(LIST_KEY, { v: 1, active: it.id, list: store.list });
    writeJson(MIRROR_KEY, data);
    return true;
  }
  function syncMirror() {
    var store = loadStore();
    var id = resolveActive(store.list);
    return writeMirror(store.list, id);
  }
  function isAll() { return getActiveId() === ALL_ID; }

  /* 백업: 전체 포트폴리오 배열 내보내기 / 복원 */
  function exportAll() {
    var store = loadStore();
    var out = [];
    for (var i = 0; i < store.list.length; i++) {
      out.push({ id: store.list[i].id, name: store.list[i].name, data: store.list[i].data });
    }
    return { active: resolveActive(store.list), list: out };
  }
  function importAll(portfolios, activeId) {
    if (!Array.isArray(portfolios) || !portfolios.length) return false;
    var list = [];
    var seen = {};
    for (var i = 0; i < portfolios.length && list.length < MAX; i++) {
      var e = portfolios[i] || {};
      if (!validData(e.data)) continue;
      var id = String(e.id || "").trim() || ("p_" + Date.now().toString(36) + rand() + i);
      while (seen[id]) id = id + "_" + rand();
      seen[id] = true;
      list.push({ id: id, name: cleanName(e.name, i === 0 ? DEFAULT_NAME : ("계좌 " + (i + 1))), data: e.data });
    }
    if (!list.length) return false;
    var act = resolveActive(list);
    if (activeId === ALL_ID) act = ALL_ID;
    else if (activeId && findItem(list, activeId)) act = activeId;
    else act = list[0].id;
    writeStr(ACTIVE_KEY, act);
    writeJson(LIST_KEY, { v: 1, active: act, list: list });
    writeMirror(list, act);
    emit("import");
    return true;
  }

  /* 데모 세션 정리(demo-session.js reconcile) 뒤: 미러가 지워졌는데 활성 데이터가 데모였으면 활성 데이터도 비운다 */
  function onDemoReconcile() {
    var store = loadStore();
    var id = resolveActive(store.list);
    if (id === ALL_ID) return;
    var it = findItem(store.list, id);
    if (!it) return;
    var mirrorRaw = readStr(MIRROR_KEY);
    if (!mirrorRaw && it.data && it.data.demoPreview === true) {
      it.data = emptyData(it.data.fxRate);
      writeJson(LIST_KEY, { v: 1, active: it.id, list: store.list });
    } else if (mirrorRaw) {
      var m = parse(MIRROR_KEY);
      if (validData(m) && m.demoPreview === true && it.data && it.data.demoPreview !== true && it.data.updatedAt !== m.updatedAt) {
        it.data = m;
        writeJson(LIST_KEY, { v: 1, active: it.id, list: store.list });
      }
    }
  }
  /* [체험 끝내기] 뒤: 활성 데이터가 데모 흔적이면 비우기 */
  function clearDemoIfAny() {
    var store = loadStore();
    var id = resolveActive(store.list);
    if (id === ALL_ID) { syncMirror(); return; }
    var it = findItem(store.list, id);
    if (!it) return;
    if (it.data && it.data.demoPreview === true) {
      it.data = emptyData(it.data.fxRate);
      writeJson(LIST_KEY, { v: 1, active: it.id, list: store.list });
      removeKey(MIRROR_KEY);
    }
  }

  function onChange(fn) { if (typeof fn === "function") listeners.push(fn); }

  var RLPortfolio = {
    LIST_KEY: LIST_KEY,
    ACTIVE_KEY: ACTIVE_KEY,
    MIRROR_KEY: MIRROR_KEY,
    DEFAULT_ID: DEFAULT_ID,
    ALL_ID: ALL_ID,
    MAX: MAX,
    list: list,
    getActiveId: getActiveId,
    getActive: getActive,
    activeName: activeName,
    activeData: activeData,
    setActive: setActive,
    add: add,
    rename: rename,
    remove: remove,
    saveActiveData: saveActiveData,
    syncMirror: syncMirror,
    isAll: isAll,
    exportAll: exportAll,
    importAll: importAll,
    aggregate: function () { return aggregate(loadStore().list); },
    onDemoReconcile: onDemoReconcile,
    clearDemoIfAny: clearDemoIfAny,
    onChange: onChange
  };
  root.RLPortfolio = RLPortfolio;

  /* 페이지 진입 시: 목록 마이그레이션 + 활성/전체 데이터를 rl_portfolio_v1 미러에 반영 */
  try { syncMirror(); } catch (e) {}

  if (root.addEventListener) {
    root.addEventListener("storage", function (ev) {
      if (!ev || (ev.key !== ACTIVE_KEY && ev.key !== LIST_KEY)) return;
      try { syncMirror(); } catch (e) {}
      emit("storage");
    });
  }
})(typeof window !== "undefined" ? window : this);
