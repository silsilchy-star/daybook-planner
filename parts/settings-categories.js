/* 부품: 분류 설정 — 분류 이름·색 고치기, 추가·삭제 (사이드바 분류의 "편집"과 같은 편집기). */
(function (K) {
  var h = K.h;
  K.register({
    id: 'settings.categories', slot: 'settings', name: '분류', order: 15,
    description: '일정·할 일 분류(기본: 팀·개인)의 이름과 색을 바꾸고, 분류를 더하거나 지운다.',
    component: function CategorySettings(p) {
      return h('div', null, h(K.ui.CategoryEditor, { ctx: p.ctx }),
        h('div', { className: 'hint', style: { marginTop: 'var(--space-2)' } }, '분류를 지우면 그 분류의 일정·할 일은 첫 번째 남은 분류로 옮겨져요.'));
    }
  });
})(DaybookKit);
