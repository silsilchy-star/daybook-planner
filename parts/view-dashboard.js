/* 부품: 대시보드 화면 — 켜진 '대시보드 위젯' 부품을 12칸 격자에 놓는다. 위젯 순서·너비는 창작마당에서 바꾼다. */
(function (K) {
  var h = K.h, D = K.D, U = K.util;
  K.register({
    id: 'view.dashboard', slot: 'view', route: 'dashboard', name: '대시보드', order: 10,
    description: '오늘 한눈에 보기. 위젯 부품을 격자에 배치하고 간격(좁게·보통·넓게)을 고른다.',
    title: function () { return '대시보드'; },
    component: function Dashboard(p) {
      var ctx = p.ctx, ws = ctx.active('widget');
      return h(D.DashboardGrid, { title: U.dayLabel(ctx.today), density: ctx.settings.density, onDensityChange: function (d) { ctx.setSettings({ density: d }); } },
        ws.map(function (w) {
          var o = ctx.opts(w.id);
          return h(D.Panel, { key: w.id, span: +o.span || 6, flush: !!w.flush,
              title: typeof w.title === 'function' ? w.title(ctx, o) : (w.title || w.name),
              count: w.count ? w.count(ctx, o) : undefined, action: w.action ? w.action(ctx, o) : undefined },
            ctx.render(w));
        }),
        h('div', { key: 'edit', className: 'dash-edit', style: { gridColumn: 'span 12' } },
          h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () { ctx.open('dialog.workshop', { tab: 'widget' }); } },
            ws.length ? '위젯 고르기 · 순서 바꾸기' : '켜진 위젯이 없어요 — 위젯 고르기')));
    }
  });
})(DaybookKit);
