/* Daybook 미리보기 — 디자인 시스템 아티팩트의 부품 카드에서 부품 하나를 예시 데이터로 그린다.
 * 앱에서는 불러오지 않는다. 저장은 메모리에만 하므로 미리보기에서 끌고 고쳐도 아무것도 남지 않는다.
 *   DaybookKit.preview('widget.summary')   // 부품 하나
 *   DaybookKit.preview('app')              // 앱 전체(셸)
 */
(function (K) {
  'use strict';
  var h = K.h, D = K.D;

  function Frame(p) {
    var ctx = K.useHost({ route: p.part && p.part.route, dialog: p.part.slot === 'dialog' ? { id: p.part.id, props: p.props || {} } : null });
    var part = p.part, s = part.slot;
    var body;
    if (s === 'view') body = h('div', { className: 'pv-view main' }, h('header', { className: 'top' }, h('h1', null, part.title ? part.title(ctx) : part.name)), h('div', { className: 'content' }, ctx.render(part)));
    else if (s === 'widget') {
      var o = ctx.opts(part.id);
      body = h(D.DashboardGrid, { showDensity: false, density: ctx.settings.density },
        h(D.Panel, { span: Math.max(+o.span || 6, 8), flush: !!part.flush, title: typeof part.title === 'function' ? part.title(ctx, o) : (part.title || part.name),
          count: part.count ? part.count(ctx, o) : undefined, action: part.action ? part.action(ctx, o) : undefined }, ctx.render(part)));
    }
    else if (s === 'sidebar') body = h('nav', { className: 'side pv-side' }, h('div', { className: 'side-sec' }, h('div', { className: 'side-label' }, part.label || part.name), ctx.render(part)));
    else if (s === 'header') body = h('header', { className: 'top' }, h('h1', null, '대시보드'), h('div', { className: 'spacer' }), ctx.render(part));
    else if (s === 'panel') body = h('div', { className: 'pv-panel' }, ctx.render(part));
    else if (s === 'settings') body = h('div', { className: 'settings-group pv-pad' }, h('div', { className: 'side-label' }, part.label || part.name), ctx.render(part));
    else if (s === 'dialog') body = h('div', { className: 'pv-pad' },
      h('p', { className: 'hint' }, '대화상자 부품 — 닫았으면 아래 버튼으로 다시 엽니다.'),
      h(D.Button, { variant: 'primary', onClick: function () { ctx.open(part.id, p.props); } }, part.name + ' 열기'),
      ctx.dialog && K.renderPart(ctx.resolve(ctx.dialog.id), ctx, Object.assign({ onClose: ctx.close }, ctx.dialog.props)));
    else body = h('div', { className: 'pv-pad hint' }, (part.commands || []).map(function (c) { return c.key.toUpperCase() + ' ' + c.label; }).join(' · '));
    var t = ctx.toastState;
    return h('div', { className: 'pv pv-' + s }, body, t && h('div', { className: 'toast', role: 'status' }, t.msg, t.undo && h('button', { type: 'button', onClick: t.undo }, '되돌리기')));
  }

  K.preview = function (id, opt) {
    opt = opt || {};
    K.storage = K.memoryStorage();
    K.brandIcon = null;
    K.storage.set(K.KEYS.settings, Object.assign({ panel: null, mode: document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light' }, opt.settings));
    var el = document.getElementById(opt.root || 'root');
    var root = ReactDOM.createRoot(el);
    if (id === 'app') { root.render(h('div', { className: 'pv-app' }, h(K.Shell, { route: opt.route || 'dashboard' }))); return; }
    var part = K.get(id);
    if (!part) { el.textContent = '부품을 찾지 못했어요: ' + id; return; }
    root.render(h(Frame, { part: part, props: opt.props }));
  };
})(window.DaybookKit);
