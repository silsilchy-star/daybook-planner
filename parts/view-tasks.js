/* 부품: 관리 화면(할 일 관리) — 진행 중·지연·완료·전체 보기, 빠른 추가, 끌어서 순서 변경, 더블클릭으로 편집. */
(function (K) {
  var h = K.h, D = K.D, U = K.util;
  K.register({
    id: 'view.tasks', slot: 'view', route: 'tasks', name: '관리', order: 40,
    description: '할 일 전체를 관리하는 목록과 빠른 추가.',
    title: function () { return '관리'; },
    count: function (ctx) { return ctx.tasks.filter(function (t) { return !t.done; }).length; },
    component: function TasksView(p) {
      var ctx = p.ctx, qs = K.R.useState(''), qc = K.R.useState(null);
      var f = ctx.params.filter || 'open', today = ctx.today;
      var cat = qc[0] && U.CAT[qc[0]] ? qc[0] : ctx.categories[0].id;
      var shown = ctx.tasks.filter(function (t) {
        if (f === 'open') return !t.done;
        if (f === 'done') return t.done;
        if (f === 'overdue') return !t.done && t.due && t.due < today;
        return true;
      });
      function add() {
        var title = qs[0].trim(); if (!title) return;
        ctx.commitTasks(ctx.allTasks.concat([{ id: U.uid(), title: title, category: cat }]), '할 일을 추가했어요');
        qs[1]('');
      }
      return h('div', { className: 'tasks-wrap' },
        h('div', { className: 'tasks-bar' },
          h(D.ViewSwitch, { key: 'f' + f, label: '할 일 보기', value: f, onChange: function (v) { ctx.setParams({ filter: v }); }, options: [{ value: 'open', label: '진행 중' }, { value: 'overdue', label: '지연' }, { value: 'done', label: '완료' }, { value: 'all', label: '전체' }] }),
          h('form', { className: 'quick-add', onSubmit: function (e) { e.preventDefault(); add(); } },
            h('input', { className: 'input', value: qs[0], placeholder: '빠른 추가 — 입력 후 Enter', 'aria-label': '빠른 할 일 추가', onChange: function (e) { qs[1](e.target.value); } }),
            h('select', { className: 'select', style: { width: 84 }, value: cat, 'aria-label': '분류', onChange: function (e) { qc[1](e.target.value); } },
              ctx.categories.map(function (c) { return h('option', { key: c.id, value: c.id }, c.name); })),
            h(D.Button, { variant: 'primary', type: 'submit' }, '추가'))),
        h('div', { className: 'list-card' },
          shown.length ? h(ctx.ui.TaskListBox, { key: f + ctx.version, all: ctx.allTasks, shown: shown, today: today, onCommit: ctx.commitTasks, onEdit: ctx.editTask })
            : h('div', { className: 'empty' }, f === 'overdue' ? '지연된 할 일이 없어요.' : f === 'done' ? '아직 완료한 할 일이 없어요.' : '할 일이 없어요.')),
        h('p', { className: 'hint' }, '행을 끌어 우선순위를 바꾸고, 더블클릭하면 마감일·메모를 편집해요.'));
    }
  });
})(DaybookKit);
