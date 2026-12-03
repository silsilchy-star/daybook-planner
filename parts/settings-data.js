/* 부품: 데이터 설정 — 백업 내보내기·불러오기(일정·할 일·메모·설치한 부품), 예시 데이터 지우기, 모두 지우기. */
(function (K) {
  var h = K.h, D = K.D, U = K.util, R = K.R;
  K.register({
    id: 'settings.data', slot: 'settings', name: '데이터', label: '데이터 (이 기기에만 저장돼요)', order: 30, required: true,
    description: 'JSON 백업과 데이터 지우기.',
    component: function DataSettings(p) {
      var ctx = p.ctx, fileRef = R.useRef(null);
      function exportJson() {
        var mods = K.mods ? K.mods.list() : [];
        var body = Object.assign({}, ctx.data, { notes: ctx.notes, parts: ctx.settings.parts, mods: mods });
        var blob = new Blob([JSON.stringify(body, null, 2)], { type: 'application/json' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'daybook-backup-' + ctx.today + '.json';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      }
      function importJson(ev) {
        var file = ev.target.files[0]; if (!file) return;
        file.text().then(function (txt) {
          var d = JSON.parse(txt);
          if (!d || !Array.isArray(d.events) || !Array.isArray(d.tasks)) throw new Error('형식 오류');
          if (d.notes && typeof d.notes === 'object') ctx.replaceNotes(d.notes);
          if (d.parts && typeof d.parts === 'object') ctx.setSettings({ parts: d.parts });
          var mods = Array.isArray(d.mods) ? d.mods : [];
          if (mods.length && K.mods && confirm('백업에 사용자 부품 ' + mods.length + '개가 있어요. 함께 설치할까요? 믿을 수 있는 백업일 때만 설치하세요.')) {
            mods.forEach(function (m) { try { K.mods.install(m.code, { id: m.id, name: m.name, source: m.source, url: m.url }); } catch (e) { ctx.toast(m.name + ' 부품을 설치하지 못했어요'); } });
          }
          ctx.replaceData(d, '백업을 불러왔어요');
        }).catch(function () { ctx.toast('불러올 수 없는 파일이에요'); });
        ev.target.value = '';
      }
      return h('div', null,
        h('div', { className: 'db-row', style: { padding: 0 } },
          h(D.Button, { onClick: exportJson }, '백업 내보내기'),
          h(D.Button, { onClick: function () { fileRef.current.click(); } }, '백업 불러오기'),
          h('input', { ref: fileRef, type: 'file', accept: 'application/json,.json', hidden: true, onChange: importJson })),
        h('div', { className: 'db-row', style: { padding: 0 } },
          ctx.sample && h(D.Button, { variant: 'ghost', onClick: function () { ctx.replaceData({}, '예시 데이터를 지웠어요'); } }, '예시 데이터 지우기'),
          h(D.Button, { variant: 'danger', onClick: function () { if (confirm('모든 일정과 할 일을 지울까요? 되돌리기로 한 번 복구할 수 있어요.')) ctx.replaceData({}, '모두 지웠어요'); } }, '모두 지우기')));
    }
  });
})(DaybookKit);
