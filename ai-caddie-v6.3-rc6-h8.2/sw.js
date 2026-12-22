/* AI Caddie multi-course pilot service worker (6.3.0-rc.6-h8.2). Scope: this folder only (the AI Caddie app); it cannot see
   Pocasset production or any other folder. Caches it owns all start with 'aic-mc-'; it never opens, changes or deletes
   any other cache (Pocasset production uses pcv3-*, the Pocasset pilot pcv6-*).
   - Shell (home, onboarding, shared scripts) is cached at install.
   - Courses are cached on request from the home screen (Menu › Prepare for offline), one cache per course whose name
     changes only when that course's files change.
   - Pages and scripts: network first (3 s), then the cached copy. Pictures and versioned files: cached copy first.
   Files are matched without their ?v= query. Out-of-date shell caches are removed; a course's older offline copy is kept
   (still usable offline) until the golfer downloads the update, then the home screen removes it. */
importScripts('offline.js?v=6.3.0-rc.6-h8.2');
var OFF = self.AIC_OFFLINE, SHELL = 'aic-mcr6h82-shell-503ff24a7c1d';
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SHELL).then(function (c) { return c.addAll(OFF.shell.files.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('aic-mcr6h82-shell-') === 0 && k !== SHELL; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function fromCache(req) {
  var u = new URL(req.url); u.search = ''; u.hash = '';
  var key = u.href, opts = { ignoreSearch: true };
  return caches.match(key, opts).then(function (r) { return r || (/\/$/.test(u.pathname) ? caches.match(key + 'index.html', opts) : undefined); });
}
function fresh(req, ms) {
  return new Promise(function (res, rej) {
    var t = setTimeout(function () { rej(new Error('timeout')); }, ms);
    fetch(req).then(function (r) { clearTimeout(t); res(r); }, function (er) { clearTimeout(t); rej(er); });
  });
}
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var u = new URL(req.url); if (u.origin !== location.origin || u.pathname.indexOf(new URL(self.registration.scope).pathname) !== 0) return;
  var asset = /\.(png|jpe?g|webp|gif|svg)$/i.test(u.pathname) || /[?&]v=/.test(u.search);
  if (asset) {
    e.respondWith(fromCache(req).then(function (r) { return r || fetch(req); }));
  } else {
    e.respondWith(fresh(req, 3000).then(function (r) { return r; }, function () { return fromCache(req).then(function (r) { return r || fetch(req); }); }));
  }
});
