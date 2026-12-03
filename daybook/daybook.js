/* @ds-bundle: {"format":4,"namespace":"Daybook","components":[{"name":"Button"},{"name":"Badge"},{"name":"ViewSwitch"},{"name":"ThemePicker"},{"name":"DashboardGrid"},{"name":"Panel"},{"name":"StatCard"},{"name":"ProgressBar"},{"name":"EventChip"},{"name":"TaskItem"},{"name":"TaskList"},{"name":"MonthCalendar"},{"name":"DayTimeline"}]} */
(function () {
  var R = window.React, h = R.createElement;
  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }
  function omit(o, keys) { var r = {}; for (var k in o) if (keys.indexOf(k) < 0) r[k] = o[k]; return r; }
  var CAT_LABEL = { work: '업무', personal: '개인' };

  /* ---------- Button / Badge / ViewSwitch ---------- */
  function Button(p) {
    var v = p.variant || 'secondary', s = p.size || 'md';
    return h('button', Object.assign({ type: 'button' }, omit(p, ['variant', 'size', 'className', 'children']), {
      className: cx('db-btn', 'db-btn-' + v, s === 'sm' && 'db-btn-sm', p.className)
    }), p.children);
  }

  function Badge(p) {
    var tone = p.tone || 'neutral';
    return h('span', { className: cx('db-badge', 'db-badge-' + tone) },
      CAT_LABEL[tone] && h('span', { className: 'db-dot db-dot-' + tone, 'aria-hidden': true }),
      p.children);
  }

  function ViewSwitch(p) {
    var opts = p.options || [{ value: 'month', label: '월' }, { value: 'week', label: '주' }, { value: 'day', label: '일' }];
    var st = R.useState(p.value || opts[0].value), cur = p.value !== undefined && p.onChange ? p.value : st[0];
    return h('div', { className: 'db-switch', role: 'tablist', 'aria-label': p.label || '보기 전환' },
      opts.map(function (o) {
        var on = o.value === cur;
        return h('button', { key: o.value, type: 'button', role: 'tab', 'aria-selected': on,
          className: cx('db-switch-opt', on && 'is-on'),
          onClick: function () { st[1](o.value); p.onChange && p.onChange(o.value); } }, o.label);
      }));
  }

  /* ---------- ThemePicker: mode + accent preset ---------- */
  var ACCENTS = {
    teal:   { label: '청록', light: ['#0e6857', '#dcf1ea', '#ffffff'], dark: ['#4fcfb3', '#123029', '#0b1a16'] },
    indigo: { label: '남색', light: ['#3a4bb8', '#e4e7f8', '#ffffff'], dark: ['#9eabff', '#1c2350', '#10142e'] },
    plum:   { label: '자두', light: ['#86357a', '#f5e3f1', '#ffffff'], dark: ['#eb9edb', '#3a1834', '#240f20'] },
    olive:  { label: '올리브', light: ['#56650f', '#ebf0d4', '#ffffff'], dark: ['#c4d76c', '#2a3110', '#171c06'] },
    graphite: { label: '흑연', light: ['#3c4452', '#e6e8ec', '#ffffff'], dark: ['#c2c9d6', '#2a2f38', '#15171b'] }
  };
  function applyTheme(target, mode, accent) {
    var el = target || document.documentElement, a = ACCENTS[accent] || ACCENTS.teal, v = a[mode] || a.light;
    el.setAttribute('data-theme', mode);
    el.style.setProperty('--accent', v[0]); el.style.setProperty('--accent-soft', v[1]); el.style.setProperty('--on-accent', v[2]);
    el.style.setProperty('--focus-ring', '0 0 0 2px var(--surface), 0 0 0 4px ' + v[0]);
  }
  function ThemePicker(p) {
    var ms = R.useState(p.mode || 'light'), as = R.useState(p.accent || 'teal');
    var ref = R.useRef(null);
    R.useEffect(function () {
      var target = p.scope === 'local' && ref.current ? ref.current.closest('[data-db-theme-scope]') : document.documentElement;
      applyTheme(target, ms[0], as[0]);
      p.onChange && p.onChange({ mode: ms[0], accent: as[0] });
    }, [ms[0], as[0]]);
    return h('div', { className: 'db-theme', ref: ref },
      h(ViewSwitch, { label: '밝기', value: ms[0], onChange: ms[1], options: [{ value: 'light', label: '라이트' }, { value: 'dark', label: '다크' }] }),
      h('div', { className: 'db-swatches', role: 'radiogroup', 'aria-label': '강조색' },
        Object.keys(ACCENTS).map(function (k) {
          var on = k === as[0], c = ACCENTS[k][ms[0]][0];
          return h('button', { key: k, type: 'button', role: 'radio', 'aria-checked': on, 'aria-label': ACCENTS[k].label, title: ACCENTS[k].label,
            className: cx('db-swatch', on && 'is-on'), style: { background: c }, onClick: function () { as[1](k); } });
        })));
  }

  /* ---------- DashboardGrid / Panel: density-controlled layout ---------- */
  var GAP = { compact: 'var(--grid-gap-compact)', comfortable: 'var(--grid-gap-comfortable)', spacious: 'var(--grid-gap-spacious)' };
  function DashboardGrid(p) {
    var st = R.useState(p.density || 'comfortable'), d = p.onDensityChange ? (p.density || 'comfortable') : st[0];
    var set = function (v) { st[1](v); p.onDensityChange && p.onDensityChange(v); };
    return h('div', { className: cx('db-dash', 'is-' + d), style: { '--db-gap': GAP[d] } },
      p.showDensity !== false && h('div', { className: 'db-dash-bar' },
        p.title && h('div', { className: 'db-dash-title' }, p.title),
        h(ViewSwitch, { label: '간격', value: d, onChange: set, options: [{ value: 'compact', label: '좁게' }, { value: 'comfortable', label: '보통' }, { value: 'spacious', label: '넓게' }] })),
      h('div', { className: 'db-dash-grid', style: { gridTemplateColumns: 'repeat(' + (p.columns || 12) + ', minmax(0, 1fr))' } }, p.children));
  }
  function Panel(p) {
    var span = p.span || 12, rows = p.rows;
    return h('section', { className: cx('db-panel', p.flush && 'is-flush'), style: { gridColumn: 'span ' + span, gridRow: rows ? 'span ' + rows : undefined }, 'aria-label': p.title },
      p.title && h('header', { className: 'db-panel-head' },
        h('h3', { className: 'db-panel-title' }, p.title, p.count != null && h('span', { className: 'db-panel-count' }, p.count)),
        p.action),
      h('div', { className: 'db-panel-body' }, p.children));
  }

  /* ---------- StatCard / ProgressBar ---------- */
  function StatCard(p) {
    var tone = p.tone || 'neutral';
    var Tag = p.onClick ? 'button' : 'div';
    return h(Tag, { className: cx('db-stat', p.onClick && 'is-link'), onClick: p.onClick, type: p.onClick ? 'button' : undefined },
      h('div', { className: 'db-stat-label' }, p.label),
      h('div', { className: 'db-stat-value' }, p.value, p.unit && h('span', { className: 'db-stat-unit' }, p.unit)),
      p.delta && h('div', { className: 'db-stat-delta db-tone-' + tone }, p.delta));
  }

  function ProgressBar(p) {
    var max = p.max || 100, pct = Math.max(0, Math.min(100, (p.value / max) * 100));
    var tone = p.tone || 'accent';
    return h('div', { className: 'db-progress' },
      (p.label || p.showValue !== false) && h('div', { className: 'db-progress-head' },
        h('span', null, p.label),
        p.showValue !== false && h('span', { className: 'db-num' }, p.valueText || Math.round(pct) + '%')),
      h('div', { className: 'db-progress-track', role: 'progressbar', 'aria-valuenow': p.value, 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-label': p.label },
        h('div', { className: 'db-progress-fill db-fill-' + tone, style: { width: pct + '%' } })));
  }

  /* ---------- EventChip ---------- */
  function EventChip(p) {
    var cat = p.category || 'work', layout = p.layout || 'block';
    var label = p.title + (p.time ? ', ' + p.time : '') + ', ' + (CAT_LABEL[cat] || cat);
    var common = { title: label, style: p.style, draggable: p.draggable, onDragStart: p.onDragStart, onDragEnd: p.onDragEnd, onPointerDown: p.onPointerDown, onClick: p.onClick };
    if (layout === 'inline') {
      return h('div', Object.assign(common, { className: cx('db-chip-inline', p.done && 'is-done', p.draggable && 'is-draggable', p.dragging && 'is-dragging') }),
        h('span', { className: 'db-dot db-dot-' + cat, 'aria-hidden': true }),
        p.time && h('span', { className: 'db-chip-time' }, p.time),
        h('span', { className: 'db-chip-title' }, p.title));
    }
    return h('div', Object.assign(common, { className: cx('db-chip', 'db-chip-' + cat, p.short && 'is-short', p.done && 'is-done', p.onPointerDown && 'is-draggable', p.dragging && 'is-dragging') }),
      h('div', { className: 'db-chip-title' }, p.title),
      p.time && h('div', { className: 'db-chip-time' }, p.time),
      p.location && h('div', { className: 'db-chip-meta' }, p.location),
      p.onResizeStart && h('div', { className: 'db-chip-resize', 'aria-hidden': true, onPointerDown: p.onResizeStart }));
  }

  /* ---------- TaskItem / TaskList (drag to reorder) ---------- */
  var GRIP = h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true },
    [4, 8, 12].map(function (y) { return [h('circle', { key: 'a' + y, cx: 6, cy: y, r: 1.2, fill: 'currentColor' }), h('circle', { key: 'b' + y, cx: 10, cy: y, r: 1.2, fill: 'currentColor' })]; }));
  function TaskItem(p) {
    var st = R.useState(!!p.done), done = p.onToggle ? !!p.done : st[0];
    var toggle = function () { st[1](!done); p.onToggle && p.onToggle(!done); };
    var dueTone = p.dueTone || 'neutral';
    return h('div', { className: cx('db-task', done && 'is-done', p.dragging && 'is-dragging', p.dropBefore && 'is-drop-before'),
        draggable: p.draggable, onDragStart: p.onDragStart, onDragOver: p.onDragOver, onDrop: p.onDrop, onDragEnd: p.onDragEnd },
      p.draggable && h('span', { className: 'db-grip', title: '끌어서 순서 바꾸기' }, GRIP),
      h('button', { type: 'button', role: 'checkbox', 'aria-checked': done, 'aria-label': p.title + ' 완료',
        className: 'db-check', onClick: toggle },
        h('svg', { viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true },
          h('path', { d: 'M3 8.5l3 3 7-7', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }))),
      h('div', { className: 'db-task-body' },
        h('div', { className: 'db-task-title' }, p.title),
        (p.note || p.category || p.due) && h('div', { className: 'db-task-meta' },
          p.category && h(Badge, { tone: p.category }, CAT_LABEL[p.category] || p.category),
          p.due && h(Badge, { tone: done ? 'success' : dueTone }, done ? '완료' : p.due),
          p.note && h('span', { className: 'db-task-note' }, p.note))),
      p.priority === 'high' && !done && h('span', { className: 'db-prio', title: '우선순위 높음' }, '높음'));
  }
  function TaskList(p) {
    var st = R.useState(p.tasks || []), items = st[0];
    var drag = R.useState(null), over = R.useState(null);
    var commit = function (next) { st[1](next); p.onChange && p.onChange(next); };
    return h('div', { className: 'db-tasklist', role: 'list' },
      items.map(function (t, i) {
        return h(TaskItem, Object.assign({ key: t.id || t.title }, t, {
          draggable: true, dragging: drag[0] === i, dropBefore: over[0] === i && drag[0] !== null && drag[0] !== i,
          onToggle: function (d) { commit(items.map(function (x, j) { return j === i ? Object.assign({}, x, { done: d }) : x; })); },
          onDragStart: function (e) { drag[1](i); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', t.title); } catch (_) {} },
          onDragOver: function (e) { e.preventDefault(); if (over[0] !== i) over[1](i); },
          onDrop: function (e) {
            e.preventDefault(); var from = drag[0]; if (from === null || from === i) return;
            var next = items.slice(), m = next.splice(from, 1)[0]; next.splice(from < i ? i - 1 : i, 0, m); commit(next);
          },
          onDragEnd: function () { drag[1](null); over[1](null); }
        }));
      }),
      h('div', { className: cx('db-task-tail', over[0] === items.length && 'is-drop-before'),
        onDragOver: function (e) { e.preventDefault(); over[1](items.length); },
        onDrop: function (e) { e.preventDefault(); var from = drag[0]; if (from === null) return; var next = items.slice(), m = next.splice(from, 1)[0]; next.push(m); commit(next); } }));
  }

  /* ---------- MonthCalendar (drag events between days) ---------- */
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function MonthCalendar(p) {
    var y = p.year, m = p.month;
    var first = new Date(y, m - 1, 1), start = first.getDay();
    var days = new Date(y, m, 0).getDate(), prevDays = new Date(y, m - 1, 0).getDate();
    var max = p.maxPerDay || 3;
    var evs = R.useState(p.events || {}), events = evs[0];
    var sel = R.useState(p.selected || p.today), cur = sel[0];
    var drag = R.useState(null), hover = R.useState(null);
    var cells = [], total = Math.ceil((start + days) / 7) * 7;
    for (var i = 0; i < total; i++) {
      var d = i - start + 1, inMonth = d >= 1 && d <= days;
      cells.push({ i: i, d: d, num: inMonth ? d : d < 1 ? prevDays + d : d - days, inMonth: inMonth, dow: i % 7 });
    }
    var move = function (to) {
      var g = drag[0]; if (!g || g.day === to) return;
      var next = Object.assign({}, events), src = (next[g.day] || []).slice(), ev = src.splice(g.idx, 1)[0];
      next[g.day] = src; next[to] = (next[to] || []).concat([ev]); evs[1](next);
      p.onMove && p.onMove({ event: ev, from: g.day, to: to });
    };
    return h('div', { className: cx('db-month', p.compact && 'is-compact') },
      h('div', { className: 'db-month-head' }, DOW.map(function (w, k) {
        return h('div', { key: w, className: cx('db-month-dow', k === 0 && 'is-sun') }, w);
      })),
      h('div', { className: 'db-month-grid' }, cells.map(function (c) {
        var list = c.inMonth ? (events[c.d] || []) : [];
        var isToday = c.inMonth && c.d === p.today, isSel = c.inMonth && c.d === cur;
        var dnd = c.inMonth && !p.compact ? {
          onDragOver: function (e) { e.preventDefault(); if (hover[0] !== c.d) hover[1](c.d); },
          onDragLeave: function () { if (hover[0] === c.d) hover[1](null); },
          onDrop: function (e) { e.preventDefault(); move(c.d); drag[1](null); hover[1](null); }
        } : {};
        return h('div', Object.assign({ key: c.i, className: cx('db-day', !c.inMonth && 'is-out', (c.dow === 0 || c.dow === 6) && 'is-weekend', isSel && 'is-sel', hover[0] === c.d && 'is-drop'),
            onClick: c.inMonth ? function () { sel[1](c.d); p.onSelect && p.onSelect(c.d); } : undefined }, dnd),
          h('span', { className: cx('db-day-num', isToday && 'is-today', c.dow === 0 && 'is-sun') }, c.num),
          p.compact
            ? list.length > 0 && h('div', { className: 'db-day-dots' }, list.slice(0, 3).map(function (e, k) { return h('span', { key: k, className: 'db-dot db-dot-' + e.category }); }))
            : h('div', { className: 'db-day-events' },
                list.slice(0, max).map(function (e, k) {
                  return h(EventChip, Object.assign({ key: k, layout: 'inline' }, e, {
                    draggable: true, dragging: drag[0] && drag[0].day === c.d && drag[0].idx === k,
                    onDragStart: function (ev) { ev.stopPropagation(); drag[1]({ day: c.d, idx: k }); ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', e.title); } catch (_) {} },
                    onDragEnd: function () { drag[1](null); hover[1](null); }
                  }));
                }),
                list.length > max && h('button', { type: 'button', className: 'db-day-more', onClick: function (ev) { ev.stopPropagation(); p.onMore && p.onMore(c.d); } }, '+' + (list.length - max) + '개')));
      })));
  }

  /* ---------- DayTimeline (drag to move, handle to resize, snap = 5·10·15·30분, 00–24 지원) ---------- */
  function hm(t) { var a = String(t).split(':'); return +a[0] + (+a[1] || 0) / 60; }
  function fmt(x) { var hh = Math.floor(x + 1e-6), mm = Math.round((x - hh) * 60); if (mm === 60) { hh++; mm = 0; } return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; }
  function DayTimeline(p) {
    var s = p.startHour != null ? p.startHour : 8, e = p.endHour != null ? p.endHour : 19, H = p.hourHeight || 48, SNAP = (p.snap || 15) / 60;
    // 보조선 간격: snap 이상이면서 화면에서 12px 이상 떨어지는 가장 촘촘한 값 (분)
    var grid = [5, 10, 15, 20, 30, 60].filter(function (m) { return m >= (p.snap || 15) && m % (p.snap || 15) === 0 && m / 60 * H >= 12; })[0] || 60;
    var st = R.useState(p.events || []), evs = st[0];
    var act = R.useState(null), a = act[0];
    var hours = []; for (var k = s; k <= e; k++) hours.push(k);
    var begin = function (i, mode) {
      return function (ev) {
        if (p.editable === false) return;
        ev.preventDefault(); ev.stopPropagation();
        var y0 = ev.clientY, orig = evs[i], os = hm(orig.start), oe = hm(orig.end);
        var cur = evs;
        act[1]({ i: i });
        function mv(m) {
          var dh = Math.round((m.clientY - y0) / H / SNAP) * SNAP, ns = os, ne = oe;
          if (mode === 'move') { ns = Math.min(Math.max(os + dh, s), e - (oe - os)); ne = ns + (oe - os); }
          else { ne = Math.min(Math.max(oe + dh, os + SNAP), e); }
          cur = evs.map(function (x, j) { return j === i ? Object.assign({}, x, { start: fmt(ns), end: fmt(ne) }) : x; });
          st[1](cur);
        }
        function up() {
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
          act[1](null); p.onChange && p.onChange(cur, cur[i]);
        }
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      };
    };
    return h('div', { className: cx('db-tl', a && 'is-dragging'), style: { height: (e - s) * H + 16 } },
      hours.map(function (hr) {
        return h('div', { key: hr, className: 'db-tl-row', style: { top: (hr - s) * H + 8 } },
          h('span', { className: 'db-tl-hour' }, (hr < 10 ? '0' : '') + hr + ':00'),
          h('span', { className: 'db-tl-line' }));
      }),
      grid < 60 && hours.slice(0, -1).map(function (hr) {
        // 분 표시: 글자가 겹치지 않을 만큼(28px) 떨어진 보조선에만
        var label = [5, 10, 15, 30].filter(function (m) { return m % grid === 0 && m / 60 * H >= 28; })[0];
        var subs = []; for (var m = grid; m < 60; m += grid) subs.push(m);
        return subs.map(function (m) {
          return h('div', { key: hr + ':' + m, className: 'db-tl-row is-sub' + (m === 30 ? ' is-half' : ''), style: { top: (hr - s + m / 60) * H + 8 } },
            h('span', { className: 'db-tl-hour' }, label && m % label === 0 ? ':' + (m < 10 ? '0' : '') + m : ''),
            h('span', { className: 'db-tl-line' }));
        });
      }),
      h('div', { className: 'db-tl-lane' }, evs.map(function (ev, i) {
        var top = (hm(ev.start) - s) * H + 8, ht = Math.max((hm(ev.end) - hm(ev.start)) * H - 2, 20);
        var col = ev.column || 0, cols = ev.columns || 1;
        return h(EventChip, Object.assign({ key: i }, ev, {
          time: ev.start + '–' + ev.end, dragging: a && a.i === i, short: ht < 40,
          onPointerDown: p.editable === false ? undefined : begin(i, 'move'),
          onResizeStart: p.editable === false ? undefined : begin(i, 'resize'),
          style: { position: 'absolute', top: top, height: ht, left: 'calc(' + (col / cols * 100) + '% + 2px)', width: 'calc(' + (100 / cols) + '% - 4px)' } }));
      })),
      p.now && h('div', { className: 'db-tl-now', style: { top: (hm(p.now) - s) * H + 8 }, 'aria-label': '현재 시각 ' + p.now }));
  }

  window.Daybook = Object.assign(window.Daybook || {}, {
    Button: Button, Badge: Badge, ViewSwitch: ViewSwitch, ThemePicker: ThemePicker, applyTheme: applyTheme, ACCENTS: ACCENTS, CAT_LABEL: CAT_LABEL,
    DashboardGrid: DashboardGrid, Panel: Panel, StatCard: StatCard, ProgressBar: ProgressBar,
    EventChip: EventChip, TaskItem: TaskItem, TaskList: TaskList, MonthCalendar: MonthCalendar, DayTimeline: DayTimeline
  });
})();
