/* 부품: 오늘 타임라인 위젯 — 오늘 일정을 시간표로. 끌어서 시간 이동·길이 조절, 빈 곳 더블클릭으로 새 일정. */
(function (K) {
  var h = K.h, D = K.D;
  K.register({
    id: 'widget.today-timeline', slot: 'widget', name: '오늘 타임라인', order: 20, span: 7, flush: true,
    description: '오늘 일정 시간표. 드래그로 시간·길이를 바꾼다.',
    options: [{ key: 'hourHeight', label: '한 시간 높이', type: 'select', choices: [[36, '좁게'], [44, '보통'], [56, '넓게']], default: 44 }],
    count: function (ctx) { return ctx.events.filter(function (e) { return e.date === ctx.today; }).length; },
    action: function (ctx) { return h(D.Button, { variant: 'ghost', size: 'sm', onClick: function () { ctx.newEvent({ date: ctx.today }); } }, '+ 일정'); },
    component: function TodayTimeline(p) {
      var ctx = p.ctx, ui = ctx.ui, today = ctx.today;
      var todays = ctx.events.filter(function (e) { return e.date === today; });
      var allDay = todays.filter(function (e) { return e.allDay; }), timed = todays.filter(function (e) { return !e.allDay; });
      var r = ui.Timeline.range(timed, 8, 19);
      return h('div', null,
        allDay.length > 0 && h('div', { className: 'allday' }, allDay.map(function (e) { return h(D.EventChip, { key: e.id, layout: 'inline', category: e.category, time: '종일', title: e.title, done: e.done, onClick: function () { ctx.editEvent(e); } }); })),
        h(ui.Timeline, { key: 'tl' + ctx.version, date: today, events: timed, startHour: r[0], endHour: r[1], now: ctx.now, hourHeight: +p.opts.hourHeight || 44,
          onEdit: ctx.editEvent, onUpdate: ctx.updateEvent, onCreate: ctx.newEvent }));
    }
  });
})(DaybookKit);
