/* 부품: 테마 설정 — 라이트/다크와 강조색 5종. */
(function (K) {
  var h = K.h, D = K.D;
  K.register({
    id: 'settings.theme', slot: 'settings', name: '테마', order: 10,
    description: '라이트·다크 모드와 강조색.',
    component: function Theme(p) {
      var ctx = p.ctx, s = ctx.settings;
      return h(D.ThemePicker, { mode: s.mode, accent: s.accent, onChange: function (t) { ctx.setSettings({ mode: t.mode, accent: t.accent }); } });
    }
  });
})(DaybookKit);
