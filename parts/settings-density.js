/* 부품: 대시보드 간격 설정 — 좁게·보통·넓게. */
(function (K) {
  var h = K.h, D = K.D;
  K.register({
    id: 'settings.density', slot: 'settings', name: '대시보드 간격', order: 20,
    description: '대시보드 격자 간격.',
    component: function Density(p) {
      var ctx = p.ctx;
      return h(D.ViewSwitch, { key: ctx.settings.density, label: '간격', value: ctx.settings.density, onChange: function (v) { ctx.setSettings({ density: v }); },
        options: [{ value: 'compact', label: '좁게' }, { value: 'comfortable', label: '보통' }, { value: 'spacious', label: '넓게' }] });
    }
  });
})(DaybookKit);
