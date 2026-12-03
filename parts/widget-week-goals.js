/* 부품: 이번 주 목표 위젯 — 이번 주(월–일) 마감 할 일의 업무·개인별 완료 막대. */
(function (K) {
  var h = K.h, D = K.D, U = K.util;
  K.register({
    id: 'widget.week-goals', slot: 'widget', name: '이번 주 목표', order: 40, span: 5,
    description: '이번 주 마감 할 일의 업무·개인 진행률.',
    component: function WeekGoals(p) {
      var ctx = p.ctx, wk = U.weekRange(ctx.today);
      function stat(cat) {
        var l = ctx.allTasks.filter(function (t) { return t.due && t.due >= wk[0] && t.due <= wk[1] && t.category === cat; });
        return { done: l.filter(function (t) { return t.done; }).length, total: l.length };
      }
      var w = stat('work'), ps = stat('personal');
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' } },
        h(D.ProgressBar, { label: '업무', value: w.done, max: w.total || 1, valueText: w.done + ' / ' + w.total, tone: 'work' }),
        h(D.ProgressBar, { label: '개인', value: ps.done, max: ps.total || 1, valueText: ps.done + ' / ' + ps.total, tone: 'personal' }),
        h('div', { className: 'hint' }, '이번 주(월–일) 마감인 할 일 기준'));
    }
  });
})(DaybookKit);
