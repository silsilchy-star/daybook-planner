/* 창작마당 예시 부품: D-day 위젯 — 중요한 날까지 남은 날 수. 옵션에서 이름과 날짜를 정한다. */
DaybookKit.register({
  id: 'workshop.dday',
  slot: 'widget',
  name: 'D-day',
  version: '1.0.0',
  author: 'Daybook 예시',
  description: '정한 날짜까지 남은 날 수를 크게 보여준다. 여러 개가 필요하면 옵션의 목록에 줄마다 "이름 날짜"를 적는다.',
  api: 1,
  span: 4,
  options: [
    { key: 'list', label: '목록 (줄마다 "이름 YYYY-MM-DD")', type: 'text', default: '분기 마감 2026-12-31' }
  ],
  component: function DDay(p) {
    var ctx = p.ctx, h = ctx.h, U = ctx.util;
    var items = String(p.opts.list || '').split(/[\n;]+/).map(function (line) {
      var m = line.trim().match(/^(.*?)\s*(\d{4}-\d{2}-\d{2})$/);
      return m && { name: m[1] || '그날', date: m[2], n: U.diffDays(m[2], ctx.today) };
    }).filter(Boolean);
    if (!items.length) return h('div', { className: 'dash-empty' }, '옵션에서 "이름 2026-12-31"처럼 적어 주세요.');
    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } }, items.map(function (it, i) {
      var label = it.n === 0 ? 'D-DAY' : it.n > 0 ? 'D-' + it.n : 'D+' + (-it.n);
      return h('div', { key: i, style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 } },
        h('div', null, h('div', { style: { fontWeight: 600 } }, it.name), h('div', { className: 'hint' }, U.dayLabel(it.date))),
        h('div', { style: { fontSize: 24, fontWeight: 700, color: it.n <= 3 && it.n >= 0 ? 'var(--danger)' : 'var(--accent)', fontVariantNumeric: 'tabular-nums' } }, label));
    }));
  }
});
