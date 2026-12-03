/* 부품: 미니 캘린더(사이드바) — 날짜를 누르면 하루 보기로. */
(function (K) {
  var h = K.h, D = K.D, U = K.util;
  K.register({
    id: 'sidebar.mini-calendar', slot: 'sidebar', name: '미니 캘린더', order: 10,
    description: '사이드바 작은 달력. 점은 그날 일정, 누르면 하루 보기.',
    component: function MiniCalendar(p) {
      var ctx = p.ctx, mp = ctx.month[0] + '-' + U.pad(ctx.month[1]) + '-', map = {};
      ctx.events.forEach(function (e) { if (e.date.indexOf(mp) === 0) { var d = +e.date.slice(8); (map[d] = map[d] || []).push({ category: e.category, title: e.title }); } });
      return h(D.MonthCalendar, { key: 'mini' + mp + ctx.version + ctx.cursor, compact: true, year: ctx.month[0], month: ctx.month[1],
        today: ctx.today.indexOf(mp) === 0 ? +ctx.today.slice(8) : undefined, selected: ctx.cursor.indexOf(mp) === 0 ? +ctx.cursor.slice(8) : undefined, events: map,
        onSelect: function (d) { ctx.go('day', { date: mp + U.pad(d) }); } });
    }
  });
})(DaybookKit);
