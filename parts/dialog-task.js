/* 부품: 할 일 대화상자 — 할 일 추가·편집·삭제. 단축키 T. */
(function (K) {
  var h = K.h, D = K.D, U = K.util, R = K.R;
  K.register({
    id: 'dialog.task', slot: 'dialog', name: '할 일 편집 창', order: 20, required: true,
    description: '할 일 제목·분류·마감일·우선순위·메모를 넣고 고친다.',
    commands: [{ key: 't', label: '할 일 추가', run: function (ctx) { ctx.newTask({}); } }],
    component: function TaskDialog(p) {
      var ctx = p.ctx, ui = ctx.ui, t = p.item || {}, isNew = !t.id;
      var st = R.useState(Object.assign({ title: '', category: ctx.categories[0].id, due: '', priority: 'normal', note: '', done: false }, t));
      var f = st[0], set = function (k, v) { var n = Object.assign({}, f); n[k] = v; st[1](n); };
      var cats = Object.keys(U.CAT).map(function (c) { return { value: c, label: U.CAT[c] }; });
      return h(ui.Sheet, { title: isNew ? '할 일 추가' : '할 일 편집', onClose: p.onClose,
          onSubmit: function () { if (!f.title.trim()) return; ctx.saveTask(Object.assign({}, f, { title: f.title.trim(), id: f.id || U.uid(), due: f.due || undefined })); p.onClose(); },
          footer: ui.SaveFooter({ onClose: p.onClose, disabled: !f.title.trim(), onDelete: !isNew && function () { ctx.deleteTask(f); p.onClose(); } }) },
        h(ui.Field, { label: '할 일' }, h('input', { className: 'input', value: f.title, placeholder: '예: 회의록 공유', onChange: function (ev) { set('title', ev.target.value); } })),
        h('div', { className: 'field-row' },
          h(ui.Field, { label: '분류' }, h(D.ViewSwitch, { label: '분류', value: f.category, onChange: function (v) { set('category', v); }, options: cats })),
          h(ui.Field, { label: '마감일 (선택)' }, h('input', { className: 'input', type: 'date', value: f.due || '', onChange: function (ev) { set('due', ev.target.value); } }))),
        h(ui.Field, { label: '우선순위' }, h(D.ViewSwitch, { label: '우선순위', value: f.priority || 'normal', onChange: function (v) { set('priority', v); }, options: [{ value: 'normal', label: '보통' }, { value: 'high', label: '높음' }] })),
        h(ui.Field, { label: '메모 (선택)' }, h('textarea', { className: 'textarea', value: f.note || '', onChange: function (ev) { set('note', ev.target.value); } })),
        !isNew && h(ui.Check, { label: '완료', checked: f.done, onChange: function (v) { set('done', v); } }));
    }
  });
})(DaybookKit);
