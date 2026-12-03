/* 부품: 창작마당 — 부품 켜고 끄기·순서·옵션, 공개 부품 둘러보기·설치, 파일/주소/코드로 설치, 템플릿 받기. */
(function (K) {
  var h = K.h, D = K.D, R = K.R;
  var CATALOG = 'workshop/catalog.json';
  var GUIDE = 'https://github.com/silsilchy-star/daybook-planner/blob/main/workshop/README.md';

  function OptionEditor(p) {
    var ctx = p.ctx, part = p.part, o = ctx.opts(part.id);
    function set(k, v) { var x = {}; x[k] = v; ctx.setPart(part.id, { opts: x }); }
    return h('div', { className: 'ws-opts' }, part.options.map(function (op) {
      var v = o[op.key], input;
      if (op.type === 'toggle') input = h('input', { type: 'checkbox', checked: !!v, onChange: function (e) { set(op.key, e.target.checked); } });
      else if (op.type === 'select') input = h('select', { className: 'select', value: String(v), onChange: function (e) {
          var c = op.choices.filter(function (c) { return String(c[0]) === e.target.value; })[0]; set(op.key, c ? c[0] : e.target.value); } },
        op.choices.map(function (c) { return h('option', { key: c[0], value: String(c[0]) }, c[1]); }));
      else input = h('input', { className: 'input', type: op.type === 'number' ? 'number' : 'text', value: v == null ? '' : v,
        onChange: function (e) { set(op.key, op.type === 'number' ? +e.target.value : e.target.value); } });
      return h('label', { key: op.key, className: 'ws-opt' + (op.type === 'toggle' ? ' is-toggle' : '') }, h('span', null, op.label), input);
    }));
  }

  function PartRow(p) {
    var ctx = p.ctx, part = p.part, st = ctx.partState(part.id), open = R.useState(false);
    var replaced = part.replaces && K.get(part.replaces);
    return h('div', { className: 'ws-part' + (st.enabled ? '' : ' is-off') },
      h('div', { className: 'ws-part-main' },
        h('div', { className: 'ws-part-text' },
          h('div', { className: 'ws-part-name' }, part.name,
            h(D.Badge, { tone: part.source === 'user' ? 'accent' : 'neutral' }, part.source === 'user' ? '사용자' : '기본'),
            h('span', { className: 'hint' }, 'v' + part.version + ' · ' + part.author)),
          part.description && h('div', { className: 'hint' }, part.description),
          replaced && h('div', { className: 'hint' }, '켜면 기본 부품 「' + replaced.name + '」 대신 쓰여요')),
        h('div', { className: 'ws-part-act' },
          part.options.length > 0 && h(D.Button, { size: 'sm', variant: 'ghost', 'aria-expanded': open[0], onClick: function () { open[1](!open[0]); } }, open[0] ? '옵션 닫기' : '옵션'),
          part.required ? h('span', { className: 'hint' }, '필수')
            : h('label', { className: 'ws-switch', title: st.enabled ? '끄기' : '켜기' },
                h('input', { type: 'checkbox', checked: st.enabled, 'aria-label': part.name + ' 켜기', onChange: function (e) { ctx.setPart(part.id, { enabled: e.target.checked }); } }),
                h('span', null)))),
      open[0] && h(OptionEditor, { ctx: ctx, part: part }));
  }

  /* 켜고 끄기: 자리별 목록, 끌어서 순서 바꾸기 */
  function Installed(p) {
    var ctx = p.ctx, slots = Object.keys(K.SLOTS).filter(function (s) { return K.all().some(function (x) { return x.slot === s; }); });
    var sel = R.useState(p.slot && slots.indexOf(p.slot) >= 0 ? p.slot : slots[0]), slot = sel[0];
    var list = K.all().filter(function (x) { return x.slot === slot; })
      .sort(function (a, b) { return ctx.partState(a.id).order - ctx.partState(b.id).order || a.seq - b.seq; });
    var mods = K.mods ? K.mods.list() : [];
    var orderable = slot !== 'dialog' && slot !== 'command';
    return h('div', { className: 'ws-sec' },
      h('div', { className: 'ws-slots', role: 'tablist', 'aria-label': '부품 자리' }, slots.map(function (s) {
        var n = K.all().filter(function (x) { return x.slot === s; }).length;
        return h('button', { key: s, type: 'button', role: 'tab', 'aria-selected': s === slot, className: 'ws-slot' + (s === slot ? ' is-on' : ''), onClick: function () { sel[1](s); } },
          K.SLOTS[s], h('span', { className: 'count' }, n));
      })),
      h('div', { className: 'ws-bar' },
        h('div', { className: 'hint' }, orderable ? '⠿ 손잡이를 끌어 순서를 바꿔요. 스위치로 켜고 끕니다. 위젯은 옵션에서 너비를 고를 수 있어요.' : '스위치로 켜고 끕니다.'),
        h(D.Button, { size: 'sm', variant: 'ghost', onClick: function () {
          ctx.setSettings(function (s) {
            var all = Object.assign({}, s.parts);
            list.forEach(function (x) { delete all[x.id]; });
            return { parts: all };
          });
          ctx.toast(K.SLOTS[slot] + ' 순서·옵션·켜기를 기본값으로 되돌렸어요');
        } }, '기본값으로')),
      orderable
        ? h(ctx.ui.SortList, { items: list.map(function (part) { return { key: part.id, content: h(PartRow, { ctx: ctx, part: part }) }; }),
            onOrder: function (keys) { keys.forEach(function (id, i) { ctx.setPart(id, { order: (i + 1) * 10 }); }); } })
        : h('div', { className: 'sort-list' }, list.map(function (part) { return h('div', { key: part.id, className: 'sort-row' }, h(PartRow, { ctx: ctx, part: part })); })),
      mods.length > 0 && h('div', { className: 'ws-mods' },
        h('div', { className: 'side-label' }, '설치한 부품 파일'),
        mods.map(function (m) {
          return h('div', { key: m.id, className: 'ws-mod' },
            h('div', null, h('b', null, m.name), ' ', h('span', { className: 'hint' }, 'v' + m.version + ' · ' + (m.author || '?') + ' · 부품 ' + m.parts.length + '개 · ' + ({ catalog: '창작마당', url: '주소', file: '파일', paste: '붙여 넣기' }[m.source] || m.source))),
            h(D.Button, { size: 'sm', variant: 'danger', onClick: function () {
              if (!confirm(m.name + ' 부품을 지울까요? 이 부품이 따로 저장한 내용도 지워져요.')) return;
              K.mods.remove(m.id); ctx.toast(m.name + ' 부품을 지웠어요');
            } }, '지우기'));
        })));
  }

  /* 둘러보기: 공개 부품 목록(workshop/catalog.json) */
  function Browse(p) {
    var ctx = p.ctx, st = R.useState(null), busy = R.useState(null);
    R.useEffect(function () {
      if (!K.fetch) { st[1]({ error: '미리보기에서는 둘러보기를 쓸 수 없어요' }); return; }
      K.fetch(CATALOG, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) { st[1]({ items: d }); }).catch(function () { st[1]({ error: '목록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.' }); });
    }, []);
    if (!st[0]) return h('div', { className: 'hint' }, '불러오는 중…');
    if (st[0].error) return h('div', { className: 'hint' }, st[0].error);
    var mods = K.mods.list();
    function install(it) {
      busy[1](it.id);
      K.fetch(it.file, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('파일을 받지 못했어요'); return r.text(); })
        .then(function (code) { var rec = K.mods.install(code, { id: it.id, name: it.name, source: 'catalog', url: it.file }); ctx.toast(rec.name + ' 부품을 설치했어요'); })
        .catch(function (e) { ctx.toast('설치하지 못했어요: ' + e.message); })
        .then(function () { busy[1](null); });
    }
    return h('div', { className: 'ws-sec' },
      h('div', { className: 'hint' }, '누구나 만든 부품을 저장소의 workshop/ 폴더에 올려 공유할 수 있어요. 설치하면 바로 켜지고, 켜고 끄기에서 끌 수 있어요.'),
      h('div', { className: 'ws-cards' }, st[0].items.map(function (it) {
        var have = mods.filter(function (m) { return m.id === it.id; })[0];
        return h('div', { key: it.id, className: 'ws-card' },
          h('div', { className: 'ws-part-name' }, it.name, h(D.Badge, { tone: 'neutral' }, K.SLOTS[it.slot] || it.slot)),
          h('div', { className: 'hint' }, 'v' + it.version + ' · ' + it.author),
          h('p', null, it.description),
          h('div', { className: 'db-row', style: { padding: 0 } },
            have && have.version === it.version ? h('span', { className: 'hint' }, '설치됨')
              : h(D.Button, { size: 'sm', variant: 'primary', disabled: busy[0] === it.id, onClick: function () { install(it); } }, busy[0] === it.id ? '설치 중…' : have ? '업데이트 (v' + have.version + ' → v' + it.version + ')' : '설치')));
      })));
  }

  /* 설치·만들기: 파일, 주소, 코드 붙여 넣기, 템플릿 */
  function Make(p) {
    var ctx = p.ctx, fileRef = R.useRef(null), url = R.useState(''), code = R.useState(''), err = R.useState(null);
    function doInstall(text, meta) {
      err[1](null);
      try { var rec = K.mods.install(text, meta); ctx.toast(rec.name + ' 부품을 설치했어요 (' + rec.parts.length + '개)'); return true; }
      catch (e) { err[1](e.message); return false; }
    }
    if (!K.mods) return h('div', { className: 'hint' }, '미리보기에서는 부품을 설치할 수 없어요. 앱에서 창작마당을 여세요.');
    return h('div', { className: 'ws-sec' },
      h('div', { className: 'ws-warn' }, h('b', null, '설치 전에 '), '사용자 부품은 일정·할 일·메모를 읽고 바꿀 수 있어요. 믿을 수 있는 사람이 만든 부품만 설치하세요. ',
        '앱이 열리지 않으면 주소 끝에 ', h('code', null, '?safe'), '를 붙여 열면 사용자 부품 없이 열리고, 여기서 지울 수 있어요.'),
      h('div', { className: 'ws-grid' },
        h('div', { className: 'ws-box' },
          h('div', { className: 'side-label' }, '파일로 설치 (.js)'),
          h(D.Button, { onClick: function () { fileRef.current.click(); } }, '부품 파일 고르기'),
          h('input', { ref: fileRef, type: 'file', accept: '.js,text/javascript', hidden: true, onChange: function (e) {
            var f = e.target.files[0]; e.target.value = ''; if (!f) return;
            f.text().then(function (t) { doInstall(t, { source: 'file' }); });
          } })),
        h('div', { className: 'ws-box' },
          h('div', { className: 'side-label' }, '주소로 설치'),
          h('form', { className: 'db-row', style: { padding: 0 }, onSubmit: function (e) {
              e.preventDefault(); var u = url[0].trim(); if (!u) return; err[1](null);
              K.fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('받지 못했어요 (' + r.status + ')'); return r.text(); })
                .then(function (t) { if (doInstall(t, { source: 'url', url: u })) url[1](''); })
                .catch(function (x) { err[1](x.message + ' — raw 파일 주소(https://raw.githubusercontent.com/…)인지 확인하세요'); });
            } },
            h('input', { className: 'input', value: url[0], placeholder: 'https://…/my-part.js', 'aria-label': '부품 파일 주소', onChange: function (e) { url[1](e.target.value); } }),
            h(D.Button, { type: 'submit' }, '설치')))),
      h('div', { className: 'ws-box' },
        h('div', { className: 'side-label' }, '코드 붙여 넣어 설치 (아티팩트에서 고친 부품 등)'),
        h('textarea', { className: 'textarea', rows: 5, value: code[0], placeholder: 'DaybookKit.register({ id: \'my.widget\', slot: \'widget\', name: \'…\', component: … })', onChange: function (e) { code[1](e.target.value); } }),
        h('div', { className: 'db-row', style: { padding: 0 } }, h(D.Button, { disabled: !code[0].trim(), onClick: function () { if (doInstall(code[0], { source: 'paste' })) code[1](''); } }, '설치'))),
      err[0] && h('div', { className: 'ws-err', role: 'alert' }, '설치하지 못했어요: ', err[0]),
      h('div', { className: 'ws-box' },
        h('div', { className: 'side-label' }, '직접 만들기'),
        h('p', { className: 'hint', style: { margin: 0 } }, '템플릿을 받아 이름과 그리는 함수만 바꾸면 돼요. 쓸 수 있는 자리·ctx·규칙은 만드는 법 문서에 있어요.'),
        h('div', { className: 'db-row', style: { padding: 0 } },
          h('a', { className: 'db-btn db-btn-secondary', href: 'workshop/template.js', download: 'my-part.js' }, '템플릿 받기'),
          h('a', { className: 'db-btn db-btn-ghost', href: GUIDE, target: '_blank', rel: 'noopener' }, '만드는 법 ↗'))),
      K.errors.length > 0 && h('details', { className: 'ws-box' },
        h('summary', null, '최근 부품 오류 ' + K.errors.length + '건'),
        h('ul', { className: 'hint' }, K.errors.slice(-8).reverse().map(function (e, i) { return h('li', { key: i }, (e.id || e.mod || '?') + ': ' + e.msg); }))));
  }

  K.register({
    id: 'dialog.workshop', slot: 'dialog', name: '창작마당', order: 50, required: true,
    description: '부품을 켜고 끄고, 순서·옵션을 바꾸고, 새 부품을 설치하거나 만든다.',
    commands: [{ key: 'w', label: '창작마당', run: function (ctx) { ctx.open('dialog.workshop'); } }],
    component: function Workshop(p) {
      var ctx = p.ctx, tab = R.useState(p.tab === 'browse' || p.tab === 'make' ? p.tab : 'installed');
      return h(ctx.ui.Sheet, { title: '🧩 창작마당 · 부품', wide: true, onClose: p.onClose, footer: h('div', { className: 'right' }, h(D.Button, { variant: 'primary', onClick: p.onClose }, '닫기')) },
        h(D.ViewSwitch, { label: '창작마당', value: tab[0], onChange: tab[1], options: [{ value: 'installed', label: '켜고 끄기' }, { value: 'browse', label: '둘러보기' }, { value: 'make', label: '설치 · 만들기' }] }),
        tab[0] === 'installed' && h(Installed, { ctx: ctx, slot: p.tab }),
        tab[0] === 'browse' && h(Browse, { ctx: ctx }),
        tab[0] === 'make' && h(Make, { ctx: ctx }));
    }
  });
})(DaybookKit);
