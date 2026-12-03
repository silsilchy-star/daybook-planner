/* 부품: 할 일 위젯 — 남은 할 일 몇 개. 끌어서 순서 변경, 체크로 완료, 더블클릭으로 편집. */
(function (K) {
  var h = K.h, D = K.D;
  K.register({
    id: 'widget.tasks', slot: 'widget', name: '할 일', order: 30, span: 5, flush: true,
    description: '남은 할 일 목록(우선 순서대로).',
    options: [{ key: 'limit', label: '보여줄 개수', type: 'select', choices: [[4, '4개'], [6, '6개'], [10, '10개']], default: 6 }],
    count: function (ctx) { return ctx.tasks.filter(function (t) { return !t.done; }).length; },
    action: function (ctx) { return h(D.Button, { variant: 'ghost', size: 'sm', onClick: function () { ctx.newTask({}); } }, '+ 할 일'); },
    component: function TasksWidget(p) {
      var ctx = p.ctx;
      var shown = ctx.tasks.filter(function (t) { return !t.done; }).slice(0, +p.opts.limit || 6);
      return shown.length
        ? h(ctx.ui.TaskListBox, { key: 'tasks' + ctx.version, all: ctx.allTasks, shown: shown, today: ctx.today, onCommit: ctx.commitTasks, onEdit: ctx.editTask })
        : h('div', { className: 'dash-empty' }, '남은 할 일이 없어요.');
    }
  });
})(DaybookKit);
