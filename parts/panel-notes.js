/* 부품: 메모장(오른쪽 패널) — 날짜별 '업무 시작 전 정리'와 '마무리·인계'. 이 기기에만 자동 저장. */
(function (K) {
  var h = K.h, D = K.D, U = K.util, R = K.R;
  var TEMPLATE = {
    start: '■ 오늘 꼭 할 일\n- \n\n■ 회의·약속\n- \n\n■ 확인할 것\n- ',
    handoff: '■ 완료한 일\n- \n\n■ 진행 중 (다음에 이어서)\n- \n\n■ 전달·요청 사항\n- '
  };
  K.register({
    id: 'panel.notes', slot: 'panel', name: '메모장', order: 10, icon: '✎', key: 'm',
    description: '업무 시작 전 정리와 마무리 인계를 날짜별로 적는 개인 메모. 전날 인계를 이어받을 수 있다.',
    options: [{ key: 'carry', label: '전날 인계 보여주기', type: 'toggle', default: true }],
    component: function NotesPanel(p) {
      var ctx = p.ctx, ds = R.useState(ctx.today), date = ds[0], all = ctx.notes, n = all[date] || {};
      var copied = R.useState(false);
      var prevDate = p.opts.carry && Object.keys(all).filter(function (d) { return d < date && all[d].handoff && all[d].handoff.trim(); }).sort().pop();
      function set(field, text) { ctx.setNote(date, field, text); }
      function eventsText() {
        var list = ctx.allEvents.filter(function (e) { return e.date === date; }).sort(U.byTime);
        return '■ 오늘 일정\n' + (list.length ? list.map(function (e) { return '- ' + (e.allDay ? '종일' : e.start + '–' + e.end) + ' ' + e.title + ' (' + U.CAT[e.category] + ')'; }).join('\n') : '- 없음');
      }
      function tasksText() {
        var open = ctx.allTasks.filter(function (t) { return !t.done; });
        var doneToday = ctx.allTasks.filter(function (t) { return t.done && t.due === date; });
        return '■ 남은 할 일\n' + (open.length ? open.map(function (t) { var d = U.dueInfo(t.due, date); return '- ' + t.title + (d.label ? ' (' + d.label + ')' : ''); }).join('\n') : '- 없음') +
          (doneToday.length ? '\n\n■ 오늘 마감 중 완료\n' + doneToday.map(function (t) { return '- ' + t.title; }).join('\n') : '');
      }
      function copy() {
        var text = (n.handoff || '').trim(); if (!text) return;
        var done = function () { copied[1](true); setTimeout(function () { copied[1](false); }, 1500); };
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {}); else done();
      }
      var label = date === ctx.today ? '오늘' : U.dayLabel(date);
      return h('aside', { className: 'notes', 'aria-label': '메모장' },
        h('div', { className: 'notes-head' },
          h('div', { className: 'notes-title' }, '메모', h('span', { className: 'notes-date' }, U.dayLabel(date))),
          h('div', { className: 'notes-nav' },
            h('button', { type: 'button', className: 'icon-btn', 'aria-label': '이전 날 메모', onClick: function () { ds[1](U.addDays(date, -1)); } }, '‹'),
            h('button', { type: 'button', className: 'icon-btn', 'aria-label': '다음 날 메모', onClick: function () { ds[1](U.addDays(date, 1)); } }, '›'),
            date !== ctx.today && h(D.Button, { size: 'sm', onClick: function () { ds[1](ctx.today); } }, '오늘'),
            p.onClose && h('button', { type: 'button', className: 'icon-btn', 'aria-label': '메모장 닫기 (M)', title: '닫기 (M)', onClick: p.onClose }, '✕'))),
        h('div', { className: 'notes-body' },
          prevDate && h('details', { className: 'notes-prev', open: !(n.start && n.start.trim()) },
            h('summary', null, (U.diffDays(date, prevDate) === 1 ? '어제' : U.dayLabel(prevDate)) + ' 인계'),
            h('pre', null, all[prevDate].handoff.trim()),
            h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () { set('start', U.appendText(n.start, '■ 이어받은 일 (' + U.dayLabel(prevDate) + ' 인계)\n' + all[prevDate].handoff.trim())); } }, '시작 전 정리로 가져오기')),
          h('section', { className: 'notes-sec' },
            h('div', { className: 'notes-sec-head' },
              h('label', { htmlFor: 'note-start' }, '업무 시작 전 정리'),
              h('div', { className: 'notes-tools' },
                h(D.Button, { size: 'sm', variant: 'ghost', title: label + ' 일정을 붙여 넣기', onClick: function () { set('start', U.appendText(n.start, eventsText())); } }, '일정 넣기'),
                !(n.start && n.start.trim()) && h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () { set('start', TEMPLATE.start); } }, '양식'))),
            h('textarea', { id: 'note-start', className: 'textarea notes-text', value: n.start || '', placeholder: '오늘 할 일의 순서, 회의 전 확인할 것, 필요한 자료…', onChange: function (e) { set('start', e.target.value); } })),
          h('section', { className: 'notes-sec' },
            h('div', { className: 'notes-sec-head' },
              h('label', { htmlFor: 'note-handoff' }, '마무리 · 인계'),
              h('div', { className: 'notes-tools' },
                h(D.Button, { size: 'sm', variant: 'ghost', title: '남은 할 일을 붙여 넣기', onClick: function () { set('handoff', U.appendText(n.handoff, tasksText())); } }, '할 일 넣기'),
                !(n.handoff && n.handoff.trim()) && h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () { set('handoff', TEMPLATE.handoff); } }, '양식'),
                n.handoff && n.handoff.trim() && h(D.Button, { size: 'sm', variant: 'ghost', onClick: copy }, copied[0] ? '복사됨' : '복사'))),
            h('textarea', { id: 'note-handoff', className: 'textarea notes-text', value: n.handoff || '', placeholder: '오늘 끝낸 일, 이어서 할 일, 전달할 내용… 다음 날 메모 위에 그대로 보여요.', onChange: function (e) { set('handoff', e.target.value); } }))),
        h('div', { className: 'notes-foot' }, n.at ? '자동 저장됨 · ' + n.at.slice(11, 16) : '입력하면 자동 저장돼요', ' · 이 기기에만 저장'));
    }
  });
})(DaybookKit);
