/* Daybook 공용 UI 조각 — 여러 부품이 함께 쓰는 블록. 부품에서는 ctx.ui.<이름>으로 쓴다.
 * Sheet(대화상자 틀) · Field(입력 칸 제목) · Check(체크박스) · Agenda(일정 목록) · Timeline(끌어 옮기는 하루 시간표) · TaskListBox(끌어 정렬하는 할 일 목록)
 */
(function (K) {
  'use strict';
  var R = K.R, h = K.h, D = K.D, U = K.util, useEffect = R.useEffect, useRef = R.useRef;

  /* 대화상자 틀: 열리면 첫 입력 칸에 커서, Esc·바깥 클릭으로 닫힘 */
  function Sheet(p) {
    var ref = useRef(null);
    useEffect(function () {
      var d = ref.current; if (d && !d.open) d.showModal();
      var first = d.querySelector('.sheet-body input:not([type=checkbox]), .sheet-body textarea, .sheet-body button');
      if (first) first.focus();
      var onCancel = function (e) { e.preventDefault(); p.onClose(); };
      d.addEventListener('cancel', onCancel);
      return function () { d.removeEventListener('cancel', onCancel); };
    }, []);
    return h('dialog', { className: 'sheet' + (p.wide ? ' is-wide' : ''), ref: ref, 'aria-label': p.title,
        onMouseDown: function (e) { if (e.target === ref.current) p.onClose(); } },
      h('form', { method: 'dialog', onSubmit: function (e) { e.preventDefault(); p.onSubmit && p.onSubmit(e); } },
        h('div', { className: 'sheet-head' }, h('h2', null, p.title),
          h(D.Button, { variant: 'ghost', size: 'sm', onClick: p.onClose, 'aria-label': '닫기' }, '✕')),
        h('div', { className: 'sheet-body' }, p.children),
        p.footer && h('div', { className: 'sheet-foot' }, p.footer)));
  }
  function Field(p) { return h('label', { className: 'field' }, h('span', null, p.label), p.children); }
  function Check(p) {
    return h('div', { className: 'cat-filter' }, h('label', null,
      h('input', { type: 'checkbox', checked: !!p.checked, onChange: function (e) { p.onChange(e.target.checked); } }), p.label));
  }
  function SaveFooter(p) {
    return [
      p.onDelete && h(D.Button, { key: 'd', variant: 'danger', onClick: p.onDelete }, '삭제'),
      h('div', { key: 'r', className: 'right' },
        h(D.Button, { onClick: p.onClose }, '취소'),
        h(D.Button, { variant: 'primary', type: 'submit', disabled: p.disabled }, '저장'))
    ];
  }

  function Agenda(p) {
    return h('div', { className: 'agenda-list' }, p.events.map(function (e) {
      return h('button', { key: e.id, type: 'button', className: 'agenda-item' + (e.done ? ' is-done' : ''), onClick: function () { p.onOpen(e); } },
        h('span', { className: 'db-dot db-dot-' + e.category }),
        h('span', { className: 't' }, e.title),
        h('span', { className: 'm' }, (p.withDate ? U.dayLabel(e.date) + ' · ' : '') + (e.allDay ? '종일' : e.start + '–' + e.end) + ' · ' + U.CAT[e.category] + (e.location ? ' · ' + e.location : '')));
    }));
  }

  /* 하루 시간표: 끌어서 이동·길이 조절(snap분 단위), 끌지 않고 누르면 편집, 빈 곳 더블클릭으로 새 일정(1시간, 24:00까지) */
  function Timeline(p) {
    var H = p.hourHeight || 48, wrap = useRef(null);
    var evs = U.layoutColumns(p.events).map(function (e) {
      return { id: e.id, title: e.title, category: e.category, start: e.start, end: e.end, location: e.location, done: e.done, column: e.column, columns: e.columns };
    });
    return h('div', { ref: wrap,
        onDoubleClick: function (ev) {
          if (ev.target.closest('.db-chip')) return;
          var tl = wrap.current.querySelector('.db-tl'), y = ev.clientY - tl.getBoundingClientRect().top - 8;
          var snap = (p.snap || 30) / 60, hr = p.startHour + Math.max(0, y) / H;
          var s = Math.min(Math.floor(hr / snap) * snap, (p.endHour || 24) - snap), en = Math.min(s + 1, p.endHour || 24);
          var st = U.fmtHM(s); en = U.fmtHM(en);
          p.onCreate({ date: p.date, start: st, end: en });
        } },
      h(D.DayTimeline, { events: evs, startHour: p.startHour, endHour: p.endHour, hourHeight: H, snap: p.snap, now: p.date === U.todayStr() ? p.now : undefined,
        onChange: function (cur, changed) {
          var orig = p.events.filter(function (e) { return e.id === changed.id; })[0]; if (!orig) return;
          if (orig.start === changed.start && orig.end === changed.end) p.onEdit(orig);
          else p.onUpdate(Object.assign({}, orig, { start: changed.start, end: changed.end }), changed.title + ' → ' + changed.start + '–' + changed.end);
        } }));
  }
  // 일정 목록에 맞춰 시간표 범위(시작·끝 시)를 넓힌다
  Timeline.range = function (events, s0, e0) {
    events.forEach(function (e) { s0 = Math.min(s0, Math.floor(U.hm(e.start))); e0 = Math.max(e0, Math.ceil(U.hm(e.end))); });
    return [s0, e0];
  };

  /* 할 일 목록: 끌어 순서 변경, 체크로 완료, 더블클릭으로 편집 */
  function TaskListBox(p) {
    var views = p.shown.map(function (t) { return U.taskView(t, p.today); });
    var ids = p.shown.map(function (t) { return t.id; });
    return h('div', { title: '끌어서 순서 변경 · 더블클릭해 편집',
        onDoubleClick: function (ev) {
          var row = ev.target.closest('.db-task'); if (!row || ev.target.closest('.db-check')) return;
          var i = Array.prototype.indexOf.call(row.parentNode.querySelectorAll('.db-task'), row);
          if (i >= 0) p.onEdit(p.shown[i]);
        } },
      h(D.TaskList, { tasks: views, onChange: function (next) {
        var toggled = next.filter(function (n) { var o = p.shown.filter(function (t) { return t.id === n.id; })[0]; return o && !!o.done !== n.done; })[0];
        p.onCommit(U.mergeSubset(p.all, ids, next), toggled ? (toggled.done ? '완료: ' : '다시 할 일: ') + toggled.title : '순서를 바꿨어요');
      } }));
  }

  /* 끌어서 순서를 바꾸는 단순 목록 (창작마당 등) */
  function SortList(p) {
    var drag = R.useState(null), over = R.useState(null);
    return h('div', { className: 'sort-list' }, p.items.map(function (it, i) {
      return h('div', { key: it.key, className: 'sort-row' + (over[0] === i ? ' is-over' : '') + (drag[0] === i ? ' is-drag' : ''), draggable: true,
          onDragStart: function (e) { drag[1](i); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', it.key); } catch (_) {} },
          onDragOver: function (e) { e.preventDefault(); if (over[0] !== i) over[1](i); },
          onDrop: function (e) { e.preventDefault(); var from = drag[0]; drag[1](null); over[1](null); if (from === null || from === i) return; var keys = p.items.map(function (x) { return x.key; }); var m = keys.splice(from, 1)[0]; keys.splice(i, 0, m); p.onOrder(keys); },
          onDragEnd: function () { drag[1](null); over[1](null); } },
        h('span', { className: 'sort-grip', 'aria-hidden': true }, '⠿'), it.content);
    }));
  }

  K.ui = { Sheet: Sheet, Field: Field, Check: Check, SaveFooter: SaveFooter, Agenda: Agenda, Timeline: Timeline, TaskListBox: TaskListBox, SortList: SortList };
})(window.DaybookKit);
