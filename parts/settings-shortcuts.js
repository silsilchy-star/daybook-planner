/* 부품: 단축키 안내 — 켜진 부품들이 가진 단축키를 모아 보여준다. */
(function (K) {
  var h = K.h;
  K.register({
    id: 'settings.shortcuts', slot: 'settings', name: '단축키', order: 90,
    description: '지금 쓸 수 있는 단축키 목록(부품이 늘면 자동으로 늘어남).',
    component: function Shortcuts(p) {
      var list = K.commands(p.ctx);
      return h('div', { className: 'hint shortcut-list' },
        list.map(function (c) { return h('span', { key: c.key + c.label }, h('kbd', null, c.key.toUpperCase()), ' ', c.label); }),
        h('span', null, h('kbd', null, '←/→'), ' 이전/다음'));
    }
  });
})(DaybookKit);
