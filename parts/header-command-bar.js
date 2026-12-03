/* 부품: 한 줄 입력(명령 줄) — 상단 막대. 한 줄을 읽어 일정·할 일로 나눠 알맞은 곳(일정표·캘린더 / 관리)에 바로 넣는다.
 *   주간 회의 내일 10시-11시 #팀 @회의실B         → 일정 (일정표·캘린더)
 *   보고서 제출 금요일 마감 !높음 #팀 // 표 3개    → 할 일 (관리)
 *   여러 개는 ; 로 나눈다. >관리 처럼 쓰면 화면 이동, ? 는 도움말.
 * 읽는 규칙은 DaybookKit.ui.parseQuick(text, env)로 다른 부품도 쓸 수 있다.
 */
(function (K) {
  var h = K.h, D = K.D, U = K.util, R = K.R;

  /* ---------- 읽기 ---------- */
  var MER = '(오전|오후|아침|낮|저녁|밤|새벽|am|pm)';
  var T = '(?:' + MER + '\\s*)?(\\d{1,2})(?::(\\d{2})|\\s*시(?!간)(?:\\s*(\\d{1,2})\\s*분|\\s*(반))?)(?:\\s*(am|pm))?';
  var RE_RANGE = new RegExp('\\s' + T + '\\s*(?:-|~|–|부터)\\s*' + T + '(?:\\s*까지)?(?=\\s)', 'i');
  var RE_RANGE2 = new RegExp('\\s(?:' + MER + '\\s*)?(\\d{1,2})\\s*[-~–]\\s*(\\d{1,2})\\s*시(?!간)(?=\\s)', 'i');
  var RE_ONE = new RegExp('\\s' + T + '(?:\\s*(?:에|부터))?(?=\\s)', 'i');
  var DOWS = '일월화수목금토';

  function toHour(mer, hh, mm, half, mer2, colon) {
    var hr = +hh, m = mm != null && mm !== '' ? +mm : (half ? 30 : 0);
    mer = (mer || mer2 || '').toLowerCase();
    if (/오후|저녁|밤|pm/.test(mer) && hr < 12) hr += 12;
    else if (/낮/.test(mer) && hr < 6) hr += 12;
    else if (/오전|아침|새벽|am/.test(mer) && hr === 12) hr = 0;
    else if (!mer && !colon && hr >= 1 && hr <= 6) hr += 12;   // "3시 회의" → 15시 (업무 시간 기준)
    if (hr > 24 || m > 59) return null;
    return hr + m / 60;
  }

  function parseQuick(raw, env) {
    var today = env.today, cats = env.categories || [];
    var o = { kind: null, title: '', date: null, start: null, end: null, dur: null, allDay: false, category: null, priority: null, location: '', note: '', due: false, warn: [] };
    var s = ' ' + String(raw).replace(/\s+/g, ' ') + ' ';
    function take(re, fn) { var hit = false; s = s.replace(re, function () { hit = true; fn(arguments); return ' '; }); return hit; }

    take(/^\s*(일정|할\s?일|todo|task|event)\s*[:：]\s*/i, function (m) { o.kind = /일정|event/i.test(m[1]) ? 'event' : 'task'; });
    take(/\s(?:\/\/|메모\s*[:：])\s*(.*)$/, function (m) { o.note = m[1].trim(); });
    take(/\s@(\S+)/, function (m) { o.location = m[1].replace(/_/g, ' '); });
    take(/\s#(\S+)/g, function (m) {
      var v = m[1].toLowerCase(), c = cats.filter(function (x) { return x.name.toLowerCase() === v || x.id === v; })[0]
        || cats.filter(function (x) { return x.name.toLowerCase().indexOf(v) === 0; })[0];
      if (c) o.category = c.id; else o.warn.push('#' + m[1] + ' 분류가 없어요 — 기본 분류로 넣어요');
    });
    take(/\s중요도\s*[:：]?\s*(높음|보통|낮음)(?=\s)/, function (m) { o.priority = m[1] === '높음' ? 'high' : 'normal'; });
    take(/\s(!{1,3})(높음|보통|낮음|high|normal)?(?=\s)/i, function (m) { o.priority = /보통|낮음|normal/i.test(m[2] || '') ? 'normal' : 'high'; });
    take(/\s(중요|긴급)(?=\s)/, function () { o.priority = 'high'; });
    take(/\s종일(?=\s)/, function () { o.allDay = true; });
    if (/\s(마감|까지)(?=\s)|\S(까지|마감)(?=\s)|\s~/.test(s)) o.due = true;

    // 날짜
    var d = null;
    function md(mo, da) { var y = +today.slice(0, 4), x = U.ymd(new Date(y, mo - 1, da)); if (U.diffDays(x, today) < -60) x = U.ymd(new Date(y + 1, mo - 1, da)); return x; }
    take(/\s~?(\d{4})-(\d{1,2})-(\d{1,2})(?=\s|까지|마감|에)/, function (m) { d = U.ymd(new Date(+m[1], m[2] - 1, +m[3])); }) ||
    take(/\s~?(\d{1,2})\s*월\s*(\d{1,2})\s*일/, function (m) { d = md(+m[1], +m[2]); }) ||
    take(/\s~?(\d{1,2})[\/.](\d{1,2})(?=\s|까지|마감|에)/, function (m) { d = md(+m[1], +m[2]); }) ||
    take(/\s~?(오늘|내일|모레|글피|어제)(?=\s|까지|마감|에|부터)/, function (m) { d = U.addDays(today, { 오늘: 0, 내일: 1, 모레: 2, 글피: 3, 어제: -1 }[m[1]]); }) ||
    take(/\s(\d+)\s*일\s*(?:후|뒤)/, function (m) { d = U.addDays(today, +m[1]); }) ||
    take(/\s\+(\d+)(?=\s)/, function (m) { d = U.addDays(today, +m[1]); }) ||
    take(/\s~?(이번\s*주|다음\s*주|담주|차주|다다음\s*주)?\s*([일월화수목금토])요일(?=\s|까지|마감|에)/, function (m) { d = weekday(m[1], m[2]); }) ||
    take(/\s~?(이번\s*주|다음\s*주|담주|차주|다다음\s*주)\s*([일월화수목금토])(?=\s|까지|마감|에)/, function (m) { d = weekday(m[1], m[2]); }) ||
    take(/\s~?(\d{1,2})일(?=\s|까지|마감|에)/, function (m) {
      var y = +today.slice(0, 4), mo = +today.slice(5, 7), x = U.ymd(new Date(y, mo - 1, +m[1]));
      d = x < today ? U.ymd(new Date(y, mo, +m[1])) : x;
    });
    function weekday(pre, ch) {
      var want = DOWS.indexOf(ch), now = U.parse(today).getDay();
      if (!pre) { var n = (want - now + 7) % 7; return U.addDays(today, n); }          // 다가오는 그 요일 (오늘 포함)
      var mon = U.addDays(today, -((now + 6) % 7)), off = (want + 6) % 7;            // 월요일 시작 주
      var w = /다다음/.test(pre) ? 14 : /다음|담|차/.test(pre) ? 7 : 0;
      return U.addDays(mon, w + off);
    }
    o.date = d;

    // 시간
    take(RE_RANGE, function (m) {
      var a = toHour(m[1], m[2], m[3] || m[4], m[5], m[6], m[3] != null), b = toHour(m[7], m[8], m[9] || m[10], m[11], m[12], m[9] != null);
      if (b != null && a != null && b <= a && !m[7] && b + 12 <= 24) b += 12;
      o.start = a; o.end = b;
    }) ||
    take(RE_RANGE2, function (m) {
      var a = toHour(m[1], m[2], '', false, '', false), b = toHour(m[1], m[3], '', false, '', false);
      if (b != null && a != null && b <= a && b + 12 <= 24) b += 12;
      o.start = a; o.end = b;
    }) ||
    take(RE_ONE, function (m) { o.start = toHour(m[1], m[2], m[3] || m[4], m[5], m[6], m[3] != null); });
    if (o.start != null) take(/\s(\d+(?:\.\d+)?)\s*시간(?:\s*(\d{1,2})\s*분)?(?:\s*동안)?(?=\s)/, function (m) { o.dur = +m[1] + (+m[2] || 0) / 60; }) ||
      take(/\s(\d{1,3})\s*분(?:\s*동안)?(?=\s)/, function (m) { o.dur = +m[1] / 60; });

    // 남은 말이 제목
    s = s.replace(/\s(까지|마감|에|부터|에서|동안)(?=\s)/g, ' ').replace(/(\S)(까지|마감)(?=\s)/g, '$1');
    o.title = s.replace(/\s+/g, ' ').trim();

    if (!o.kind) o.kind = o.start != null || (o.allDay && !o.due) ? 'event' : 'task';
    if (!o.category) o.category = (cats[0] || {}).id || 'work';
    if (!o.title) o.warn.push('제목을 적어 주세요');
    if (o.kind === 'event') {
      o.date = o.date || env.defaultDate || today;
      if (!o.allDay) {
        if (o.start == null) o.start = 9;
        if (o.end == null) o.end = Math.min(24, o.start + (o.dur || 1));
        if (o.end <= o.start) o.warn.push('끝 시각이 시작보다 늦어야 해요');
      }
      if (o.priority) o.warn.push('중요도는 할 일에만 남아요');
      if (o.note) o.warn.push('메모는 할 일에만 남아요');
    } else if (o.location) o.warn.push('장소(@)는 일정에만 남아요');
    o.ok = !!o.title && !(o.kind === 'event' && !o.allDay && o.end <= o.start);
    return o;
  }
  // 읽은 결과 → 저장할 일정·할 일
  function toItem(o) {
    if (o.kind === 'event') {
      var e = { id: U.uid(), title: o.title, category: o.category, date: o.date, allDay: o.allDay, done: false, location: o.location || '' };
      if (!o.allDay) { e.start = U.fmtHM(o.start); e.end = U.fmtHM(o.end); } else { e.start = '09:00'; e.end = '10:00'; }
      return e;
    }
    var t = { id: U.uid(), title: o.title, category: o.category, priority: o.priority || 'normal', done: false };
    if (o.date) t.due = o.date;
    if (o.note) t.note = o.note;
    return t;
  }

  /* ---------- 화면 ---------- */
  var EXAMPLES = [
    '주간 회의 내일 10시-11시 #팀 @회의실B',
    '보고서 제출 금요일 마감 !높음 #팀 // 표 3개 포함',
    '병원 12/10 오후 3시 1시간 #개인',
    '가족 여행 12월 24일 종일 #개인',
    '할일: 운동 루틴 짜기 ; 장보기 내일 #개인',
    '>일정표'
  ];
  var HELP = [
    ['시간', '14:00-15:30 · 오후 3시 · 3시 반 · 10시-11시 · 1시간 · 30분'],
    ['날짜', '오늘 · 내일 · 모레 · 금요일 · 다음주 월 · 12/5 · 12월 5일 · 3일 후'],
    ['분류', '#팀 · #개인 (앞 글자만 써도 됨)'],
    ['중요도', '! · !높음 · 중요 · 긴급 (할 일)'],
    ['장소 · 메모', '@회의실B (일정) · // 메모 내용 (할 일)'],
    ['종류', '시간이 있으면 일정, 없으면 할 일 · 일정: / 할일: 로 정하기 · 종일'],
    ['그 밖', '; 로 여러 개 한 번에 · >관리 화면 이동 · ↑↓ 지난 입력']
  ];

  function chip(label, cls, key) { return h('span', { key: key || label, className: 'cmd-chip' + (cls ? ' ' + cls : '') }, label); }
  function Preview(p) {
    var o = p.o, ev = o.kind === 'event', cat = (p.cats.filter(function (c) { return c.id === o.category; })[0] || {}).name;
    var when = ev ? (U.dayLabel(o.date) + ' · ' + (o.allDay ? '종일' : U.fmtHM(o.start) + '–' + U.fmtHM(o.end))) : (o.date ? '마감 ' + U.dayLabel(o.date) : '마감 없음');
    return h('div', { className: 'cmd-item' },
      h('span', { className: 'cmd-kind' + (ev ? '' : ' is-task') }, ev ? '일정' : '할 일'),
      h('b', { className: 'cmd-title' }, o.title || '(제목 없음)'),
      chip(when, '', 'w'),
      h('span', { key: 'c', className: 'cmd-chip' }, h('span', { className: 'db-dot db-dot-' + o.category }), cat || o.category),
      !ev && o.priority === 'high' && chip('중요', 'is-high', 'p'),
      ev && o.location && chip('@' + o.location, '', 'l'),
      !ev && o.note && chip('메모: ' + o.note, '', 'n'),
      h('span', { className: 'cmd-dest' }, '→ ' + (ev ? '일정표 · 캘린더' : '관리')),
      o.warn.map(function (w) { return h('div', { key: w, className: 'cmd-warn' }, w); }));
  }

  K.register({
    id: 'header.command-bar', slot: 'header', name: '한 줄 입력', order: 5, version: '1.0.0',
    description: '업무명·시간·중요도·분류를 한 줄로 적으면 일정·할 일로 나눠 바로 넣는다. / 로 열기.',
    options: [{ key: 'placeholder', label: '안내 문구', type: 'text', default: '한 줄로 입력 — 회의 내일 3시 #팀 !  ( / )' }],
    commands: [{ key: '/', label: '한 줄 입력 열기', run: function () { var el = document.querySelector('.cmdbar input'); if (el) el.focus(); } }],
    component: function CommandBar(p) {
      var ctx = p.ctx, store = K.store('header.command-bar');
      var ts = R.useState(''), text = ts[0];
      var fs = R.useState(false), focus = fs[0];
      var hs = R.useState(-1), hist = R.useRef(store.get([]));
      var inp = R.useRef(null);
      var env = { today: ctx.today, categories: ctx.categories, defaultDate: ctx.route === 'day' ? ctx.cursor : ctx.today };
      var trimmed = text.trim(), nav = trimmed[0] === '>', help = trimmed === '?';
      var lines = nav || help ? [] : text.split(';').map(function (x) { return x.trim(); }).filter(Boolean);
      var parsed = lines.map(function (l) { return parseQuick(l, env); });
      var target = nav ? ctx.active('view').filter(function (v) { var q = trimmed.slice(1).trim(); return q && (v.name.indexOf(q) === 0 || v.route === q); })[0] : null;

      function remember(t) { var list = [t].concat(hist.current.filter(function (x) { return x !== t; })).slice(0, 30); hist.current = list; store.set(list); hs[1](-1); }
      function submit(review) {
        if (nav) { if (target) { ctx.go(target.route); ts[1](''); inp.current.blur(); } return; }
        var good = parsed.filter(function (o) { return o.ok; });
        if (!good.length) return;
        if (review) { var o = good[0], it = toItem(o); delete it.id; if (o.kind === 'event') ctx.newEvent(it); else ctx.newTask(it); remember(trimmed); ts[1](''); return; }
        var items = good.map(function (o) { return { o: o, it: toItem(o) }; });
        var evs = items.filter(function (x) { return x.o.kind === 'event'; }).map(function (x) { return x.it; });
        var tks = items.filter(function (x) { return x.o.kind === 'task'; }).map(function (x) { return x.it; });
        var msg = items.length === 1
          ? (evs.length ? '일정 추가: ' + evs[0].title + ' · ' + U.dayLabel(evs[0].date) + (evs[0].allDay ? ' 종일' : ' ' + evs[0].start) : '할 일 추가: ' + tks[0].title + (tks[0].due ? ' · 마감 ' + U.dayLabel(tks[0].due) : ''))
          : [evs.length && '일정 ' + evs.length + '개', tks.length && '할 일 ' + tks.length + '개'].filter(Boolean).join('·') + '를 추가했어요';
        ctx.commit(Object.assign({}, ctx.data, { events: ctx.data.events.concat(evs), tasks: ctx.data.tasks.concat(tks) }), msg);
        // 꺼 둔 분류로 넣었으면 다시 보이게
        var off = items.map(function (x) { return x.it.category; }).filter(function (c) { return ctx.settings.cats[c] === false; });
        if (off.length) { var n = Object.assign({}, ctx.settings.cats); off.forEach(function (c) { n[c] = true; }); ctx.setSettings({ cats: n }); }
        if (ctx.route === 'day' && evs.length === 1) ctx.setCursor(evs[0].date);
        remember(trimmed); ts[1]('');
      }
      function onKey(e) {
        if (e.key === 'Enter') { e.preventDefault(); submit(e.shiftKey); }
        else if (e.key === 'Escape') { if (text) ts[1](''); else inp.current.blur(); }
        else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && hist.current.length && (!text || hs[0] >= 0)) {
          e.preventDefault();
          var i = Math.max(-1, Math.min(hist.current.length - 1, hs[0] + (e.key === 'ArrowUp' ? 1 : -1)));
          hs[1](i); ts[1](i < 0 ? '' : hist.current[i]);
        }
      }
      var canAdd = parsed.some(function (o) { return o.ok; });

      return h('div', { className: 'cmdbar' },
        h('span', { className: 'cmd-prompt', 'aria-hidden': true }, '›'),
        h('input', { ref: inp, value: text, placeholder: p.opts.placeholder || '한 줄로 입력', 'aria-label': '한 줄 입력: 일정·할 일 추가', spellCheck: false,
          onChange: function (e) { ts[1](e.target.value); hs[1](-1); }, onKeyDown: onKey,
          onFocus: function () { fs[1](true); }, onBlur: function () { setTimeout(function () { fs[1](false); }, 150); } }),
        focus && h('div', { className: 'cmd-pop', role: 'status', 'aria-live': 'polite' },
          (!trimmed || help) && h('div', { className: 'cmd-help' },
            h('div', { className: 'cmd-sub' }, '이렇게 적어 보세요 (누르면 입력돼요)'),
            EXAMPLES.map(function (x) { return h('button', { key: x, type: 'button', className: 'cmd-ex', onMouseDown: function (e) { e.preventDefault(); ts[1](x); } }, x); }),
            h('table', null, h('tbody', null, HELP.map(function (r) { return h('tr', { key: r[0] }, h('td', null, r[0]), h('td', null, r[1])); })))),
          nav && h('div', { className: 'cmd-item' }, target ? ['화면 이동 → ', h('b', { key: 'b' }, target.name)] : h('span', { className: 'cmd-warn' }, '그런 화면이 없어요: ' + ctx.active('view').map(function (v) { return v.name; }).join(' · '))),
          parsed.map(function (o, i) { return h(Preview, { key: i, o: o, cats: ctx.categories }); }),
          trimmed && !help && h('div', { className: 'cmd-foot' },
            h('span', null, h('kbd', null, 'Enter'), canAdd || target ? (nav ? ' 이동' : ' 바로 넣기') : ' (넣을 수 없어요)'),
            !nav && h('span', null, h('kbd', null, 'Shift'), '+', h('kbd', null, 'Enter'), ' 창에서 다듬기'),
            h('span', null, h('kbd', null, 'Esc'), ' 지우기'))));
    }
  });

  K.ui.parseQuick = parseQuick;
  K.ui.quickItem = toItem;
})(DaybookKit);
