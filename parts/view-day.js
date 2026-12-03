/* 부품: 일정표 화면(하루 시간표) — 00:00–24:00 시간 그리드.
 * 일정을 끌어 시간 이동, 아래 가장자리로 길이 조절(5·10·15·30분 단위), 빈 시간 더블클릭으로 새 일정.
 * 위 도구 줄: 보기 범위(00–24 전체 / 설정한 시간대) · 끌기 단위 · 확대·축소 · 지금으로. 고른 값은 부품 설정에 남는다.
 */
(function (K) {
  var h = K.h, D = K.D, U = K.util, R = K.R;
  var ZOOM = [32, 48, 64, 96, 144, 192];  // 한 시간 높이(px)

  // 겹치는 일정을 합쳐 실제로 차 있는 시간(시)을 구한다
  function busyHours(list, s, e) {
    var iv = list.map(function (x) { return [Math.max(s, U.hm(x.start)), Math.min(e, U.hm(x.end))]; })
      .filter(function (x) { return x[1] > x[0]; }).sort(function (a, b) { return a[0] - b[0]; });
    var sum = 0, cur = null;
    iv.forEach(function (x) { if (!cur || x[0] > cur[1]) { if (cur) sum += cur[1] - cur[0]; cur = x.slice(); } else cur[1] = Math.max(cur[1], x[1]); });
    if (cur) sum += cur[1] - cur[0];
    return sum;
  }
  function dur(x) { var m = Math.round(x * 60); return (m >= 60 ? Math.floor(m / 60) + '시간' : '') + (m % 60 ? ' ' + (m % 60) + '분' : '') || '0분'; }

  K.register({
    id: 'view.day', slot: 'view', route: 'day', name: '일정표', order: 30, version: '2.0.0',
    description: '00:00–24:00 하루 시간표. 끌기 단위(5–30분)·확대를 골라 분 단위로 관리.',
    options: [
      { key: 'range', label: '보기 범위', type: 'select', choices: [['full', '00–24 전체'], ['custom', '설정한 시간대']], default: 'full' },
      { key: 'from', label: '시간대 시작', type: 'select', choices: [[0, '0시'], [5, '5시'], [6, '6시'], [7, '7시'], [8, '8시'], [9, '9시']], default: 7 },
      { key: 'to', label: '시간대 끝', type: 'select', choices: [[18, '18시'], [20, '20시'], [22, '22시'], [24, '24시']], default: 22 },
      { key: 'snap', label: '끌기 단위', type: 'select', choices: [[5, '5분'], [10, '10분'], [15, '15분'], [30, '30분']], default: 15 },
      { key: 'hourHeight', label: '한 시간 높이', type: 'select', choices: ZOOM.map(function (z) { return [z, z + 'px']; }), default: 64 }
    ],
    title: function (ctx) { return U.dayLabel(ctx.cursor) + (ctx.cursor === ctx.today ? ' · 오늘' : ''); },
    count: function (ctx) { return ctx.events.filter(function (e) { return e.date === ctx.today; }).length; },
    onNav: function (ctx, already) { return already ? null : { date: ctx.today }; },
    nav: { shift: function (ctx, n) { ctx.setCursor(U.addDays(ctx.cursor, n)); }, today: function (ctx) { ctx.setCursor(ctx.today); } },
    component: function DayView(p) {
      var ctx = p.ctx, o = p.opts, scroller = R.useRef(null);
      var list = ctx.events.filter(function (e) { return e.date === ctx.cursor; });
      var allDay = list.filter(function (e) { return e.allDay; }), timed = list.filter(function (e) { return !e.allDay; });
      var full = o.range !== 'custom';
      var r = full ? [0, 24] : ctx.ui.Timeline.range(timed, +o.from || 0, +o.to || 24);
      var s = r[0], e = Math.min(24, r[1]);
      var snap = +o.snap || 15, H = +o.hourHeight || 64, zi = Math.max(0, ZOOM.indexOf(H));
      var set = function (patch) { ctx.setPart('view.day', { opts: patch }); };
      var busy = busyHours(timed, s, e);

      // 처음 열 때·날짜·확대가 바뀔 때: 오늘이면 지금 시각, 아니면 첫 일정(없으면 시간대 시작) 근처로 스크롤
      function scrollTo(hour) { var el = scroller.current; if (el) el.scrollTop = Math.max(0, (hour - s) * H - 24); }
      function focusHour() {
        if (ctx.cursor === ctx.today) return U.hm(ctx.now) - 1;
        var first = timed.map(function (x) { return U.hm(x.start); }).sort(function (a, b) { return a - b; })[0];
        return first != null ? first - 0.5 : (+o.from || 8);
      }
      R.useEffect(function () { scrollTo(focusHour()); }, [ctx.cursor, H, full]);

      return h('div', { className: 'day-wrap' },
        h('div', { className: 'day-tools' },
          h(D.ViewSwitch, { label: '보기 범위', value: full ? 'full' : 'custom', onChange: function (v) { set({ range: v }); },
            options: [{ value: 'full', label: '00–24' }, { value: 'custom', label: U.pad(+o.from || 0) + '–' + U.pad(+o.to || 24) }] }),
          h(D.ViewSwitch, { label: '끌기 단위', value: String(snap), onChange: function (v) { set({ snap: +v }); },
            options: [5, 10, 15, 30].map(function (m) { return { value: String(m), label: m + '분' }; }) }),
          h('div', { className: 'zoom', role: 'group', 'aria-label': '확대' },
            h('button', { type: 'button', className: 'icon-btn', 'aria-label': '축소', title: '축소', disabled: zi === 0, onClick: function () { set({ hourHeight: ZOOM[zi - 1] }); } }, '−'),
            h('span', { className: 'hint' }, Math.round(H / 64 * 100) + '%'),
            h('button', { type: 'button', className: 'icon-btn', 'aria-label': '확대', title: '확대', disabled: zi === ZOOM.length - 1, onClick: function () { set({ hourHeight: ZOOM[zi + 1] }); } }, '+')),
          ctx.cursor === ctx.today && h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () { scrollTo(U.hm(ctx.now) - 1); } }, '지금으로'),
          h('div', { className: 'spacer' }),
          h('span', { className: 'hint day-sum' }, '일정 ' + timed.length + '개 · 찬 시간 ' + dur(busy) + ' · 빈 시간 ' + dur((e - s) - busy))),
        h('div', { className: 'day-card' },
          h('div', { className: 'allday' }, h('span', { className: 'hint', style: { width: 48 } }, '종일'),
            allDay.length ? allDay.map(function (x) { return h(D.EventChip, { key: x.id, layout: 'inline', category: x.category, title: x.title, done: x.done, onClick: function () { ctx.editEvent(x); } }); })
              : h('span', { className: 'hint' }, '없음')),
          h('div', { className: 'day-scroll', ref: scroller },
            h(ctx.ui.Timeline, { key: ctx.cursor + ctx.version + ':' + snap, date: ctx.cursor, events: timed, startHour: s, endHour: e, now: ctx.now, hourHeight: H, snap: snap,
              onEdit: ctx.editEvent, onUpdate: ctx.updateEvent, onCreate: ctx.newEvent }))),
        h('p', { className: 'hint' }, '일정을 끌어 시간을 옮기고, 아래 가장자리를 끌어 길이를 바꿔요(' + snap + '분 단위). 빈 시간을 더블클릭하면 그 시각에 새 일정, 일정을 누르면 편집. 분 단위까지 정확히 넣으려면 편집 창에서 시각을 바꿔요.'));
    }
  });
})(DaybookKit);
