/* 부품: 요약 위젯 — 오늘 일정·남은 할 일·이번 주 완료율·지연. 카드를 누르면 해당 목록으로 간다. */
(function (K) {
  var h = K.h, D = K.D, U = K.util;
  K.register({
    id: 'widget.summary', slot: 'widget', name: '요약', order: 10, span: 12,
    description: '숫자 카드 4개. 누르면 하루 보기·할 일 목록으로 바로 이동.',
    component: function Summary(p) {
      var ctx = p.ctx, today = ctx.today;
      var todays = ctx.events.filter(function (e) { return e.date === today; });
      var next = todays.filter(function (e) { return !e.allDay && U.hm(e.start) > U.hm(ctx.now); }).sort(U.byTime)[0];
      var open = ctx.tasks.filter(function (t) { return !t.done; });
      var overdue = open.filter(function (t) { return t.due && t.due < today; });
      var wk = U.weekRange(today);
      var week = ctx.tasks.filter(function (t) { return t.due && t.due >= wk[0] && t.due <= wk[1]; });
      var done = week.filter(function (t) { return t.done; }).length;
      return h('div', { className: 'stat-row' },
        h(D.StatCard, { label: '오늘 일정', value: todays.length, unit: '건', delta: next ? '다음 ' + next.start + ' ' + next.title : '남은 일정 없음', onClick: function () { ctx.go('day', { date: today }); } }),
        h(D.StatCard, { label: '남은 할 일', value: open.length, unit: '개', delta: open.filter(function (t) { return t.due === today; }).length + '개 오늘 마감', onClick: function () { ctx.go('tasks', { filter: 'open' }); } }),
        h(D.StatCard, { label: '이번 주 완료율', value: week.length ? Math.round(done / week.length * 100) : 0, unit: '%', delta: done + ' / ' + week.length + ' 완료', tone: 'accent', onClick: function () { ctx.go('tasks', { filter: 'all' }); } }),
        h(D.StatCard, { label: '지연된 할 일', value: overdue.length, unit: '개', delta: overdue.length ? '가장 오래된 것 ' + U.diffDays(today, overdue.map(function (t) { return t.due; }).sort()[0]) + '일' : '지연 없음', tone: overdue.length ? 'danger' : 'success', onClick: function () { ctx.go('tasks', { filter: 'overdue' }); } }));
    }
  });
})(DaybookKit);
