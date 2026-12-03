/* 부품: 일정 대화상자 — 일정 추가·편집·삭제. 단축키 N. */
(function (K) {
  var h = K.h, D = K.D, U = K.util, R = K.R;
  K.register({
    id: 'dialog.event', slot: 'dialog', name: '일정 편집 창', order: 10, required: true,
    description: '일정 제목·분류·날짜·시간·장소를 넣고 고친다.',
    commands: [{ key: 'n', label: '일정 추가', run: function (ctx) { ctx.newEvent({}); } }],
    component: function EventDialog(p) {
      var ctx = p.ctx, ui = ctx.ui, e = p.item || {}, isNew = !e.id;
      var st = R.useState(Object.assign({ title: '', category: ctx.categories[0].id, date: ctx.today, start: '09:00', end: '10:00', location: '', allDay: false, done: false }, e));
      var f = st[0], set = function (k, v) { var n = Object.assign({}, f); n[k] = v; if (k === 'start' && U.hm(n.end) <= U.hm(v)) n.end = U.fmtHM(Math.min(24, U.hm(v) + 1)); st[1](n); };
      var bad = !f.allDay && U.hm(f.end) <= U.hm(f.start);
      var cats = Object.keys(U.CAT).map(function (c) { return { value: c, label: U.CAT[c] }; });
      return h(ui.Sheet, { title: isNew ? '일정 추가' : '일정 편집', onClose: p.onClose,
          onSubmit: function () { if (!f.title.trim() || bad) return; ctx.saveEvent(Object.assign({}, f, { title: f.title.trim(), id: f.id || U.uid() })); p.onClose(); },
          footer: ui.SaveFooter({ onClose: p.onClose, disabled: !f.title.trim() || bad, onDelete: !isNew && function () { ctx.deleteEvent(f); p.onClose(); } }) },
        h(ui.Field, { label: '제목' }, h('input', { className: 'input', value: f.title, placeholder: '예: 3분기 리뷰 회의', onChange: function (ev) { set('title', ev.target.value); } })),
        h('div', { className: 'field-row' },
          h(ui.Field, { label: '분류' }, h(D.ViewSwitch, { label: '분류', value: f.category, onChange: function (v) { set('category', v); }, options: cats })),
          h(ui.Field, { label: '날짜' }, h('input', { className: 'input', type: 'date', value: f.date, required: true, onChange: function (ev) { ev.target.value && set('date', ev.target.value); } }))),
        h(ui.Check, { label: '종일', checked: f.allDay, onChange: function (v) { set('allDay', v); } }),
        !f.allDay && h('div', { className: 'field-row' },
          h(ui.Field, { label: '시작' }, h('input', { className: 'input', type: 'time', step: 60, value: f.start, onChange: function (ev) { ev.target.value && set('start', ev.target.value); } })),
          h(ui.Field, { label: '종료' }, h('input', { className: 'input', type: 'time', step: 60, value: f.end === '24:00' ? '23:59' : f.end, title: f.end === '24:00' ? '자정(24:00)까지' : undefined, onChange: function (ev) { ev.target.value && set('end', ev.target.value); } }))),
        bad && h('div', { className: 'hint', style: { color: 'var(--danger)' } }, '종료 시각이 시작보다 늦어야 해요.'),
        h(ui.Field, { label: '장소 (선택)' }, h('input', { className: 'input', value: f.location || '', onChange: function (ev) { set('location', ev.target.value); } })),
        !isNew && h(ui.Check, { label: '끝난 일정으로 표시', checked: f.done, onChange: function (v) { set('done', v); } }));
    }
  });
})(DaybookKit);
