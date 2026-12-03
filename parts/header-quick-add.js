/* 부품: 빠른 추가 버튼(상단) — "+ 할 일", "+ 일정". */
(function (K) {
  var h = K.h, D = K.D;
  K.register({
    id: 'header.quick-add', slot: 'header', name: '빠른 추가 버튼', order: 10,
    description: '상단 막대의 + 할 일 / + 일정 버튼.',
    component: function QuickAdd(p) {
      var ctx = p.ctx;
      return h('div', { className: 'db-row', style: { padding: 0, gap: 'var(--space-2)' } },
        h(D.Button, { onClick: function () { ctx.newTask({}); }, title: '할 일 추가 (T)' }, '+ 할 일'),
        h(D.Button, { variant: 'primary', onClick: function () { ctx.newEvent({}); }, title: '일정 추가 (N)' }, '+ 일정'));
    }
  });
})(DaybookKit);
