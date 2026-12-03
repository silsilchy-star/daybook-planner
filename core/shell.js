/* Daybook 셸 — 앱의 뼈대. 직접 기능을 갖지 않고, 켜진 부품을 자리에 맞춰 배치한다.
 *  ┌ 사이드바 ─────────┬ 상단: 제목 · 이동 · [header 부품] · [panel 버튼] ┬ 오른쪽 패널 ┐
 *  │ 탐색([view] 목록)  │                                                    │ [panel]     │
 *  │ [sidebar 부품]     │ 현재 [view] 부품                                    │             │
 *  │ 설정 · 창작마당     │                                                    │             │
 *  └───────────────────┴────────────────────────────────────────────────────┴─────────────┘
 *  [dialog] 부품은 ctx.open(id)로 위에 뜨고, 단축키는 부품의 commands에서 모은다.
 */
(function (K) {
  'use strict';
  var R = K.R, h = K.h, D = K.D, U = K.util, useState = R.useState, useEffect = R.useEffect;

  // 켜진 부품에서 단축키를 모은다: 화면은 1–9, 패널은 key, 그 밖은 commands
  K.commands = function (ctx) {
    var list = [];
    ctx.active('view').slice(0, 9).forEach(function (v, i) { list.push({ key: String(i + 1), label: v.name, part: v, run: function (c) { c.go(v.route); } }); });
    ctx.active('panel').forEach(function (p) { if (p.key) list.push({ key: p.key, label: p.name + ' 열기/닫기', part: p, run: function (c) { c.togglePanel(p.id); } }); });
    K.all().forEach(function (p) {
      if (!p.commands || !ctx.partState(p.id).enabled) return;
      p.commands.forEach(function (c) { list.push({ key: String(c.key).toLowerCase(), label: c.label, part: p, run: c.run }); });
    });
    return list;
  };

  K.brandIcon = 'icons/icon-192.png';

  K.Shell = function Shell(props) {
    var ctx = K.useHost(props);
    var side = useState(false);
    var inst = useState(null);
    var view = ctx.view;

    useEffect(function () { var f = function (e) { e.preventDefault(); inst[1](e); }; window.addEventListener('beforeinstallprompt', f); return function () { window.removeEventListener('beforeinstallprompt', f); }; }, []);
    // 단축키
    useEffect(function () {
      function onKey(e) {
        if (ctx.dialog || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
        var k = e.key.toLowerCase();
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (view && view.nav) view.nav.shift(ctx, e.key === 'ArrowLeft' ? -1 : 1); return; }
        var cmd = K.commands(ctx).filter(function (c) { return c.key === k; })[0];
        if (cmd) { e.preventDefault(); cmd.run(ctx); }
      }
      window.addEventListener('keydown', onKey); return function () { window.removeEventListener('keydown', onKey); };
    });

    var views = ctx.active('view');
    var panels = ctx.active('panel');
    var title = view ? (view.title ? view.title(ctx) : view.name) : '켜진 화면이 없어요';
    var dlg = ctx.dialog, dlgPart = dlg ? ctx.resolve(dlg.id) : null;
    var t = ctx.toastState;

    return h('div', { className: 'app' + (side[0] ? ' show-side' : '') + (ctx.panel ? ' has-panel' : '') },
      h('nav', { className: 'side', 'aria-label': '탐색' },
        h('div', { className: 'brand' }, K.brandIcon ? h('img', { src: K.brandIcon, alt: '' }) : h('span', { className: 'brand-mark', 'aria-hidden': true }), 'Daybook'),
        h('div', { className: 'nav' }, views.map(function (v, i) {
          var c = v.count ? v.count(ctx) : null;
          return h('button', { key: v.id, type: 'button', className: view === v ? 'is-on' : '', 'aria-current': view === v ? 'page' : undefined,
            title: v.name + (i < 9 ? ' (' + (i + 1) + ')' : ''), onClick: function () { side[1](false); ctx.go(v.route, v.onNav ? v.onNav(ctx, view === v) : null); } },
            v.name, c != null && h('span', { className: 'count' }, c));
        })),
        ctx.active('sidebar').map(function (p) {
          return h('div', { key: p.id, className: 'side-sec' }, p.label !== false && h('div', { className: 'side-label' }, p.label || p.name), ctx.render(p));
        }),
        h('div', { className: 'side-foot' },
          inst[0] && h(D.Button, { variant: 'primary', onClick: function () { inst[0].prompt(); inst[0].userChoice.then(function () { inst[1](null); }); } }, '앱으로 설치'),
          h(D.Button, { variant: 'ghost', onClick: function () { ctx.open('dialog.settings'); } }, '⚙ 설정 · 테마'),
          h(D.Button, { variant: 'ghost', onClick: function () { ctx.open('dialog.workshop'); } }, '🧩 창작마당 · 부품'),
          K.safeMode && h('div', { className: 'install-hint', style: { color: 'var(--danger)' } }, '안전 모드: 사용자 부품을 끄고 열었어요. 창작마당에서 고장 난 부품을 지운 뒤 주소의 ?safe를 지우세요.'),
          ctx.sample && h('div', { className: 'install-hint' }, '지금은 예시 데이터예요. 설정에서 지울 수 있어요.'),
          h('button', { type: 'button', className: 'version-btn', onClick: function () { ctx.open('dialog.changelog'); } },
            h('span', null, 'v' + (window.DAYBOOK_VERSION || '?')), h('span', null, '업데이트 내역')))),
      h('main', { className: 'main' },
        h('header', { className: 'top' },
          h('button', { type: 'button', className: 'icon-btn menu-btn', 'aria-label': '메뉴', onClick: function () { side[1](!side[0]); } }, '☰'),
          h('h1', null, title),
          view && view.nav && h('div', { className: 'db-row', style: { padding: 0, gap: 4 } },
            h('button', { type: 'button', className: 'icon-btn', 'aria-label': '이전', onClick: function () { view.nav.shift(ctx, -1); } }, '‹'),
            h('button', { type: 'button', className: 'icon-btn', 'aria-label': '다음', onClick: function () { view.nav.shift(ctx, 1); } }, '›'),
            h(D.Button, { onClick: function () { view.nav.today(ctx); } }, '오늘')),
          h('div', { className: 'spacer' }),
          ctx.active('header').map(function (p) { return ctx.render(p); }),
          panels.map(function (p) {
            var on = ctx.panel === p;
            return h('button', { key: p.id, type: 'button', className: 'icon-btn panel-toggle' + (on ? ' is-on' : ''), 'aria-pressed': on,
              'aria-label': p.name + (p.key ? ' (' + p.key.toUpperCase() + ')' : ''), title: p.name + ' 열기/닫기' + (p.key ? ' (' + p.key.toUpperCase() + ')' : ''),
              onClick: function () { ctx.togglePanel(p.id); } }, p.icon || '▤');
          })),
        h('div', { className: 'content' }, view ? ctx.render(view) : h('div', { className: 'empty' }, '창작마당에서 화면 부품을 하나 이상 켜 주세요.'))),
      ctx.panel && h('div', { className: 'panel-slot' }, ctx.render(ctx.panel, { onClose: function () { ctx.togglePanel(ctx.panel.id); } })),
      dlgPart && dlgPart.slot === 'dialog' && K.renderPart(dlgPart, ctx, Object.assign({ key: dlg.id + ':' + ((dlg.props.item && dlg.props.item.id) || 'new'), onClose: ctx.close }, dlg.props)),
      t && h('div', { className: 'toast', role: 'status' }, t.msg, t.undo && h('button', { type: 'button', onClick: t.undo }, '되돌리기')));
  };
})(window.DaybookKit);
