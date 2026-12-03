/* Daybook 부트 — 이 기기 저장소 연결, 기본 부품(parts/index.json) 불러오기, 사용자 부품(창작마당) 실행, 앱 그리기.
 * 주소 끝에 ?safe 를 붙이면 사용자 부품 없이 기본 부품만으로 연다(고장 난 부품을 지울 때).
 */
(function (K) {
  'use strict';
  K.storage = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn('저장 실패', e); } }
  };
  K.fetch = function (url, opt) { return window.fetch(url, opt); };
  K.safeMode = /[?&]safe\b/.test(location.search);

  /* ---------- 사용자 부품(창작마당) ----------
   * 저장: daybook:mods = [{ id, name, version, author, description, source, url, code, at, parts: [...] }]
   * 부품 파일은 DaybookKit.register({...})를 한 번 이상 부르는 자바스크립트다.
   */
  function run(rec) {
    K._mod = { id: rec.id, parts: [] };
    try { new Function('DaybookKit', 'React', 'Daybook', '"use strict";\n' + rec.code)(K, K.R, K.D); return K._mod.parts; }
    finally { K._mod = null; }
  }
  K.mods = {
    list: function () { return K.storage.get(K.KEYS.mods) || []; },
    save: function (list) { K.storage.set(K.KEYS.mods, list); },
    // 코드 실행 → 등록된 부품으로 기록을 만든다. 실패하면 아무것도 남기지 않는다.
    install: function (code, meta) {
      meta = meta || {};
      var tmp = 'mod-' + Date.now().toString(36);
      var ids;
      try { ids = run({ id: tmp, code: code }); }
      catch (e) { K.unregisterMod(tmp); throw e; }
      if (!ids.length) { throw new Error('DaybookKit.register()로 등록한 부품이 없어요'); }
      var first = K.get(ids[0]);
      var id = meta.id || first.id;
      // 같은 파일을 다시 설치하면(업데이트) 이전 것을 바꾼다
      var list = K.mods.list().filter(function (m) { return m.id !== id; });
      K.all().forEach(function (p) { if (p.mod === id && ids.indexOf(p.id) < 0) K.unregister(p.id); });
      K.all().forEach(function (p) { if (p.mod === tmp) p.mod = id; });
      var rec = { id: id, name: meta.name || first.name, version: first.version, author: first.author, description: first.description,
        source: meta.source || 'file', url: meta.url || null, code: code, at: new Date().toISOString(), parts: ids };
      list.push(rec); K.mods.save(list);
      return rec;
    },
    remove: function (id) {
      var rec = K.mods.list().filter(function (m) { return m.id === id; })[0];
      K.unregisterMod(id);
      if (rec) rec.parts.forEach(function (pid) { K.storage.set('daybook:part:' + pid, null); });
      K.mods.save(K.mods.list().filter(function (m) { return m.id !== id; }));
    }
  };

  function loadScript(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { fail(new Error(src + ' 를 불러오지 못했어요')); };
      document.head.appendChild(s);
    });
  }

  K.fetch('parts/index.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (files) {
    return files.reduce(function (p, f) { return p.then(function () { return loadScript('parts/' + f).catch(function (e) { K.errors.push({ id: f, msg: e.message, at: Date.now() }); }); }); }, Promise.resolve());
  }).then(function () {
    if (K.safeMode) return;
    K.mods.list().forEach(function (rec) {
      try { run(rec); } catch (e) { K.unregisterMod(rec.id); K.errors.push({ mod: rec.id, id: rec.id, msg: e.message, at: Date.now() }); console.warn('[Daybook 부품] 실행 실패:', rec.id, e); }
    });
  }).then(function () {
    ReactDOM.createRoot(document.getElementById('app')).render(K.h(K.Shell));
  }).catch(function (e) {
    document.getElementById('app').innerHTML = '<p class="boot">앱을 불러오지 못했어요: ' + String(e.message).replace(/</g, '&lt;') + '</p>';
  });
})(window.DaybookKit);
