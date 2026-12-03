/* 부품: 캘린더 화면 — 월 보기. 일정을 끌어 다른 날짜로, 빈 칸 더블클릭으로 새 일정, 날짜를 누르면 오른쪽에 그날 목록. */
(function (K) {
  var h = K.h, D = K.D, U = K.util;
  function shiftMonth(ctx, n) { var y = ctx.month[0], m = ctx.month[1] + n; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } ctx.setMonth([y, m]); }
  K.register({
    id: 'view.calendar', slot: 'view', route: 'calendar', name: '캘린더', order: 20,
    description: '월 달력. 드래그로 날짜 이동, 더블클릭으로 새 일정, 오른쪽에 고른 날의 일정·마감 할 일.',
    options: [{ key: 'maxPerDay', label: '칸마다 보일 일정 수', type: 'select', choices: [[2, '2개'], [3, '3개'], [4, '4개']], default: 3 },
              { key: 'agenda', label: '오른쪽 날짜 목록', type: 'toggle', default: true }],
    title: function (ctx) { return ctx.month[0] + '년 ' + ctx.month[1] + '월'; },
    nav: { shift: shiftMonth, today: function (ctx) { ctx.setCursor(ctx.today); } },
    component: function CalendarView(p) {
      var ctx = p.ctx, ui = ctx.ui, y = ctx.month[0], m = ctx.month[1], sel = ctx.cursor;
      var prefix = y + '-' + U.pad(m) + '-';
      var map = {};
      ctx.events.filter(function (e) { return e.date.indexOf(prefix) === 0; }).sort(U.byTime).forEach(function (e) {
        var d = +e.date.slice(8); (map[d] = map[d] || []).push({ id: e.id, title: e.title, category: e.category, time: e.allDay ? '종일' : e.start, done: e.done,
          onClick: function (ev) { ev.stopPropagation(); ctx.editEvent(e); } });
      });
      var todayNum = ctx.today.indexOf(prefix) === 0 ? +ctx.today.slice(8) : undefined;
      var selNum = sel.indexOf(prefix) === 0 ? +sel.slice(8) : undefined;
      var dayEvents = ctx.events.filter(function (e) { return e.date === sel; }).sort(U.byTime);
      var dayTasks = ctx.tasks.filter(function (t) { return t.due === sel; });
      function pick(d) { var s = prefix + U.pad(d); ctx.setCursor(s); }
      return h('div', { className: 'cal-layout' + (p.opts.agenda ? '' : ' no-agenda') },
        h('div', { onDoubleClick: function (ev) {
            var cell = ev.target.closest('.db-day'); if (!cell || cell.classList.contains('is-out') || ev.target.closest('.db-chip-inline')) return;
            ctx.newEvent({ date: prefix + U.pad(+cell.querySelector('.db-day-num').textContent) });
          } },
          h(D.MonthCalendar, { key: prefix + ctx.version + '-' + selNum, year: y, month: m, today: todayNum, selected: selNum, events: map, maxPerDay: +p.opts.maxPerDay || 3,
            onSelect: pick, onMore: pick,
            onMove: function (mv) {
              var e = ctx.allEvents.filter(function (x) { return x.id === mv.event.id; })[0];
              if (e) ctx.updateEvent(Object.assign({}, e, { date: prefix + U.pad(mv.to) }), e.title + ' → ' + m + '월 ' + mv.to + '일');
            } }),
          h('p', { className: 'hint', style: { margin: 'var(--space-2) 0 0' } }, '일정을 끌어 다른 날짜로 옮기고, 빈 칸을 더블클릭하면 새 일정을 만들어요.')),
        p.opts.agenda && h('aside', { className: 'agenda', 'aria-label': U.dayLabel(sel) + ' 일정' },
          h('div', { className: 'agenda-head' }, U.dayLabel(sel),
            h('div', { style: { display: 'flex', gap: 4 } },
              h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () { ctx.go('day', { date: sel }); } }, '일정표 보기'),
              h(D.Button, { size: 'sm', onClick: function () { ctx.newEvent({ date: sel }); } }, '+ 일정'))),
          dayEvents.length ? h(ui.Agenda, { events: dayEvents, onOpen: ctx.editEvent }) : h('div', { className: 'empty' }, '일정이 없어요.'),
          dayTasks.length > 0 && h('div', null,
            h('div', { className: 'side-label', style: { margin: 'var(--space-3) var(--space-4) var(--space-1)' } }, '이날 마감인 할 일'),
            dayTasks.map(function (t) {
              return h('button', { key: t.id, type: 'button', className: 'agenda-item' + (t.done ? ' is-done' : ''), onClick: function () { ctx.editTask(t); } },
                h('span', { className: 'db-dot db-dot-' + t.category }), h('span', { className: 't' }, t.title), h('span', { className: 'm' }, t.done ? '완료' : U.CAT[t.category]));
            }))));
    }
  });
})(DaybookKit);
