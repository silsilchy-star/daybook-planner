/* Daybook 호스트 — 데이터·설정·메모 상태를 들고, 부품에 건네줄 ctx(부품 API)를 만든다.
 * 앱(셸)과 아티팩트 미리보기가 같은 훅을 쓴다. 부품은 ctx만 통해서 앱과 이야기한다.
 * ctx 항목 설명: workshop/README.md "ctx — 부품이 쓸 수 있는 것"
 */
(function (K) {
  'use strict';
  var R = K.R, useState = R.useState, useEffect = R.useEffect, U = K.util;

  function loadData() { var d = K.storage.get(K.KEYS.data); return d && Array.isArray(d.events) && Array.isArray(d.tasks) ? d : K.seed(); }
  function loadSettings() {
    var s = Object.assign({ mode: 'light', accent: 'teal', density: 'comfortable', cats: {}, categories: K.DEFAULT_CATEGORIES, parts: {} }, K.storage.get(K.KEYS.settings) || {});
    // v1.2 이전 설정: notesOpen → panel
    if (s.panel === undefined && s.notesOpen != null) { s.panel = s.notesOpen ? 'panel.notes' : null; }
    delete s.notesOpen;
    return s;
  }
  function loadNotes() { var n = K.storage.get(K.KEYS.notes); return n && typeof n === 'object' ? n : {}; }
  function routeFromHash() { return (location.hash || '').replace('#', ''); }

  K.useHost = function (o) {
    o = o || {};
    var memory = !!K.storage.memory;
    var ds = useState(loadData), data = ds[0];
    var ss = useState(loadSettings), settings = ss[0];
    var ns = useState(loadNotes), notes = ns[0];
    var rs = useState(function () { return o.route || routeFromHash(); }), route = rs[0];
    var ps = useState({}), params = ps[0];
    var cs = useState(U.todayStr), cursor = cs[0];
    var ms = useState(function () { var d = new Date(); return [d.getFullYear(), d.getMonth() + 1]; }), month = ms[0];
    var dlg = useState(o.dialog || null);
    var toast = useState(null);
    var ver = useState(0);
    var clock = useState(U.nowHM);
    var reg = useState(0);
    var today = U.todayStr();

    useEffect(function () { K.storage.set(K.KEYS.data, data); }, [data]);
    useEffect(function () { K.storage.set(K.KEYS.notes, notes); }, [notes]);
    useEffect(function () {
      K.storage.set(K.KEYS.settings, settings);
      K.D.applyTheme(document.documentElement, settings.mode, settings.accent);
      var m = document.querySelector('meta[name=theme-color]');
      if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#0e6857';
    }, [settings]);
    useEffect(function () { var t = setInterval(function () { clock[1](U.nowHM()); }, 30000); return function () { clearInterval(t); }; }, []);
    useEffect(function () {
      if (memory) return;
      var f = function () { rs[1](routeFromHash()); }; window.addEventListener('hashchange', f);
      return function () { window.removeEventListener('hashchange', f); };
    }, []);
    useEffect(function () { return K.subscribe(function () { reg[1](function (x) { return x + 1; }); }); }, []);
    useEffect(function () { if (!toast[0]) return; var t = setTimeout(function () { toast[1](null); }, 6000); return function () { clearTimeout(t); }; }, [toast[0]]);

    function bump() { ver[1](function (x) { return x + 1; }); }
    function commit(next, msg) {
      var prev = data;
      if (next === prev) return;
      ds[1](Object.assign({}, next)); bump();
      if (msg) toast[1]({ msg: msg, undo: function () { ds[1](prev); bump(); toast[1](null); } });
    }
    function setSettings(patch) { ss[1](function (s) { return Object.assign({}, s, typeof patch === 'function' ? patch(s) : patch); }); }
    function setPart(id, patch) {
      setSettings(function (s) {
        var all = Object.assign({}, s.parts), cur = Object.assign({}, all[id]);
        if (patch.opts) patch = Object.assign({}, patch, { opts: Object.assign({}, cur.opts, patch.opts) });
        all[id] = Object.assign(cur, patch);
        return { parts: all };
      });
    }
    function ensureCat(c) { if (settings.cats[c] === false) { var n = Object.assign({}, settings.cats); n[c] = true; setSettings({ cats: n }); } }
    function upsert(list, item) { var has = list.some(function (x) { return x.id === item.id; }); return { has: has, list: has ? list.map(function (x) { return x.id === item.id ? item : x; }) : list.concat([item]) }; }
    function setCursor(date) { cs[1](date); var d = U.parse(date); ms[1]([d.getFullYear(), d.getMonth() + 1]); }

    var views = K.active('view', settings);
    var view = views.filter(function (v) { return v.route === route; })[0] || views[0] || null;
    var cats = settings.cats;
    K.applyCategories(settings.categories);
    var panelId = settings.panel !== undefined ? settings.panel : (window.innerWidth >= 1180 ? 'panel.notes' : null);
    var panel = panelId ? K.resolve(panelId, settings) : null;

    var ctx = {
      api: K.API, h: K.h, R: K.R, D: K.D, ui: K.ui, util: U, kit: K, memory: memory,
      today: today, now: clock[0], version: ver[0] + ':' + reg[0],
      data: data, sample: !!data.sample, settings: settings, notes: notes,
      allEvents: data.events, allTasks: data.tasks,
      events: data.events.filter(function (e) { return cats[e.category] !== false; }),
      tasks: data.tasks.filter(function (t) { return cats[t.category] !== false; }),
      cursor: cursor, month: month, setCursor: setCursor, setMonth: function (m) { ms[1](m); },
      view: view, route: view ? view.route : null, params: (view && params[view.route]) || {},
      setParams: function (patch) { if (!view) return; var n = Object.assign({}, params); n[view.route] = Object.assign({}, n[view.route], patch); ps[1](n); },
      go: function (r, opt) {
        opt = opt || {};
        if (opt.date) setCursor(opt.date);
        var rest = Object.assign({}, opt); delete rest.date;
        if (Object.keys(rest).length) { var n = Object.assign({}, params); n[r] = Object.assign({}, n[r], rest); ps[1](n); }
        if (memory) rs[1](r); else if (location.hash !== '#' + r) location.hash = r; else rs[1](r);
        if (o.onNavigate) o.onNavigate(r);
      },
      // 데이터 바꾸기 — 모두 되돌리기(6초) 가능
      commit: commit,
      replaceData: function (d, msg) { commit({ v: 1, events: d.events || [], tasks: d.tasks || [] }, msg); },
      saveEvent: function (e) { var r = upsert(data.events, e); commit(Object.assign({}, data, { events: r.list }), r.has ? '일정을 고쳤어요' : '일정을 추가했어요'); ensureCat(e.category); },
      updateEvent: function (e, msg) { commit(Object.assign({}, data, { events: upsert(data.events, e).list }), msg); },
      deleteEvent: function (e) { commit(Object.assign({}, data, { events: data.events.filter(function (x) { return x.id !== e.id; }) }), '일정을 지웠어요'); },
      saveTask: function (t) { var r = upsert(data.tasks, t); commit(Object.assign({}, data, { tasks: r.list }), r.has ? '할 일을 고쳤어요' : '할 일을 추가했어요'); ensureCat(t.category); },
      deleteTask: function (t) { commit(Object.assign({}, data, { tasks: data.tasks.filter(function (x) { return x.id !== t.id; }) }), '할 일을 지웠어요'); },
      commitTasks: function (list, msg) { commit(Object.assign({}, data, { tasks: list }), msg); },
      // 분류
      categories: settings.categories && settings.categories.length ? settings.categories : K.DEFAULT_CATEGORIES,
      setCategories: function (list) { setSettings({ categories: list }); },
      // 분류를 지우면 그 분류의 일정·할 일은 toId 분류로 옮긴다 (되돌리기로 함께 복구)
      removeCategory: function (id, toId) {
        var prevData = data, prevSettings = settings;
        var move = function (x) { return x.category === id ? Object.assign({}, x, { category: toId }) : x; };
        ds[1](Object.assign({}, data, { events: data.events.map(move), tasks: data.tasks.map(move) })); bump();
        var cats = Object.assign({}, settings.cats); delete cats[id];
        setSettings({ categories: ctx.categories.filter(function (c) { return c.id !== id; }), cats: cats });
        toast[1]({ msg: '분류를 지우고 일정·할 일을 「' + U.CAT[toId] + '」로 옮겼어요', undo: function () { ds[1](prevData); ss[1](prevSettings); bump(); toast[1](null); } });
      },
      // 메모
      setNote: function (date, field, text) {
        ns[1](function (all) {
          var next = Object.assign({}, all), cur = Object.assign({}, next[date]);
          cur[field] = text; cur.at = U.localISO();
          if (!(cur.start || '').trim() && !(cur.handoff || '').trim()) delete next[date]; else next[date] = cur;
          return next;
        });
      },
      replaceNotes: function (n) { ns[1](n && typeof n === 'object' ? n : {}); },
      // 설정·부품
      setSettings: setSettings, setPart: setPart,
      partState: function (id) { return K.stateOf(id, settings); },
      opts: function (id) { return K.opts(id, settings); },
      active: function (slot) { return K.active(slot, settings); },
      resolve: function (id) { return K.resolve(id, settings); },
      store: K.store,
      // 대화상자·패널·알림
      dialog: dlg[0],
      open: function (id, props) { dlg[1]({ id: id, props: props || {} }); },
      close: function () { dlg[1](null); },
      newEvent: function (seed) { dlg[1]({ id: 'dialog.event', props: { item: Object.assign({ date: cursor }, seed) } }); },
      editEvent: function (e) { dlg[1]({ id: 'dialog.event', props: { item: e } }); },
      newTask: function (seed) { dlg[1]({ id: 'dialog.task', props: { item: seed || {} } }); },
      editTask: function (t) { dlg[1]({ id: 'dialog.task', props: { item: t } }); },
      panel: panel,
      togglePanel: function (id) { setSettings({ panel: panel && (panel.id === id || panelId === id) ? null : id }); },
      toast: function (msg, undo) { toast[1]({ msg: msg, undo: undo }); },
      toastState: toast[0]
    };
    ctx.render = function (part, extra) { return K.renderPart(part, ctx, extra); };
    return ctx;
  };
})(window.DaybookKit);
