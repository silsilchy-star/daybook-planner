/* 창작마당 예시 부품: 집중 타이머(사이드바) — 25분 집중 / 5분 휴식. 끝나면 알림 토스트. 단축키 F. */
(function () {
  var R = React, h = R.createElement;
  var state = { end: 0, mode: 'idle' }; // 화면이 바뀌어도 이어지게 부품 밖에 둔다
  function Timer(p) {
    var ctx = p.ctx, D = ctx.D, tick = R.useState(0);
    var focus = +p.opts.focus || 25, rest = +p.opts.rest || 5;
    R.useEffect(function () { var t = setInterval(function () { tick[1](function (x) { return x + 1; }); }, 1000); return function () { clearInterval(t); }; }, []);
    var left = Math.max(0, state.end - Date.now());
    R.useEffect(function () {
      if (state.mode !== 'idle' && left === 0) {
        ctx.toast(state.mode === 'focus' ? '집중 끝! ' + rest + '분 쉬어요' : '휴식 끝! 다시 시작해요');
        var log = ctx.store(p.part.id); if (state.mode === 'focus') log.set((log.get(0) || 0) + 1);
        state.mode = 'idle';
      }
    });
    function start(mode, min) { state.mode = mode; state.end = Date.now() + min * 60000; tick[1](tick[0] + 1); }
    var mm = Math.floor(left / 60000), ss = Math.floor(left / 1000) % 60;
    var done = ctx.store(p.part.id).get(0) || 0;
    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6, padding: '0 4px' } },
      h('div', { style: { fontSize: 26, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: state.mode === 'focus' ? 'var(--accent)' : 'var(--ink)' } },
        state.mode === 'idle' ? focus + ':00' : (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss),
      h('div', { className: 'hint' }, state.mode === 'focus' ? '집중 중' : state.mode === 'rest' ? '휴식 중' : '지금까지 집중 ' + done + '회'),
      h('div', { style: { display: 'flex', gap: 4 } },
        state.mode === 'idle'
          ? [h(D.Button, { key: 'f', size: 'sm', variant: 'primary', onClick: function () { start('focus', focus); } }, focus + '분 집중'),
             h(D.Button, { key: 'r', size: 'sm', onClick: function () { start('rest', rest); } }, rest + '분 휴식')]
          : h(D.Button, { size: 'sm', onClick: function () { state.mode = 'idle'; state.end = 0; tick[1](tick[0] + 1); } }, '멈추기')));
  }
  DaybookKit.register({
    id: 'workshop.focus-timer', slot: 'sidebar', name: '집중 타이머', version: '1.0.0', author: 'Daybook 예시', api: 1, order: 15,
    description: '사이드바의 뽀모도로 타이머. 집중·휴식 시간을 옵션에서 바꾼다. 단축키 F로 집중 시작.',
    options: [
      { key: 'focus', label: '집중 시간', type: 'select', choices: [[15, '15분'], [25, '25분'], [50, '50분']], default: 25 },
      { key: 'rest', label: '휴식 시간', type: 'select', choices: [[5, '5분'], [10, '10분']], default: 5 }
    ],
    commands: [{ key: 'f', label: '집중 시작', run: function (ctx) { state.mode = 'focus'; state.end = Date.now() + (+ctx.opts('workshop.focus-timer').focus || 25) * 60000; ctx.toast('집중 시작'); } }],
    component: Timer
  });
})();
