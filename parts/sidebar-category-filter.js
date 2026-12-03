/* 부품: 분류 필터(사이드바) — 업무·개인을 켜고 끄면 모든 화면에 바로 반영된다. */
(function (K) {
  var h = K.h, U = K.util;
  K.register({
    id: 'sidebar.category-filter', slot: 'sidebar', name: '분류', order: 20,
    description: '업무·개인 일정과 할 일을 보이거나 숨긴다.',
    component: function CategoryFilter(p) {
      var ctx = p.ctx, cats = ctx.settings.cats;
      return h('div', { className: 'cat-filter' }, Object.keys(U.CAT).map(function (c) {
        return h('label', { key: c }, h('input', { type: 'checkbox', 'aria-label': U.CAT[c] + ' 보기', checked: !!cats[c],
            onChange: function (e) { var n = Object.assign({}, cats); n[c] = e.target.checked; ctx.setSettings({ cats: n }); } }),
          h('span', { className: 'db-dot db-dot-' + c }), U.CAT[c]);
      }));
    }
  });
})(DaybookKit);
