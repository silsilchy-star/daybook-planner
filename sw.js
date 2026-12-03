// Daybook 플래너 서비스 워커 — 앱 셸은 미리 캐시, CDN(React·글꼴)은 처음 받을 때 캐시.
importScripts('version.js');
var VERSION = 'daybook-' + self.DAYBOOK_VERSION;
var SHELL = [
  './', './index.html', './app.css',
  './core/kit.js', './core/ui.js', './core/host.js', './core/shell.js', './core/boot.js', './parts/index.json',
  './workshop/catalog.json', './workshop/template.js', './manifest.webmanifest', './version.js', './changelog.json',
  './daybook/tokens.css', './daybook/daybook.css', './daybook/daybook.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  // 기본 부품 목록(parts/index.json)을 읽어 부품 파일까지 미리 캐시한다
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(SHELL).then(function () { return fetch('./parts/index.json', { cache: 'no-cache' }); })
      .then(function (r) { return r.json(); })
      .then(function (files) { return c.addAll(files.map(function (f) { return './parts/' + f; })); });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin === location.origin) {
    // 앱 파일: 네트워크 우선(업데이트 반영), 실패하면 캐시
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('./index.html'); });
    }));
  } else if (url.hostname === 'cdn.jsdelivr.net') {
    // 버전 고정된 CDN 파일: 캐시 우선
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
        return res;
      });
    }));
  }
});
