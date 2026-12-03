/* 부품: 설정 창 — 켜진 '설정 항목' 부품을 차례로 보여준다. */
(function (K) {
  var h = K.h, D = K.D;
  K.register({
    id: 'dialog.settings', slot: 'dialog', name: '설정 창', order: 30, required: true,
    description: '설정 항목 부품(테마·간격·데이터·단축키 등)을 모아 보여준다.',
    component: function SettingsDialog(p) {
      var ctx = p.ctx;
      return h(ctx.ui.Sheet, { title: '설정', onClose: p.onClose, footer: h('div', { className: 'right' }, h(D.Button, { variant: 'primary', onClick: p.onClose }, '닫기')) },
        ctx.active('settings').map(function (s) {
          return h('div', { key: s.id, className: 'settings-group' }, h('div', { className: 'side-label' }, s.label || s.name), ctx.render(s));
        }),
        h('div', { className: 'hint' }, '기능을 끄고 켜거나 새 부품을 넣으려면 ',
          h('button', { type: 'button', className: 'link-btn', onClick: function () { ctx.open('dialog.workshop'); } }, '창작마당'), '을 여세요.'));
    }
  });
})(DaybookKit);
