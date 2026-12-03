/* Daybook Kit — 부품 등록소와 공용 도구.
 * 앱의 모든 화면·위젯·패널·대화상자·설정 항목은 "부품(part)"으로 이 등록소에 올라가고,
 * 셸(core/shell.js)은 켜진 부품을 자리(slot)에 맞춰 그리기만 한다.
 * 사용자가 만든 부품(창작마당)도 같은 DaybookKit.register()로 올라간다. 규칙: workshop/README.md
 */
(function (root) {
  'use strict';
  var R = root.React, h = R.createElement, D = root.Daybook;
  var K = root.DaybookKit = root.DaybookKit || {};

  K.API = 1;            // 부품 API 버전. 부품의 api 값이 이보다 크면 설치를 막는다.
  K.R = R; K.h = h; K.D = D;

  /* ---------- 자리(slot): 부품이 들어갈 수 있는 곳 ---------- */
  K.SLOTS = {
    view: '화면',              // 사이드바 탐색에 나오는 주 화면 (route, title, nav)
    widget: '대시보드 위젯',    // 대시보드 격자 한 칸 (span, title, count, action)
    sidebar: '사이드바',        // 사이드바 섹션 (label)
    header: '상단 버튼',        // 상단 막대 오른쪽 버튼
    panel: '오른쪽 패널',       // 오른쪽에 열리는 패널 (icon, key) — 한 번에 하나
    dialog: '대화상자',         // ctx.open(id, props)로 여는 창
    settings: '설정 항목',      // 설정 창 안의 한 묶음 (label)
    command: '단축키'           // 화면 없이 commands만 가진 부품
  };

  /* ---------- 날짜·표시 도우미 ---------- */
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var a = s.split('-'); return new Date(+a[0], a[1] - 1, +a[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function diffDays(a, b) { return Math.round((parse(a) - parse(b)) / 864e5); }
  function dayLabel(s) { var d = parse(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DOW[d.getDay()] + ')'; }
  function hm(t) { var a = String(t).split(':'); return +a[0] + (+a[1] || 0) / 60; }
  // 시(소수) → 'HH:MM' (24 → '24:00')
  function fmtHM(x) { var m = Math.round(x * 60); return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function nowHM() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function todayStr() { return ymd(new Date()); }
  function weekRange(s) { var d = parse(s), off = (d.getDay() + 6) % 7; var mon = addDays(s, -off); return [mon, addDays(mon, 6)]; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function localISO() { return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString(); }
  var CAT = { work: '팀', personal: '개인' }; // 현재 분류 id → 이름. K.applyCategories가 사용자 설정으로 채운다.

  function dueInfo(due, today) {
    if (!due) return { label: null, tone: 'neutral' };
    var n = diffDays(due, today);
    if (n < 0) return { label: (-n) + '일 지남', tone: 'danger' };
    if (n === 0) return { label: '오늘 마감', tone: 'warning' };
    if (n === 1) return { label: '내일 마감', tone: 'warning' };
    return { label: 'D-' + n, tone: 'neutral' };
  }
  function taskView(t, today) {
    var d = dueInfo(t.due, today);
    return { id: t.id, title: t.title, category: t.category, due: d.label, dueTone: d.tone, priority: t.priority, note: t.note, done: !!t.done };
  }
  function byTime(a, b) { return (a.allDay ? -1 : 0) - (b.allDay ? -1 : 0) || hm(a.start) - hm(b.start); }
  // 겹치는 일정을 나란히 놓을 열 계산
  function layoutColumns(evs) {
    var list = evs.slice().sort(byTime).map(function (e) { return Object.assign({}, e); });
    var cluster = [], end = -1;
    function flush() { var n = 0; cluster.forEach(function (c) { n = Math.max(n, c.column + 1); }); cluster.forEach(function (c) { c.columns = n; }); cluster = []; }
    list.forEach(function (e) {
      var s = hm(e.start);
      if (s >= end) { flush(); end = -1; }
      var used = cluster.filter(function (c) { return hm(c.end) > s; }).map(function (c) { return c.column; });
      var col = 0; while (used.indexOf(col) >= 0) col++;
      e.column = col; cluster.push(e); end = Math.max(end, hm(e.end));
    });
    flush();
    return list;
  }
  // 걸러진 일부 목록의 새 순서·완료 상태를 전체 목록에 다시 끼워 넣는다
  function mergeSubset(full, shownIds, next) {
    var byId = {}; full.forEach(function (t) { byId[t.id] = t; });
    var k = 0;
    return full.map(function (t) {
      if (shownIds.indexOf(t.id) < 0) return t;
      var n = next[k++]; return Object.assign({}, byId[n.id], { done: !!n.done });
    });
  }
  function appendText(cur, add) { return cur && cur.trim() ? cur.replace(/\s+$/, '') + '\n\n' + add : add; }

  K.util = { DOW: DOW, CAT: CAT, pad: pad, ymd: ymd, parse: parse, addDays: addDays, diffDays: diffDays, dayLabel: dayLabel, hm: hm, fmtHM: fmtHM,
    nowHM: nowHM, todayStr: todayStr, weekRange: weekRange, uid: uid, localISO: localISO, dueInfo: dueInfo, taskView: taskView,
    byTime: byTime, layoutColumns: layoutColumns, mergeSubset: mergeSubset, appendText: appendText };

  /* ---------- 분류(카테고리): 사용자가 이름·색을 고치고 더하고 지운다 ----------
   * settings.categories = [{ id, name, color }] — id는 일정·할 일의 category 값(바꾸지 않음), color는 PALETTE 키 */
  K.PALETTE = {
    blue:   { name: '파랑', light: 'var(--work)', dark: 'var(--work)', soft: 'var(--work-soft)', token: true },
    orange: { name: '주황', light: 'var(--personal)', dark: 'var(--personal)', soft: 'var(--personal-soft)', token: true },
    green:  { name: '초록', light: '#2c7139', dark: '#7fd98e' },
    purple: { name: '보라', light: '#6b3fa0', dark: '#c4a3f0' },
    rose:   { name: '분홍', light: '#a3214f', dark: '#f29ab8' },
    teal:   { name: '청록', light: '#0b6b73', dark: '#5fd0d8' },
    gray:   { name: '회색', light: '#5c5f66', dark: '#a3a6ad' }
  };
  K.DEFAULT_CATEGORIES = [{ id: 'work', name: '팀', color: 'blue' }, { id: 'personal', name: '개인', color: 'orange' }];
  var lastCats = '';
  K.applyCategories = function (list) {
    list = list && list.length ? list : K.DEFAULT_CATEGORIES;
    var sig = JSON.stringify(list); if (sig === lastCats) return; lastCats = sig;
    Object.keys(CAT).forEach(function (k) { delete CAT[k]; });
    var labels = D.CAT_LABEL || {};
    Object.keys(labels).forEach(function (k) { delete labels[k]; });
    var light = [], dark = [], rules = [];
    list.forEach(function (c) {
      CAT[c.id] = c.name; labels[c.id] = c.name;
      var pal = K.PALETTE[c.color] || K.PALETTE.gray, id = c.id;
      var v = '--cat-' + id;
      if (pal.token) { light.push(v + ':' + pal.light + ';' + v + '-soft:' + pal.soft + ';'); }
      else {
        light.push(v + ':' + pal.light + ';' + v + '-soft:color-mix(in srgb,' + pal.light + ' 14%,#ffffff);');
        dark.push(v + ':' + pal.dark + ';' + v + '-soft:color-mix(in srgb,' + pal.dark + ' 22%,#1e2127);');
      }
      rules.push('.db-dot-' + id + ',.db-fill-' + id + '{background:var(' + v + ')}',
        '.db-badge-' + id + '{background:var(' + v + '-soft);color:var(' + v + ')}',
        '.db-chip-' + id + '{background:var(' + v + '-soft);border-color:var(' + v + ')}',
        '.db-chip-' + id + ' .db-chip-time{color:var(' + v + ')}');
    });
    var css = ':root,[data-theme="light"]{' + light.join('') + '}[data-theme="dark"]{' + dark.join('') + '}' + rules.join('');
    var el = document.getElementById('daybook-categories');
    if (!el) { el = document.createElement('style'); el.id = 'daybook-categories'; document.head.appendChild(el); }
    el.textContent = css;
  };
  K.newCategoryId = function (list) { var i = 1; while (list.some(function (c) { return c.id === 'cat' + i; })) i++; return 'cat' + i; };

  /* ---------- 저장소: 기본은 이 기기의 localStorage, 미리보기에서는 메모리 ---------- */
  K.KEYS = { data: 'daybook:data', settings: 'daybook:settings', notes: 'daybook:notes', mods: 'daybook:mods' };
  function memoryStorage() {
    var m = {};
    return { get: function (k) { return k in m ? JSON.parse(m[k]) : null; }, set: function (k, v) { if (v == null) delete m[k]; else m[k] = JSON.stringify(v); }, memory: true };
  }
  K.memoryStorage = memoryStorage;
  K.storage = memoryStorage(); // boot.js가 localStorage로 바꾼다
  // 부품 전용 저장 공간: daybook:part:<id>
  K.store = function (id) {
    var key = 'daybook:part:' + id;
    return { get: function (fb) { var v = K.storage.get(key); return v == null ? fb : v; }, set: function (v) { K.storage.set(key, v); }, key: key };
  };

  /* ---------- 예시 데이터 ---------- */
  K.seed = function () {
    var t = todayStr();
    return {
      v: 1, sample: true,
      events: [
        { id: uid(), title: '주간 스탠드업', category: 'work', date: t, start: '09:00', end: '09:30' },
        { id: uid(), title: '디자인 검토', category: 'work', date: t, start: '10:00', end: '11:30', location: 'Zoom' },
        { id: uid(), title: '점심 · 은행 업무', category: 'personal', date: t, start: '12:00', end: '13:00' },
        { id: uid(), title: '3분기 리뷰 회의', category: 'work', date: t, start: '14:00', end: '15:30', location: '회의실 B' },
        { id: uid(), title: '아이 하원 통화', category: 'personal', date: t, start: '15:00', end: '15:30' },
        { id: uid(), title: '헬스장', category: 'personal', date: addDays(t, 1), start: '19:00', end: '20:00' },
        { id: uid(), title: '고객사 미팅', category: 'work', date: addDays(t, 2), start: '09:30', end: '11:00', location: '본사 3층' },
        { id: uid(), title: '보고서 마감', category: 'work', date: addDays(t, 5), allDay: true, start: '09:00', end: '10:00' },
        { id: uid(), title: '가족 점심', category: 'personal', date: addDays(t, 6), start: '12:00', end: '14:00' }
      ],
      tasks: [
        { id: uid(), title: '분기 보고서 초안 작성', category: 'work', due: t, priority: 'high' },
        { id: uid(), title: '거래처 계약서 회신', category: 'work', due: addDays(t, -2), note: '법무팀 검토 후' },
        { id: uid(), title: '부모님 선물 주문', category: 'personal', due: addDays(t, 4) },
        { id: uid(), title: '회의록 공유', category: 'work', due: addDays(t, 1) },
        { id: uid(), title: '운동화 수선 맡기기', category: 'personal' },
        { id: uid(), title: '팀 회식 장소 예약', category: 'work', due: addDays(t, -1), done: true }
      ]
    };
  };

  /* ---------- 부품 등록소 ---------- */
  var parts = {}, seq = 0, listeners = [];
  K.errors = [];      // 등록 실패·실행 오류 기록 (창작마당에 표시)
  K._mod = null;      // 사용자 부품 파일을 실행하는 동안 그 파일의 기록
  var ID = /^[a-z0-9][a-z0-9_.-]{1,63}$/;

  function emit() { listeners.slice().forEach(function (f) { f(); }); }
  K.subscribe = function (f) { listeners.push(f); return function () { listeners = listeners.filter(function (x) { return x !== f; }); }; };

  function check(def) {
    if (!def || typeof def !== 'object') throw new Error('부품 정의가 비었어요');
    if (!ID.test(def.id || '')) throw new Error('id는 영문 소문자·숫자·._- 로 2–64자여야 해요: ' + def.id);
    if (!K.SLOTS[def.slot]) throw new Error('알 수 없는 자리(slot): ' + def.slot);
    if (!def.name) throw new Error('name(이름)이 필요해요');
    if ((def.api || 1) > K.API) throw new Error('이 앱보다 새 API(' + def.api + ')용 부품이에요. 앱을 업데이트해 주세요');
    if (def.slot === 'command' ? !Array.isArray(def.commands) : typeof def.component !== 'function') throw new Error('component(그리는 함수)가 필요해요');
    if (def.slot === 'view' && !/^[a-z0-9-]+$/.test(def.route || '')) throw new Error('화면 부품은 route(주소 이름)가 필요해요');
    var old = parts[def.id];
    if (old && old.source === 'core' && K._mod) throw new Error('기본 부품과 id가 같아요(' + def.id + '). 바꾸려면 replaces를 쓰세요');
    if (def.replaces && K._mod == null && parts[def.replaces] == null) { /* 기본 부품끼리는 순서 무관 */ }
  }

  K.register = function (def) {
    try { check(def); } catch (e) {
      K.errors.push({ id: def && def.id, mod: K._mod && K._mod.id, msg: e.message, at: Date.now() });
      if (root.console) console.warn('[Daybook 부품] 등록 실패:', e.message);
      if (K._mod) throw e;
      return null;
    }
    var p = Object.assign({ api: 1, version: '1.0.0', author: 'Daybook', description: '', order: 100, enabled: true, options: [] }, def);
    p.source = K._mod ? 'user' : 'core';
    p.mod = K._mod ? K._mod.id : null;
    p.seq = parts[p.id] ? parts[p.id].seq : seq++;
    if (p.slot === 'widget' && !p.options.some(function (o) { return o.key === 'span'; })) {
      p.options = p.options.concat([{ key: 'span', label: '너비(12칸 중)', type: 'select', choices: [[4, '4칸'], [5, '5칸'], [6, '반'], [7, '7칸'], [8, '8칸'], [12, '가득']], default: p.span || 6 }]);
    }
    parts[p.id] = p;
    if (K._mod) K._mod.parts.push(p.id);
    emit();
    return p;
  };
  K.unregister = function (id) { if (parts[id]) { delete parts[id]; emit(); } };
  K.unregisterMod = function (modId) { Object.keys(parts).forEach(function (id) { if (parts[id].mod === modId) delete parts[id]; }); emit(); };
  K.get = function (id) { return parts[id] || null; };
  K.all = function () { return Object.keys(parts).map(function (id) { return parts[id]; }).sort(function (a, b) { return a.seq - b.seq; }); };

  /* 부품별 사용자 설정: settings.parts[id] = { enabled, order, opts } */
  K.stateOf = function (id, settings) {
    var p = parts[id], s = (settings && settings.parts && settings.parts[id]) || {};
    return { enabled: p && p.required ? true : s.enabled != null ? s.enabled : !!(p && p.enabled), order: s.order != null ? s.order : p ? p.order : 100, opts: s.opts || {} };
  };
  K.opts = function (id, settings) {
    var p = parts[id], o = {}; if (!p) return o;
    p.options.forEach(function (x) { o[x.key] = x.default; });
    return Object.assign(o, K.stateOf(id, settings).opts);
  };
  // 켜진 부품 중 다른 부품을 대신하는(replaces) 것이 있으면 원래 부품은 빠진다
  function replacedSet(settings) {
    var out = {};
    K.all().forEach(function (p) { if (p.replaces && K.stateOf(p.id, settings).enabled) out[p.replaces] = p.id; });
    return out;
  }
  K.active = function (slot, settings) {
    var rep = replacedSet(settings);
    return K.all().filter(function (p) { return p.slot === slot && K.stateOf(p.id, settings).enabled && !rep[p.id]; })
      .sort(function (a, b) { return K.stateOf(a.id, settings).order - K.stateOf(b.id, settings).order || a.seq - b.seq; });
  };
  K.resolve = function (id, settings) {
    var rep = replacedSet(settings), seen = 0;
    while (rep[id] && seen++ < 8) id = rep[id];
    var p = parts[id];
    return p && K.stateOf(id, settings).enabled ? p : null;
  };

  /* ---------- 오류 격리: 부품 하나가 고장 나도 앱 전체는 살아 있게 ---------- */
  function Guard(p) { R.Component.call(this, p); this.state = { err: null }; }
  Guard.prototype = Object.create(R.Component.prototype);
  Guard.prototype.constructor = Guard;
  Guard.getDerivedStateFromError = function (e) { return { err: e }; };
  Guard.prototype.componentDidCatch = function (e) {
    var part = this.props.part;
    K.errors.push({ id: part && part.id, mod: part && part.mod, msg: String(e && e.message || e), at: Date.now() });
    if (root.console) console.error('[Daybook 부품 오류]', part && part.id, e);
  };
  Guard.prototype.render = function () {
    var self = this, part = this.props.part;
    if (!this.state.err) return this.props.children;
    return h('div', { className: 'part-error', role: 'alert' },
      h('b', null, (part ? part.name : '부품') + '에서 오류가 났어요'),
      h('span', null, String(this.state.err.message || this.state.err)),
      h('div', { className: 'db-row', style: { padding: 0 } },
        h(D.Button, { size: 'sm', onClick: function () { self.setState({ err: null }); } }, '다시 시도'),
        part && !part.required && this.props.onDisable && h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () { self.props.onDisable(part.id); } }, '이 부품 끄기')));
  };
  K.Guard = Guard;

  // 부품을 오류 격리와 함께 그린다
  K.renderPart = function (part, ctx, extra) {
    if (!part) return null;
    var props = Object.assign({ ctx: ctx, part: part, opts: ctx.opts(part.id) }, extra); delete props.key;
    return h(Guard, { key: (extra && extra.key) || part.id, part: part, onDisable: function (id) { ctx.setPart(id, { enabled: false }); ctx.toast(part.name + ' 부품을 껐어요. 창작마당에서 다시 켤 수 있어요'); } },
      h(part.component, props));
  };
})(window);
