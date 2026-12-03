/* Daybook 플래너 — 업무·개인 일정과 할 일을 관리하는 PWA. Daybook 디자인 시스템(window.Daybook) 위에서 동작한다. */
(function () {
  'use strict';
  var R = window.React, h = R.createElement, D = window.Daybook;
  var useState = R.useState, useEffect = R.useEffect, useRef = R.useRef, useMemo = R.useMemo;

  /* ---------- 날짜 도우미 ---------- */
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var a = s.split('-'); return new Date(+a[0], a[1] - 1, +a[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function diffDays(a, b) { return Math.round((parse(a) - parse(b)) / 864e5); }
  function dayLabel(s) { var d = parse(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DOW[d.getDay()] + ')'; }
  function hm(t) { var a = String(t).split(':'); return +a[0] + (+a[1] || 0) / 60; }
  function nowHM() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function todayStr() { return ymd(new Date()); }
  function weekRange(s) { var d = parse(s), off = (d.getDay() + 6) % 7; var mon = addDays(s, -off); return [mon, addDays(mon, 6)]; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  var CAT = { work: '업무', personal: '개인' };

  /* ---------- 저장소 (이 기기의 브라우저 localStorage) ---------- */
  var KEY = 'daybook:data', SKEY = 'daybook:settings';
  function seed() {
    var t = todayStr();
    return {
      v: 1, sample: true,
      events: [
        { id: uid(), title: '주간 스탠드업', category: 'work', date: t, start: '09:00', end: '09:30' },
        { id: uid(), title: '디자인 검토', category: 'work', date: t, start: '10:00', end: '11:30', location: 'Zoom' },
        { id: uid(), title: '점심 · 은행 업무', category: 'personal', date: t, start: '12:00', end: '13:00' },
        { id: uid(), title: '3분기 리뷰 회의', category: 'work', date: t, start: '14:00', end: '15:30', location: '회의실 B' },
        { id: uid(), title: '아이 하원 통화', category: 'personal', date: t, start: '15:00', end: '15:30' },
        { id: uid(), title: '헬스장', category: 'personal', date: addDays(t, 1), start: '19:00', end: '20:00' },
        { id: uid(), title: '고객사 미팅', category: 'work', date: addDays(t, 2), start: '09:30', end: '11:00', location: '본사 3층' },
        { id: uid(), title: '보고서 마감', category: 'work', date: addDays(t, 5), allDay: true, start: '09:00', end: '10:00' },
        { id: uid(), title: '가족 점심', category: 'personal', date: addDays(t, 6), start: '12:00', end: '14:00' }
      ],
      tasks: [
        { id: uid(), title: '분기 보고서 초안 작성', category: 'work', due: t, priority: 'high' },
        { id: uid(), title: '거래처 계약서 회신', category: 'work', due: addDays(t, -2), note: '법무팀 검토 후' },
        { id: uid(), title: '부모님 선물 주문', category: 'personal', due: addDays(t, 4) },
        { id: uid(), title: '회의록 공유', category: 'work', due: addDays(t, 1) },
        { id: uid(), title: '운동화 수선 맡기기', category: 'personal' },
        { id: uid(), title: '팀 회식 장소 예약', category: 'work', due: addDays(t, -1), done: true }
      ]
    };
  }
  function loadData() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.events) && Array.isArray(d.tasks)) return d; } catch (e) {}
    return seed();
  }
  function loadSettings() {
    var s = {}; try { s = JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) {}
    return Object.assign({ mode: 'light', accent: 'teal', density: 'comfortable', cats: { work: true, personal: true } }, s);
  }

  /* ---------- 표시용 변환 ---------- */
  function dueInfo(due, today) {
    if (!due) return { label: null, tone: 'neutral' };
    var n = diffDays(due, today);
    if (n < 0) return { label: (-n) + '일 지남', tone: 'danger' };
    if (n === 0) return { label: '오늘 마감', tone: 'warning' };
    if (n === 1) return { label: '내일 마감', tone: 'warning' };
    return { label: 'D-' + n, tone: 'neutral' };
  }
  function taskView(t, today) {
    var d = dueInfo(t.due, today);
    return { id: t.id, title: t.title, category: t.category, due: d.label, dueTone: d.tone, priority: t.priority, note: t.note, done: !!t.done };
  }
  function byTime(a, b) { return (a.allDay ? -1 : 0) - (b.allDay ? -1 : 0) || hm(a.start) - hm(b.start); }
  // 겹치는 일정을 나란히 배치할 열 계산
  function layoutColumns(evs) {
    var list = evs.slice().sort(byTime).map(function (e) { return Object.assign({}, e); });
    var cluster = [], end = -1;
    function flush() { var n = 0; cluster.forEach(function (c) { n = Math.max(n, c.column + 1); }); cluster.forEach(function (c) { c.columns = n; }); cluster = []; }
    list.forEach(function (e) {
      var s = hm(e.start);
      if (s >= end) { flush(); end = -1; }
      var used = cluster.filter(function (c) { return hm(c.end) > s; }).map(function (c) { return c.column; });
      var col = 0; while (used.indexOf(col) >= 0) col++;
      e.column = col; cluster.push(e); end = Math.max(end, hm(e.end));
    });
    flush();
    return list;
  }
  // 걸러진 일부 목록의 새 순서·완료 상태를 전체 목록에 다시 끼워 넣는다
  function mergeSubset(full, shownIds, next) {
    var byId = {}; full.forEach(function (t) { byId[t.id] = t; });
    var k = 0;
    return full.map(function (t) {
      if (shownIds.indexOf(t.id) < 0) return t;
      var n = next[k++]; return Object.assign({}, byId[n.id], { done: !!n.done });
    });
  }

  /* ---------- 대화상자 ---------- */
  function Sheet(p) {
    var ref = useRef(null);
    useEffect(function () {
      var d = ref.current; if (d && !d.open) d.showModal();
      var first = d.querySelector('.sheet-body input:not([type=checkbox]), .sheet-body textarea, .sheet-body button');
      if (first) first.focus();
      var onCancel = function (e) { e.preventDefault(); p.onClose(); };
      d.addEventListener('cancel', onCancel);
      return function () { d.removeEventListener('cancel', onCancel); };
    }, []);
    return h('dialog', { className: 'sheet', ref: ref, 'aria-label': p.title,
        onMouseDown: function (e) { if (e.target === ref.current) p.onClose(); } },
      h('form', { method: 'dialog', onSubmit: function (e) { e.preventDefault(); p.onSubmit && p.onSubmit(e); } },
        h('div', { className: 'sheet-head' }, h('h2', null, p.title),
          h(D.Button, { variant: 'ghost', size: 'sm', onClick: p.onClose, 'aria-label': '닫기' }, '✕')),
        h('div', { className: 'sheet-body' }, p.children),
        p.footer && h('div', { className: 'sheet-foot' }, p.footer)));
  }
  function Field(p) { return h('label', { className: 'field' }, h('span', null, p.label), p.children); }

  function EventDialog(p) {
    var e = p.item, isNew = !e.id;
    var st = useState(Object.assign({ title: '', category: 'work', date: todayStr(), start: '09:00', end: '10:00', location: '', allDay: false, done: false }, e));
    var f = st[0], set = function (k, v) { var n = Object.assign({}, f); n[k] = v; if (k === 'start' && hm(n.end) <= hm(v)) n.end = pad(Math.min(23, Math.floor(hm(v)) + 1)) + v.slice(2); st[1](n); };
    var bad = !f.allDay && hm(f.end) <= hm(f.start);
    return h(Sheet, { title: isNew ? '일정 추가' : '일정 편집', onClose: p.onClose,
        onSubmit: function () { if (!f.title.trim() || bad) return; p.onSave(Object.assign({}, f, { title: f.title.trim(), id: f.id || uid() })); },
        footer: [
          !isNew && h(D.Button, { key: 'd', variant: 'danger', onClick: function () { p.onDelete(f); } }, '삭제'),
          h('div', { key: 'r', className: 'right' },
            h(D.Button, { onClick: p.onClose }, '취소'),
            h(D.Button, { variant: 'primary', type: 'submit', disabled: !f.title.trim() || bad }, '저장'))
        ] },
      h(Field, { label: '제목' }, h('input', { className: 'input', autoFocus: true, value: f.title, placeholder: '예: 3분기 리뷰 회의', onChange: function (ev) { set('title', ev.target.value); } })),
      h('div', { className: 'field-row' },
        h(Field, { label: '분류' }, h(D.ViewSwitch, { label: '분류', value: f.category, onChange: function (v) { set('category', v); }, options: [{ value: 'work', label: '업무' }, { value: 'personal', label: '개인' }] })),
        h(Field, { label: '날짜' }, h('input', { className: 'input', type: 'date', value: f.date, required: true, onChange: function (ev) { ev.target.value && set('date', ev.target.value); } }))),
      h('div', { className: 'cat-filter' }, h('label', null, h('input', { type: 'checkbox', checked: !!f.allDay, onChange: function (ev) { set('allDay', ev.target.checked); } }), '종일')),
      !f.allDay && h('div', { className: 'field-row' },
        h(Field, { label: '시작' }, h('input', { className: 'input', type: 'time', step: 900, value: f.start, onChange: function (ev) { ev.target.value && set('start', ev.target.value); } })),
        h(Field, { label: '종료' }, h('input', { className: 'input', type: 'time', step: 900, value: f.end, onChange: function (ev) { ev.target.value && set('end', ev.target.value); } }))),
      bad && h('div', { className: 'hint', style: { color: 'var(--danger)' } }, '종료 시각이 시작보다 늦어야 해요.'),
      h(Field, { label: '장소 (선택)' }, h('input', { className: 'input', value: f.location || '', onChange: function (ev) { set('location', ev.target.value); } })),
      !isNew && h('div', { className: 'cat-filter' }, h('label', null, h('input', { type: 'checkbox', checked: !!f.done, onChange: function (ev) { set('done', ev.target.checked); } }), '끝난 일정으로 표시')));
  }

  function TaskDialog(p) {
    var t = p.item, isNew = !t.id;
    var st = useState(Object.assign({ title: '', category: 'work', due: '', priority: 'normal', note: '', done: false }, t));
    var f = st[0], set = function (k, v) { var n = Object.assign({}, f); n[k] = v; st[1](n); };
    return h(Sheet, { title: isNew ? '할 일 추가' : '할 일 편집', onClose: p.onClose,
        onSubmit: function () { if (!f.title.trim()) return; p.onSave(Object.assign({}, f, { title: f.title.trim(), id: f.id || uid(), due: f.due || undefined })); },
        footer: [
          !isNew && h(D.Button, { key: 'd', variant: 'danger', onClick: function () { p.onDelete(f); } }, '삭제'),
          h('div', { key: 'r', className: 'right' },
            h(D.Button, { onClick: p.onClose }, '취소'),
            h(D.Button, { variant: 'primary', type: 'submit', disabled: !f.title.trim() }, '저장'))
        ] },
      h(Field, { label: '할 일' }, h('input', { className: 'input', autoFocus: true, value: f.title, placeholder: '예: 회의록 공유', onChange: function (ev) { set('title', ev.target.value); } })),
      h('div', { className: 'field-row' },
        h(Field, { label: '분류' }, h(D.ViewSwitch, { label: '분류', value: f.category, onChange: function (v) { set('category', v); }, options: [{ value: 'work', label: '업무' }, { value: 'personal', label: '개인' }] })),
        h(Field, { label: '마감일 (선택)' }, h('input', { className: 'input', type: 'date', value: f.due || '', onChange: function (ev) { set('due', ev.target.value); } }))),
      h(Field, { label: '우선순위' }, h(D.ViewSwitch, { label: '우선순위', value: f.priority || 'normal', onChange: function (v) { set('priority', v); }, options: [{ value: 'normal', label: '보통' }, { value: 'high', label: '높음' }] })),
      h(Field, { label: '메모 (선택)' }, h('textarea', { className: 'textarea', value: f.note || '', onChange: function (ev) { set('note', ev.target.value); } })),
      !isNew && h('div', { className: 'cat-filter' }, h('label', null, h('input', { type: 'checkbox', checked: !!f.done, onChange: function (ev) { set('done', ev.target.checked); } }), '완료')));
  }

  function SettingsDialog(p) {
    var fileRef = useRef(null);
    var s = p.settings;
    function exportJson() {
      var blob = new Blob([JSON.stringify(Object.assign({}, p.data, { notes: p.notes }), null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'daybook-backup-' + todayStr() + '.json';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }
    function importJson(ev) {
      var file = ev.target.files[0]; if (!file) return;
      file.text().then(function (txt) {
        var d = JSON.parse(txt);
        if (!d || !Array.isArray(d.events) || !Array.isArray(d.tasks)) throw new Error('형식 오류');
        if (d.notes && typeof d.notes === 'object') p.onNotes(d.notes);
        p.onReplace({ v: 1, events: d.events, tasks: d.tasks }, '백업을 불러왔어요');
      }).catch(function () { p.toast('불러올 수 없는 파일이에요'); });
      ev.target.value = '';
    }
    return h(Sheet, { title: '설정', onClose: p.onClose, footer: h('div', { className: 'right' }, h(D.Button, { variant: 'primary', onClick: p.onClose }, '닫기')) },
      h('div', { className: 'settings-group' }, h('div', { className: 'side-label' }, '테마'),
        h(D.ThemePicker, { mode: s.mode, accent: s.accent, onChange: function (t) { p.onSettings({ mode: t.mode, accent: t.accent }); } })),
      h('div', { className: 'settings-group' }, h('div', { className: 'side-label' }, '대시보드 간격'),
        h(D.ViewSwitch, { label: '간격', value: s.density, onChange: function (v) { p.onSettings({ density: v }); }, options: [{ value: 'compact', label: '좁게' }, { value: 'comfortable', label: '보통' }, { value: 'spacious', label: '넓게' }] })),
      h('div', { className: 'settings-group' }, h('div', { className: 'side-label' }, '데이터 (이 기기에만 저장돼요)'),
        h('div', { className: 'db-row', style: { padding: 0 } },
          h(D.Button, { onClick: exportJson }, '백업 내보내기'),
          h(D.Button, { onClick: function () { fileRef.current.click(); } }, '백업 불러오기'),
          h('input', { ref: fileRef, type: 'file', accept: 'application/json,.json', hidden: true, onChange: importJson })),
        h('div', { className: 'db-row', style: { padding: 0 } },
          p.data.sample && h(D.Button, { variant: 'ghost', onClick: function () { p.onReplace({ v: 1, events: [], tasks: [] }, '예시 데이터를 지웠어요'); } }, '예시 데이터 지우기'),
          h(D.Button, { variant: 'danger', onClick: function () { if (confirm('모든 일정과 할 일을 지울까요? 되돌리기로 한 번 복구할 수 있어요.')) p.onReplace({ v: 1, events: [], tasks: [] }, '모두 지웠어요'); } }, '모두 지우기'))),
      h('div', { className: 'hint' }, '단축키: N 일정 추가 · T 할 일 추가 · M 메모장 · 1 대시보드 · 2 캘린더 · 3 하루 · 4 할 일 · ←/→ 이전/다음'));
  }

  function ChangelogDialog(p) {
    var st = useState(null), list = st[0];
    useEffect(function () {
      fetch('changelog.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })
        .then(function (d) { st[1](d); }).catch(function () { st[1]([]); });
    }, []);
    return h(Sheet, { title: '업데이트 내역', onClose: p.onClose, footer: h('div', { className: 'right' }, h(D.Button, { variant: 'primary', onClick: p.onClose }, '닫기')) },
      list === null ? h('div', { className: 'hint' }, '불러오는 중…')
        : list.length === 0 ? h('div', { className: 'hint' }, '내역을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.')
        : h('ol', { className: 'changelog' }, list.map(function (v, i) {
            return h('li', { key: v.version },
              h('div', { className: 'cl-head' }, h('span', { className: 'cl-ver' }, 'v' + v.version),
                i === 0 && h(D.Badge, { tone: 'accent' }, '현재'), h('span', { className: 'hint' }, v.date)),
              h('div', { className: 'cl-reason' }, h('b', null, '사유 '), v.reason),
              h('ul', { className: 'cl-sum' }, v.summary.map(function (x, k) { return h('li', { key: k }, x); })));
          })));
  }

  /* ---------- 메모장: 날짜별 '업무 시작 전 정리'와 '마무리·인계' (이 기기에만 저장) ---------- */
  var NKEY = 'daybook:notes';
  function loadNotes() { try { var n = JSON.parse(localStorage.getItem(NKEY)); return n && typeof n === 'object' ? n : {}; } catch (e) { return {}; } }
  var TEMPLATE = {
    start: '■ 오늘 꼭 할 일\n- \n\n■ 회의·약속\n- \n\n■ 확인할 것\n- ',
    handoff: '■ 완료한 일\n- \n\n■ 진행 중 (다음에 이어서)\n- \n\n■ 전달·요청 사항\n- '
  };
  function appendText(cur, add) { return cur && cur.trim() ? cur.replace(/\s+$/, '') + '\n\n' + add : add; }

  function NotesPanel(p) {
    var date = p.date, n = p.notes[date] || {};
    var copied = useState(false);
    // 이 날짜 이전에 인계를 적은 가장 최근 날짜
    var prevDate = Object.keys(p.notes).filter(function (d) { return d < date && p.notes[d].handoff && p.notes[d].handoff.trim(); }).sort().pop();
    function set(field, text) { p.onChange(date, field, text); }
    function eventsText() {
      var list = p.events.filter(function (e) { return e.date === date; }).sort(byTime);
      return list.length ? '■ 오늘 일정\n' + list.map(function (e) { return '- ' + (e.allDay ? '종일' : e.start + '–' + e.end) + ' ' + e.title + ' (' + CAT[e.category] + ')'; }).join('\n') : '■ 오늘 일정\n- 없음';
    }
    function tasksText() {
      var open = p.tasks.filter(function (t) { return !t.done; });
      var doneToday = p.tasks.filter(function (t) { return t.done && t.due === date; });
      return '■ 남은 할 일\n' + (open.length ? open.map(function (t) { var d = dueInfo(t.due, date); return '- ' + t.title + (d.label ? ' (' + d.label + ')' : ''); }).join('\n') : '- 없음') +
        (doneToday.length ? '\n\n■ 오늘 마감 중 완료\n' + doneToday.map(function (t) { return '- ' + t.title; }).join('\n') : '');
    }
    function copy() {
      var text = (n.handoff || '').trim(); if (!text) return;
      var done = function () { copied[1](true); setTimeout(function () { copied[1](false); }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {}); else done();
    }
    var label = date === todayStr() ? '오늘' : dayLabel(date);
    return h('aside', { className: 'notes', 'aria-label': '메모장' },
      h('div', { className: 'notes-head' },
        h('div', { className: 'notes-title' }, '메모', h('span', { className: 'notes-date' }, dayLabel(date))),
        h('div', { className: 'notes-nav' },
          h('button', { type: 'button', className: 'icon-btn', 'aria-label': '이전 날 메모', onClick: function () { p.onDate(addDays(date, -1)); } }, '‹'),
          h('button', { type: 'button', className: 'icon-btn', 'aria-label': '다음 날 메모', onClick: function () { p.onDate(addDays(date, 1)); } }, '›'),
          date !== todayStr() && h(D.Button, { size: 'sm', onClick: function () { p.onDate(todayStr()); } }, '오늘'),
          h('button', { type: 'button', className: 'icon-btn', 'aria-label': '메모장 닫기 (M)', title: '닫기 (M)', onClick: p.onClose }, '✕'))),
      h('div', { className: 'notes-body' },
        prevDate && h('details', { className: 'notes-prev', open: !(n.start && n.start.trim()) },
          h('summary', null, (diffDays(date, prevDate) === 1 ? '어제' : dayLabel(prevDate)) + ' 인계'),
          h('pre', null, p.notes[prevDate].handoff.trim()),
          h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () { set('start', appendText(n.start, '■ 이어받은 일 (' + dayLabel(prevDate) + ' 인계)\n' + p.notes[prevDate].handoff.trim())); } }, '시작 전 정리로 가져오기')),
        h('section', { className: 'notes-sec' },
          h('div', { className: 'notes-sec-head' },
            h('label', { htmlFor: 'note-start' }, '업무 시작 전 정리'),
            h('div', { className: 'notes-tools' },
              h(D.Button, { size: 'sm', variant: 'ghost', title: label + ' 일정을 붙여 넣기', onClick: function () { set('start', appendText(n.start, eventsText())); } }, '일정 넣기'),
              !(n.start && n.start.trim()) && h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () { set('start', TEMPLATE.start); } }, '양식'))),
          h('textarea', { id: 'note-start', className: 'textarea notes-text', value: n.start || '', placeholder: '오늘 할 일의 순서, 회의 전 확인할 것, 필요한 자료…', onChange: function (e) { set('start', e.target.value); } })),
        h('section', { className: 'notes-sec' },
          h('div', { className: 'notes-sec-head' },
            h('label', { htmlFor: 'note-handoff' }, '마무리 · 인계'),
            h('div', { className: 'notes-tools' },
              h(D.Button, { size: 'sm', variant: 'ghost', title: '남은 할 일을 붙여 넣기', onClick: function () { set('handoff', appendText(n.handoff, tasksText())); } }, '할 일 넣기'),
              !(n.handoff && n.handoff.trim()) && h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () { set('handoff', TEMPLATE.handoff); } }, '양식'),
              n.handoff && n.handoff.trim() && h(D.Button, { size: 'sm', variant: 'ghost', onClick: copy }, copied[0] ? '복사됨' : '복사'))),
          h('textarea', { id: 'note-handoff', className: 'textarea notes-text', value: n.handoff || '', placeholder: '오늘 끝낸 일, 이어서 할 일, 전달할 내용… 다음 날 메모 위에 그대로 보여요.', onChange: function (e) { set('handoff', e.target.value); } }))),
      h('div', { className: 'notes-foot' }, n.at ? '자동 저장됨 · ' + n.at.slice(11, 16) : '입력하면 자동 저장돼요', ' · 이 기기에만 저장'));
  }

  /* ---------- 화면: 대시보드 ---------- */
  function Dashboard(p) {
    var today = p.today, now = p.now;
    var todays = p.events.filter(function (e) { return e.date === today; }).sort(byTime);
    var timed = todays.filter(function (e) { return !e.allDay; });
    var next = timed.filter(function (e) { return hm(e.start) > hm(now); })[0];
    var open = p.tasks.filter(function (t) { return !t.done; });
    var overdue = open.filter(function (t) { return t.due && t.due < today; });
    var wk = weekRange(today);
    function weekStats(cat) {
      var list = p.tasks.filter(function (t) { return t.due && t.due >= wk[0] && t.due <= wk[1] && (!cat || t.category === cat); });
      return { done: list.filter(function (t) { return t.done; }).length, total: list.length };
    }
    var all = weekStats(), w = weekStats('work'), ps = weekStats('personal');
    var shownTasks = open.slice(0, 6);
    var upcoming = p.events.filter(function (e) { return e.date > today && e.date <= addDays(today, 7); })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : byTime(a, b); }).slice(0, 6);
    var s0 = 8, e0 = 19;
    timed.forEach(function (e) { s0 = Math.min(s0, Math.floor(hm(e.start))); e0 = Math.max(e0, Math.ceil(hm(e.end))); });

    return h(D.DashboardGrid, { key: 'dash', title: dayLabel(today), density: p.density, onDensityChange: p.onDensity },
      h(D.Panel, { span: 12, title: '요약' },
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 'var(--db-gap)' } },
          h(D.StatCard, { label: '오늘 일정', value: todays.length, unit: '건', delta: next ? '다음 ' + next.start + ' ' + next.title : '남은 일정 없음', onClick: function () { p.go('day', today); } }),
          h(D.StatCard, { label: '남은 할 일', value: open.length, unit: '개', delta: open.filter(function (t) { return t.due === today; }).length + '개 오늘 마감', onClick: function () { p.go('tasks', null, 'open'); } }),
          h(D.StatCard, { label: '이번 주 완료율', value: all.total ? Math.round(all.done / all.total * 100) : 0, unit: '%', delta: all.done + ' / ' + all.total + ' 완료', tone: 'accent', onClick: function () { p.go('tasks', null, 'all'); } }),
          h(D.StatCard, { label: '지연된 할 일', value: overdue.length, unit: '개', delta: overdue.length ? '가장 오래된 것 ' + diffDays(today, overdue.map(function (t) { return t.due; }).sort()[0]) + '일' : '지연 없음', tone: overdue.length ? 'danger' : 'success', onClick: function () { p.go('tasks', null, 'overdue'); } }))),
      h(D.Panel, { span: 7, title: '오늘 타임라인', count: todays.length, flush: true, action: h(D.Button, { variant: 'ghost', size: 'sm', onClick: function () { p.newEvent({ date: today }); } }, '+ 일정') },
        todays.filter(function (e) { return e.allDay; }).length > 0 && h('div', { className: 'allday' }, todays.filter(function (e) { return e.allDay; }).map(function (e) { return h(D.EventChip, { key: e.id, layout: 'inline', category: e.category, time: '종일', title: e.title, done: e.done, onClick: function () { p.editEvent(e); } }); })),
        h(Timeline, { key: 'tl' + p.version, date: today, events: timed, startHour: s0, endHour: e0, now: now, hourHeight: 44, onEdit: p.editEvent, onUpdate: p.updateEvent, onCreate: p.newEvent })),
      h(D.Panel, { span: 5, title: '할 일', count: open.length, flush: true, action: h(D.Button, { variant: 'ghost', size: 'sm', onClick: function () { p.newTask({}); } }, '+ 할 일') },
        shownTasks.length
          ? h(TaskListBox, { key: 'tasks' + p.version, all: p.allTasks, shown: shownTasks, today: today, onCommit: p.commitTasks, onEdit: p.editTask })
          : h('div', { className: 'dash-empty' }, '남은 할 일이 없어요.')),
      h(D.Panel, { span: 5, title: '이번 주 목표' },
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' } },
          h(D.ProgressBar, { label: '업무', value: w.done, max: w.total || 1, valueText: w.done + ' / ' + w.total, tone: 'work' }),
          h(D.ProgressBar, { label: '개인', value: ps.done, max: ps.total || 1, valueText: ps.done + ' / ' + ps.total, tone: 'personal' }),
          h('div', { className: 'hint' }, '이번 주(월–일) 마감인 할 일 기준'))),
      h(D.Panel, { span: 7, title: '다가오는 일정', count: upcoming.length, flush: true },
        upcoming.length ? h(Agenda, { events: upcoming, withDate: true, onOpen: p.editEvent }) : h('div', { className: 'dash-empty' }, '7일 안에 잡힌 일정이 없어요.')));
  }

  function Agenda(p) {
    return h('div', { className: 'agenda-list' }, p.events.map(function (e) {
      return h('button', { key: e.id, type: 'button', className: 'agenda-item' + (e.done ? ' is-done' : ''), onClick: function () { p.onOpen(e); } },
        h('span', { className: 'db-dot db-dot-' + e.category }),
        h('span', { className: 't' }, e.title),
        h('span', { className: 'm' }, (p.withDate ? dayLabel(e.date) + ' · ' : '') + (e.allDay ? '종일' : e.start + '–' + e.end) + ' · ' + CAT[e.category] + (e.location ? ' · ' + e.location : '')));
    }));
  }

  /* 타임라인: 끌어서 이동·길이 조절, 끌지 않고 누르면 편집, 빈 곳 더블클릭으로 새 일정 */
  function Timeline(p) {
    var H = p.hourHeight || 48, wrap = useRef(null);
    var evs = layoutColumns(p.events).map(function (e) {
      return { id: e.id, title: e.title, category: e.category, start: e.start, end: e.end, location: e.location, done: e.done, column: e.column, columns: e.columns };
    });
    return h('div', { ref: wrap,
        onDoubleClick: function (ev) {
          if (ev.target.closest('.db-chip')) return;
          var tl = wrap.current.querySelector('.db-tl'), y = ev.clientY - tl.getBoundingClientRect().top - 8;
          var hr = p.startHour + Math.max(0, y) / H, s = Math.floor(hr * 2) / 2;
          var st = pad(Math.floor(s)) + ':' + (s % 1 ? '30' : '00'), en = pad(Math.min(23, Math.floor(s) + 1)) + ':' + (s % 1 ? '30' : '00');
          p.onCreate({ date: p.date, start: st, end: en });
        } },
      h(D.DayTimeline, { events: evs, startHour: p.startHour, endHour: p.endHour, hourHeight: H, now: p.date === todayStr() ? p.now : undefined,
        onChange: function (cur, changed) {
          var orig = p.events.filter(function (e) { return e.id === changed.id; })[0]; if (!orig) return;
          if (orig.start === changed.start && orig.end === changed.end) p.onEdit(orig);
          else p.onUpdate(Object.assign({}, orig, { start: changed.start, end: changed.end }), changed.title + ' → ' + changed.start + '–' + changed.end);
        } }));
  }

  function TaskListBox(p) {
    var views = p.shown.map(function (t) { return taskView(t, p.today); });
    var ids = p.shown.map(function (t) { return t.id; });
    return h('div', { title: '끌어서 순서 변경 · 더블클릭해 편집',
        onDoubleClick: function (ev) {
          var row = ev.target.closest('.db-task'); if (!row || ev.target.closest('.db-check')) return;
          var i = Array.prototype.indexOf.call(row.parentNode.querySelectorAll('.db-task'), row);
          if (i >= 0) p.onEdit(p.shown[i]);
        } },
      h(D.TaskList, { tasks: views, onChange: function (next) {
        var toggled = next.filter(function (n) { var o = p.shown.filter(function (t) { return t.id === n.id; })[0]; return o && !!o.done !== n.done; })[0];
        p.onCommit(mergeSubset(p.all, ids, next), toggled ? (toggled.done ? '완료: ' : '다시 할 일: ') + toggled.title : '순서를 바꿨어요');
      } }));
  }

  /* ---------- 화면: 캘린더 ---------- */
  function CalendarView(p) {
    var y = p.month[0], m = p.month[1], sel = p.cursor;
    var prefix = y + '-' + pad(m) + '-';
    var map = {};
    p.events.filter(function (e) { return e.date.indexOf(prefix) === 0; }).sort(byTime).forEach(function (e) {
      var d = +e.date.slice(8); (map[d] = map[d] || []).push({ id: e.id, title: e.title, category: e.category, time: e.allDay ? '종일' : e.start, done: e.done,
        onClick: function (ev) { ev.stopPropagation(); p.editEvent(e); } });
    });
    var today = p.today, todayNum = today.indexOf(prefix) === 0 ? +today.slice(8) : undefined;
    var selNum = sel.indexOf(prefix) === 0 ? +sel.slice(8) : undefined;
    var dayEvents = p.events.filter(function (e) { return e.date === sel; }).sort(byTime);
    var dayTasks = p.tasks.filter(function (t) { return t.due === sel; });
    return h('div', { className: 'cal-layout' },
      h('div', { onDoubleClick: function (ev) {
          var cell = ev.target.closest('.db-day'); if (!cell || cell.classList.contains('is-out') || ev.target.closest('.db-chip-inline')) return;
          p.newEvent({ date: prefix + pad(+cell.querySelector('.db-day-num').textContent) });
        } },
        h(D.MonthCalendar, { key: prefix + p.version + '-' + selNum, year: y, month: m, today: todayNum, selected: selNum, events: map, maxPerDay: 3,
          onSelect: function (d) { p.setCursor(prefix + pad(d)); },
          onMore: function (d) { p.setCursor(prefix + pad(d)); },
          onMove: function (mv) {
            var e = p.events.filter(function (x) { return x.id === mv.event.id; })[0];
            if (e) p.updateEvent(Object.assign({}, e, { date: prefix + pad(mv.to) }), e.title + ' → ' + m + '월 ' + mv.to + '일');
          } }),
        h('p', { className: 'hint', style: { margin: 'var(--space-2) 0 0' } }, '일정을 끌어 다른 날짜로 옮기고, 빈 칸을 더블클릭하면 새 일정을 만들어요.')),
      h('aside', { className: 'agenda', 'aria-label': dayLabel(sel) + ' 일정' },
        h('div', { className: 'agenda-head' }, dayLabel(sel),
          h('div', { style: { display: 'flex', gap: 4 } },
            h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () { p.go('day', sel); } }, '하루 보기'),
            h(D.Button, { size: 'sm', onClick: function () { p.newEvent({ date: sel }); } }, '+ 일정'))),
        dayEvents.length ? h(Agenda, { events: dayEvents, onOpen: p.editEvent }) : h('div', { className: 'empty' }, '일정이 없어요.'),
        dayTasks.length > 0 && h('div', null,
          h('div', { className: 'side-label', style: { margin: 'var(--space-3) var(--space-4) var(--space-1)' } }, '이날 마감인 할 일'),
          dayTasks.map(function (t) {
            return h('button', { key: t.id, type: 'button', className: 'agenda-item' + (t.done ? ' is-done' : ''), onClick: function () { p.editTask(t); } },
              h('span', { className: 'db-dot db-dot-' + t.category }), h('span', { className: 't' }, t.title), h('span', { className: 'm' }, t.done ? '완료' : CAT[t.category]));
          }))));
  }

  /* ---------- 화면: 하루 ---------- */
  function DayView(p) {
    var list = p.events.filter(function (e) { return e.date === p.cursor; });
    var allDay = list.filter(function (e) { return e.allDay; }), timed = list.filter(function (e) { return !e.allDay; });
    var s0 = 7, e0 = 22;
    timed.forEach(function (e) { s0 = Math.min(s0, Math.floor(hm(e.start))); e0 = Math.max(e0, Math.ceil(hm(e.end))); });
    return h('div', { className: 'day-wrap' },
      h('div', { className: 'day-card' },
        h('div', { className: 'allday' }, h('span', { className: 'hint', style: { width: 48 } }, '종일'),
          allDay.length ? allDay.map(function (e) { return h(D.EventChip, { key: e.id, layout: 'inline', category: e.category, title: e.title, done: e.done, onClick: function () { p.editEvent(e); } }); })
            : h('span', { className: 'hint' }, '없음')),
        h(Timeline, { key: p.cursor + p.version, date: p.cursor, events: timed, startHour: s0, endHour: e0, now: p.now, hourHeight: 48, onEdit: p.editEvent, onUpdate: p.updateEvent, onCreate: p.newEvent })),
      h('p', { className: 'hint' }, '일정을 끌어 시간을 옮기고, 아래 가장자리를 끌어 길이를 바꿔요(15분 단위). 빈 시간을 더블클릭하면 새 일정, 일정을 누르면 편집.'));
  }

  /* ---------- 화면: 할 일 ---------- */
  function TasksView(p) {
    var qs = useState(''), qc = useState('work');
    var f = p.filter, today = p.today;
    var shown = p.tasks.filter(function (t) {
      if (f === 'open') return !t.done;
      if (f === 'done') return t.done;
      if (f === 'overdue') return !t.done && t.due && t.due < today;
      return true;
    });
    function add() {
      var title = qs[0].trim(); if (!title) return;
      p.commitTasks(p.allTasks.concat([{ id: uid(), title: title, category: qc[0] }]), '할 일을 추가했어요');
      qs[1]('');
    }
    return h('div', { className: 'tasks-wrap' },
      h('div', { className: 'tasks-bar' },
        h(D.ViewSwitch, { label: '할 일 보기', value: f, onChange: p.setFilter, options: [{ value: 'open', label: '진행 중' }, { value: 'overdue', label: '지연' }, { value: 'done', label: '완료' }, { value: 'all', label: '전체' }] }),
        h('form', { className: 'quick-add', onSubmit: function (e) { e.preventDefault(); add(); } },
          h('input', { className: 'input', value: qs[0], placeholder: '빠른 추가 — 입력 후 Enter', 'aria-label': '빠른 할 일 추가', onChange: function (e) { qs[1](e.target.value); } }),
          h('select', { className: 'select', style: { width: 84 }, value: qc[0], 'aria-label': '분류', onChange: function (e) { qc[1](e.target.value); } },
            h('option', { value: 'work' }, '업무'), h('option', { value: 'personal' }, '개인')),
          h(D.Button, { variant: 'primary', type: 'submit' }, '추가'))),
      h('div', { className: 'list-card' },
        shown.length ? h(TaskListBox, { key: f + p.version, all: p.allTasks, shown: shown, today: today, onCommit: p.commitTasks, onEdit: p.editTask })
          : h('div', { className: 'empty' }, f === 'overdue' ? '지연된 할 일이 없어요.' : f === 'done' ? '아직 완료한 할 일이 없어요.' : '할 일이 없어요.')),
      h('p', { className: 'hint' }, '행을 끌어 우선순위를 바꾸고, 더블클릭하면 마감일·메모를 편집해요.'));
  }

  /* ---------- 앱 ---------- */
  var VIEWS = [['dashboard', '대시보드'], ['calendar', '캘린더'], ['day', '하루'], ['tasks', '할 일']];
  function viewFromHash() { var v = location.hash.replace('#', ''); return VIEWS.some(function (x) { return x[0] === v; }) ? v : 'dashboard'; }

  function App() {
    var ds = useState(loadData), data = ds[0];
    var ss = useState(loadSettings), settings = ss[0];
    var vs = useState(viewFromHash), view = vs[0];
    var cs = useState(todayStr), cursor = cs[0];
    var ms = useState(function () { var d = new Date(); return [d.getFullYear(), d.getMonth() + 1]; }), month = ms[0];
    var tf = useState('open');
    var dlg = useState(null);
    var toast = useState(null);
    var ver = useState(0);
    var clock = useState(nowHM());
    var side = useState(false);
    var inst = useState(null);
    var ns = useState(loadNotes), notes = ns[0];
    var nd = useState(todayStr), noteDate = nd[0];
    var today = todayStr();
    // 처음엔 넓은 화면에서만 펼쳐 둔다(좁은 화면에선 내용을 덮으므로)
    var notesOpen = settings.notesOpen != null ? settings.notesOpen : window.innerWidth >= 1180;

    useEffect(function () { localStorage.setItem(NKEY, JSON.stringify(notes)); }, [notes]);
    function setNote(date, field, text) {
      ns[1](function (all) {
        var next = Object.assign({}, all), cur = Object.assign({}, next[date]);
        cur[field] = text; cur.at = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString();
        if (!(cur.start || '').trim() && !(cur.handoff || '').trim()) delete next[date]; else next[date] = cur;
        return next;
      });
    }

    useEffect(function () { localStorage.setItem(KEY, JSON.stringify(data)); }, [data]);
    useEffect(function () { localStorage.setItem(SKEY, JSON.stringify(settings)); D.applyTheme(document.documentElement, settings.mode, settings.accent);
      var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#0e6857'; }, [settings]);
    useEffect(function () { var t = setInterval(function () { clock[1](nowHM()); }, 30000); return function () { clearInterval(t); }; }, []);
    useEffect(function () { var f = function () { vs[1](viewFromHash()); }; window.addEventListener('hashchange', f); return function () { window.removeEventListener('hashchange', f); }; }, []);
    useEffect(function () { var f = function (e) { e.preventDefault(); inst[1](e); }; window.addEventListener('beforeinstallprompt', f); return function () { window.removeEventListener('beforeinstallprompt', f); }; }, []);
    useEffect(function () { if (!toast[0]) return; var t = setTimeout(function () { toast[1](null); }, 6000); return function () { clearTimeout(t); }; }, [toast[0]]);

    function commit(next, msg) {
      var prev = data;
      if (next === prev) return;
      var n = Object.assign({}, next);
      ds[1](n); ver[1](function (x) { return x + 1; });
      if (msg) toast[1]({ msg: msg, undo: function () { ds[1](prev); ver[1](function (x) { return x + 1; }); toast[1](null); } });
    }
    function setSettings(patch) { ss[1](function (s) { return Object.assign({}, s, patch); }); }
    function go(v, date, filter) {
      if (date) { cs[1](date); var d = parse(date); ms[1]([d.getFullYear(), d.getMonth() + 1]); }
      if (filter) tf[1](filter);
      if (location.hash !== '#' + v) location.hash = v; else vs[1](v);
      side[1](false);
    }
    var cats = settings.cats;
    var events = data.events.filter(function (e) { return cats[e.category]; });
    var tasks = data.tasks.filter(function (t) { return cats[t.category]; });

    var api = {
      today: today, now: clock[0], version: ver[0], events: events, tasks: tasks, allTasks: data.tasks, cursor: cursor, month: month,
      density: settings.density, onDensity: function (d) { setSettings({ density: d }); },
      go: go, setCursor: cs[1],
      newEvent: function (seedE) { dlg[1]({ type: 'event', item: Object.assign({ date: cursor }, seedE) }); },
      editEvent: function (e) { dlg[1]({ type: 'event', item: e }); },
      newTask: function (seedT) { dlg[1]({ type: 'task', item: seedT || {} }); },
      editTask: function (t) { dlg[1]({ type: 'task', item: t }); },
      updateEvent: function (e, msg) { commit(Object.assign({}, data, { events: data.events.map(function (x) { return x.id === e.id ? e : x; }) }), msg); },
      commitTasks: function (list, msg) { commit(Object.assign({}, data, { tasks: list }), msg); }
    };

    function shift(n) {
      if (view === 'calendar') { var y = month[0], m = month[1] + n; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } ms[1]([y, m]); }
      else if (view === 'day') { var c = addDays(cursor, n); cs[1](c); }
    }
    function goToday() { cs[1](today); var d = new Date(); ms[1]([d.getFullYear(), d.getMonth() + 1]); }

    // 키보드 단축키
    useEffect(function () {
      function onKey(e) {
        if (dlg[0] || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        var k = e.key.toLowerCase();
        if (k === 'n') { e.preventDefault(); api.newEvent({}); }
        else if (k === 't') { e.preventDefault(); api.newTask({}); }
        else if (k === 'm') { e.preventDefault(); setSettings({ notesOpen: !notesOpen }); }
        else if (k >= '1' && k <= '4') go(VIEWS[+k - 1][0]);
        else if (e.key === 'ArrowLeft') shift(-1);
        else if (e.key === 'ArrowRight') shift(1);
      }
      window.addEventListener('keydown', onKey); return function () { window.removeEventListener('keydown', onKey); };
    });

    var title = view === 'dashboard' ? '대시보드' : view === 'calendar' ? month[0] + '년 ' + month[1] + '월' : view === 'day' ? dayLabel(cursor) + (cursor === today ? ' · 오늘' : '') : '할 일';
    var openCount = data.tasks.filter(function (t) { return !t.done && cats[t.category]; }).length;
    var todayCount = events.filter(function (e) { return e.date === today; }).length;

    var miniMap = {};
    var mp = month[0] + '-' + pad(month[1]) + '-';
    events.forEach(function (e) { if (e.date.indexOf(mp) === 0) { var d = +e.date.slice(8); (miniMap[d] = miniMap[d] || []).push({ category: e.category, title: e.title }); } });

    var body;
    if (view === 'dashboard') body = h(Dashboard, api);
    else if (view === 'calendar') body = h(CalendarView, api);
    else if (view === 'day') body = h(DayView, api);
    else body = h(TasksView, Object.assign({}, api, { filter: tf[0], setFilter: tf[1] }));

    var d0 = dlg[0];
    return h('div', { className: 'app' + (side[0] ? ' show-side' : '') + (notesOpen ? ' has-notes' : '') },
      h('nav', { className: 'side', 'aria-label': '탐색' },
        h('div', { className: 'brand' }, h('img', { src: 'icons/icon-192.png', alt: '' }), 'Daybook'),
        h('div', { className: 'nav' }, VIEWS.map(function (v, i) {
          var c = v[0] === 'day' ? todayCount : v[0] === 'tasks' ? openCount : null;
          return h('button', { key: v[0], type: 'button', className: view === v[0] ? 'is-on' : '', 'aria-current': view === v[0] ? 'page' : undefined,
            title: v[1] + ' (' + (i + 1) + ')', onClick: function () { go(v[0], v[0] === 'day' && view !== 'day' ? today : null); } },
            v[1], c != null && h('span', { className: 'count' }, c));
        })),
        h('div', null, h('div', { className: 'side-label' }, '미니 캘린더'),
          h(D.MonthCalendar, { key: 'mini' + mp + ver[0] + cursor, compact: true, year: month[0], month: month[1], today: today.indexOf(mp) === 0 ? +today.slice(8) : undefined,
            selected: cursor.indexOf(mp) === 0 ? +cursor.slice(8) : undefined, events: miniMap,
            onSelect: function (d) { go('day', mp + pad(d)); } })),
        h('div', null, h('div', { className: 'side-label' }, '분류'),
          h('div', { className: 'cat-filter' }, ['work', 'personal'].map(function (c) {
            return h('label', { key: c }, h('input', { type: 'checkbox', 'aria-label': CAT[c] + ' 보기', checked: !!cats[c], onChange: function (e) { var n = Object.assign({}, cats); n[c] = e.target.checked; setSettings({ cats: n }); } }),
              h('span', { className: 'db-dot db-dot-' + c }), CAT[c]);
          }))),
        h('div', { className: 'side-foot' },
          inst[0] && h(D.Button, { variant: 'primary', onClick: function () { inst[0].prompt(); inst[0].userChoice.then(function () { inst[1](null); }); } }, '앱으로 설치'),
          h(D.Button, { variant: 'ghost', onClick: function () { dlg[1]({ type: 'settings' }); } }, '⚙ 설정 · 테마'),
          data.sample && h('div', { className: 'install-hint' }, '지금은 예시 데이터예요. 설정에서 지울 수 있어요.'),
          h('button', { type: 'button', className: 'version-btn', onClick: function () { dlg[1]({ type: 'changelog' }); } },
            h('span', null, 'v' + (window.DAYBOOK_VERSION || '?')), h('span', null, '업데이트 내역')))),
      h('main', { className: 'main' },
        h('header', { className: 'top' },
          h('button', { type: 'button', className: 'icon-btn menu-btn', 'aria-label': '메뉴', onClick: function () { side[1](!side[0]); } }, '☰'),
          h('h1', null, title),
          (view === 'calendar' || view === 'day') && h('div', { className: 'db-row', style: { padding: 0, gap: 4 } },
            h('button', { type: 'button', className: 'icon-btn', 'aria-label': '이전', onClick: function () { shift(-1); } }, '‹'),
            h('button', { type: 'button', className: 'icon-btn', 'aria-label': '다음', onClick: function () { shift(1); } }, '›'),
            h(D.Button, { onClick: goToday }, '오늘')),
          h('div', { className: 'spacer' }),
          h(D.Button, { onClick: function () { api.newTask({}); }, title: '할 일 추가 (T)' }, '+ 할 일'),
          h(D.Button, { variant: 'primary', onClick: function () { api.newEvent({}); }, title: '일정 추가 (N)' }, '+ 일정'),
          h('button', { type: 'button', className: 'icon-btn notes-toggle' + (notesOpen ? ' is-on' : ''), 'aria-pressed': notesOpen, 'aria-label': '메모장 (M)', title: '메모장 열기/닫기 (M)',
            onClick: function () { setSettings({ notesOpen: !notesOpen }); } }, '✎')),
        h('div', { className: 'content' }, body)),
      notesOpen && h(NotesPanel, { date: noteDate, notes: notes, events: data.events, tasks: data.tasks, onChange: setNote, onDate: nd[1],
        onClose: function () { setSettings({ notesOpen: false }); } }),
      d0 && d0.type === 'event' && h(EventDialog, { key: 'ev' + (d0.item.id || 'new'), item: d0.item, onClose: function () { dlg[1](null); },
        onSave: function (e) {
          var exists = data.events.some(function (x) { return x.id === e.id; });
          commit(Object.assign({}, data, { events: exists ? data.events.map(function (x) { return x.id === e.id ? e : x; }) : data.events.concat([e]) }), exists ? '일정을 고쳤어요' : '일정을 추가했어요');
          if (!cats[e.category]) { var n = Object.assign({}, cats); n[e.category] = true; setSettings({ cats: n }); }
          dlg[1](null);
        },
        onDelete: function (e) { commit(Object.assign({}, data, { events: data.events.filter(function (x) { return x.id !== e.id; }) }), '일정을 지웠어요'); dlg[1](null); } }),
      d0 && d0.type === 'task' && h(TaskDialog, { key: 'tk' + (d0.item.id || 'new'), item: d0.item, onClose: function () { dlg[1](null); },
        onSave: function (t) {
          var exists = data.tasks.some(function (x) { return x.id === t.id; });
          commit(Object.assign({}, data, { tasks: exists ? data.tasks.map(function (x) { return x.id === t.id ? t : x; }) : data.tasks.concat([t]) }), exists ? '할 일을 고쳤어요' : '할 일을 추가했어요');
          if (!cats[t.category]) { var n = Object.assign({}, cats); n[t.category] = true; setSettings({ cats: n }); }
          dlg[1](null);
        },
        onDelete: function (t) { commit(Object.assign({}, data, { tasks: data.tasks.filter(function (x) { return x.id !== t.id; }) }), '할 일을 지웠어요'); dlg[1](null); } }),
      d0 && d0.type === 'changelog' && h(ChangelogDialog, { onClose: function () { dlg[1](null); } }),
      d0 && d0.type === 'settings' && h(SettingsDialog, { settings: settings, data: data, notes: notes, onNotes: ns[1], onClose: function () { dlg[1](null); }, onSettings: setSettings,
        toast: function (m) { toast[1]({ msg: m }); },
        onReplace: function (d, msg) { commit(d, msg); } }),
      toast[0] && h('div', { className: 'toast', role: 'status' }, toast[0].msg, toast[0].undo && h('button', { type: 'button', onClick: toast[0].undo }, '되돌리기')));
  }

  ReactDOM.createRoot(document.getElementById('app')).render(h(App));
})();
