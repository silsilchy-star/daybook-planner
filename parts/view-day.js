/* 부품: 일정표 화면(하루 시간표) — 시간 그리드. 일정을 끌어 시간 이동, 아래 가장자리로 길이 조절(15분 단위), 빈 시간 더블클릭으로 새 일정. */
(function (K) {
  var h = K.h, D = K.D, U = K.util;
  K.register({
    id: 'view.day', slot: 'view', route: 'day', name: '일정표', order: 30,
    description: '하루 시간표. 드래그로 시간·길이 변경.',
    options: [{ key: 'from', label: '기본 시작 시각', type: 'select', choices: [[6, '6시'], [7, '7시'], [8, '8시'], [9, '9시']], default: 7 },
              { key: 'to', label: '기본 끝 시각', type: 'select', choices: [[18, '18시'], [20, '20시'], [22, '22시'], [24, '24시']], default: 22 }],
    title: function (ctx) { return U.dayLabel(ctx.cursor) + (ctx.cursor === ctx.today ? ' · 오늘' : ''); },
    count: function (ctx) { return ctx.events.filter(function (e) { return e.date === ctx.today; }).length; },
    onNav: function (ctx, already) { return already ? null : { date: ctx.today }; },
    nav: { shift: function (ctx, n) { ctx.setCursor(U.addDays(ctx.cursor, n)); }, today: function (ctx) { ctx.setCursor(ctx.today); } },
    component: function DayView(p) {
      var ctx = p.ctx, list = ctx.events.filter(function (e) { return e.date === ctx.cursor; });
      var allDay = list.filter(function (e) { return e.allDay; }), timed = list.filter(function (e) { return !e.allDay; });
      var r = ctx.ui.Timeline.range(timed, +p.opts.from || 7, +p.opts.to || 22);
      return h('div', { className: 'day-wrap' },
        h('div', { className: 'day-card' },
          h('div', { className: 'allday' }, h('span', { className: 'hint', style: { width: 48 } }, '종일'),
            allDay.length ? allDay.map(function (e) { return h(D.EventChip, { key: e.id, layout: 'inline', category: e.category, title: e.title, done: e.done, onClick: function () { ctx.editEvent(e); } }); })
              : h('span', { className: 'hint' }, '없음')),
          h(ctx.ui.Timeline, { key: ctx.cursor + ctx.version, date: ctx.cursor, events: timed, startHour: r[0], endHour: Math.min(24, r[1]), now: ctx.now, hourHeight: 48,
            onEdit: ctx.editEvent, onUpdate: ctx.updateEvent, onCreate: ctx.newEvent })),
        h('p', { className: 'hint' }, '일정을 끌어 시간을 옮기고, 아래 가장자리를 끌어 길이를 바꿔요(15분 단위). 빈 시간을 더블클릭하면 새 일정, 일정을 누르면 편집.'));
    }
  });
})(DaybookKit);
