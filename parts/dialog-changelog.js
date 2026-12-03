/* 부품: 업데이트 내역 창 — changelog.json의 버전별 사유·요약. */
(function (K) {
  var h = K.h, D = K.D, R = K.R;
  K.register({
    id: 'dialog.changelog', slot: 'dialog', name: '업데이트 내역 창', order: 40,
    description: '버전별 날짜·사유·요약을 보여준다.',
    component: function ChangelogDialog(p) {
      var st = R.useState(null), list = st[0];
      R.useEffect(function () {
        if (!K.fetch) { st[1]([]); return; }
        K.fetch('changelog.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) { st[1](d); }).catch(function () { st[1]([]); });
      }, []);
      return h(p.ctx.ui.Sheet, { title: '업데이트 내역', onClose: p.onClose, footer: h('div', { className: 'right' }, h(D.Button, { variant: 'primary', onClick: p.onClose }, '닫기')) },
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
  });
})(DaybookKit);
