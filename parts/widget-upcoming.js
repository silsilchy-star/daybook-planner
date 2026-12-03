/* 부품: 다가오는 일정 위젯 — 내일부터 며칠 안의 일정. 누르면 편집. */
(function (K) {
  var h = K.h, U = K.util;
  K.register({
    id: 'widget.upcoming', slot: 'widget', name: '다가오는 일정', order: 50, span: 7, flush: true,
    description: '앞으로 며칠 안의 일정 목록.',
    options: [{ key: 'days', label: '며칠 앞까지', type: 'select', choices: [[3, '3일'], [7, '7일'], [14, '14일']], default: 7 }],
    count: function (ctx, o) { return list(ctx, o).length; },
    component: function Upcoming(p) {
      var ctx = p.ctx, l = list(ctx, p.opts);
      return l.length ? h(ctx.ui.Agenda, { events: l, withDate: true, onOpen: ctx.editEvent })
        : h('div', { className: 'dash-empty' }, (+p.opts.days || 7) + '일 안에 잡힌 일정이 없어요.');
    }
  });
  function list(ctx, o) {
    var t = ctx.today, end = U.addDays(t, +o.days || 7);
    return ctx.events.filter(function (e) { return e.date > t && e.date <= end; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : U.byTime(a, b); }).slice(0, 8);
  }
})(DaybookKit);
