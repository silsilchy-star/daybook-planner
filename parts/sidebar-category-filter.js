/* 부품: 분류(사이드바) — 분류별로 보이기·숨기기. "편집"을 누르면 이름·색을 고치고, 분류를 더하거나 지운다. */
(function (K) {
  var h = K.h, D = K.D, R = K.R;

  /* 분류 편집기 — 사이드바와 설정 창이 함께 쓴다 */
  function CategoryEditor(p) {
    var ctx = p.ctx, list = ctx.categories;
    var counts = {};
    ctx.allEvents.concat(ctx.allTasks).forEach(function (x) { counts[x.category] = (counts[x.category] || 0) + 1; });
    function patch(id, ch) { ctx.setCategories(list.map(function (c) { return c.id === id ? Object.assign({}, c, ch) : c; })); }
    function add() {
      var used = list.map(function (c) { return c.color; });
      var color = Object.keys(K.PALETTE).filter(function (k) { return used.indexOf(k) < 0; })[0] || 'gray';
      ctx.setCategories(list.concat([{ id: K.newCategoryId(list), name: '새 분류', color: color }]));
    }
    function remove(c) {
      var to = list.filter(function (x) { return x.id !== c.id; })[0];
      var n = counts[c.id] || 0;
      if (n && !confirm('「' + c.name + '」 일정·할 일 ' + n + '개를 「' + to.name + '」 분류로 옮기고 지울까요? 되돌리기로 복구할 수 있어요.')) return;
      ctx.removeCategory(c.id, to.id);
    }
    return h('div', { className: 'cat-edit' },
      list.map(function (c) {
        return h('div', { key: c.id, className: 'cat-edit-row' },
          h('select', { className: 'cat-color db-dot-' + c.id, value: c.color, 'aria-label': c.name + ' 색', title: '색 바꾸기',
              onChange: function (e) { patch(c.id, { color: e.target.value }); } },
            Object.keys(K.PALETTE).map(function (k) { return h('option', { key: k, value: k }, K.PALETTE[k].name); })),
          h('input', { className: 'input cat-name', value: c.name, maxLength: 12, 'aria-label': '분류 이름',
            onChange: function (e) { patch(c.id, { name: e.target.value }); },
            onBlur: function (e) { if (!e.target.value.trim()) patch(c.id, { name: '이름 없음' }); } }),
          list.length > 1 && h('button', { type: 'button', className: 'icon-btn cat-del', 'aria-label': c.name + ' 지우기', title: '지우기', onClick: function () { remove(c); } }, '✕'));
      }),
      list.length < 8 && h(D.Button, { size: 'sm', variant: 'ghost', onClick: add }, '+ 분류 추가'));
  }
  K.ui.CategoryEditor = CategoryEditor;

  K.register({
    id: 'sidebar.category-filter', slot: 'sidebar', name: '분류', label: false, order: 20,
    description: '분류별로 일정·할 일을 보이거나 숨긴다. 편집으로 이름·색 변경, 분류 추가·삭제.',
    component: function CategoryFilter(p) {
      var ctx = p.ctx, cats = ctx.settings.cats, edit = R.useState(false);
      return h('div', null,
        h('div', { className: 'side-label side-label-row' }, '분류',
          h('button', { type: 'button', className: 'link-btn side-edit', onClick: function () { edit[1](!edit[0]); } }, edit[0] ? '완료' : '편집')),
        edit[0] ? h(CategoryEditor, { ctx: ctx })
          : h('div', { className: 'cat-filter' }, ctx.categories.map(function (c) {
              return h('label', { key: c.id }, h('input', { type: 'checkbox', 'aria-label': c.name + ' 보기', checked: cats[c.id] !== false,
                  onChange: function (e) { var n = Object.assign({}, cats); n[c.id] = e.target.checked; ctx.setSettings({ cats: n }); } }),
                h('span', { className: 'db-dot db-dot-' + c.id }), c.name);
            })));
    }
  });
})(DaybookKit);
