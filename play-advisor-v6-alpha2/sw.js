/* Retired test folder (12 Dec 2026): removes only this folder's offline copy (caches whose name starts with PREFIX),
   then unregisters itself. Never touches localStorage, other folders' caches or other workers. tools/retire_test_folder.py */
'use strict';
var PREFIX = "pcv6-alpha2-";
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf(PREFIX) === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.registration.unregister(); })
    .then(function () { return self.clients.matchAll({ type: 'window' }); })
    .then(function (cs) { cs.forEach(function (c) { c.navigate(c.url); }); }));
});
