/* =========================================================
   歴史クイズ1000 ―― オフラインで使うためのサービスワーカー

   キャッシュ名の数字は build.sh が作り直すたびに
   新しい数字に置きかわります。数字が変わると古い保存分は
   すべて捨てられるので、問題を追加したときに
   「古い問題のままになる」ことがありません。
   ========================================================= */
var BUILD = '20260826084408';
var CACHE = 'rekishi1000-' + BUILD;
var FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE) return caches.delete(k);   // 古い版は捨てる
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;

  var url = new URL(e.request.url);
  var isPage = e.request.mode === 'navigate' ||
               url.pathname.endsWith('/') ||
               url.pathname.endsWith('index.html');

  if (isPage) {
    // アプリ本体は「まず新しいものを取りに行き、だめならキャッシュ」。
    // 電波があるときは最新の問題に、ないときは保存した分で動きます。
    e.respondWith(
      fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      }).catch(function () {
        return caches.match(e.request).then(function (hit) {
          return hit || caches.match('./index.html');
        });
      })
    );
    return;
  }

  // それ以外（アイコンなど）は「まずキャッシュ」。
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      if (hit) return hit;
      return fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});
