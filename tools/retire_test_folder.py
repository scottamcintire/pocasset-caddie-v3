#!/usr/bin/env python3
"""Replace a superseded gh-pages test folder with a 'retired' page (owner approval 12 Dec 2026).
Usage: retire_test_folder.py <folder> <name> <target-rel-url> <target-name> [cache-prefix] [--welcome]
Writes <folder>/index.html (notice + link/redirect to the target; nothing stored on the device is deleted) and, when the old
folder had an offline worker, <folder>/sw.js: a retirement worker that deletes ONLY caches starting with <cache-prefix>
(that folder's own offline copy), then unregisters itself. It never touches localStorage, other folders' caches or workers.
--welcome also writes welcome.html pointing to the target's welcome.html. The caller removes every other file first."""
import sys, os
a = [x for x in sys.argv[1:] if x != '--welcome']; d, name, tgt, tname = a[:4]; prefix = a[4] if len(a) > 4 else ''
PAGE = '''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Retired test version</title><meta http-equiv="refresh" content="4;url={t}">
<style>body{{font:17px -apple-system,system-ui,sans-serif;margin:2em;line-height:1.45;color:#123}}a{{color:#0a5}}</style></head>
<body><h1>This test version is retired</h1><p>{n} has been replaced by {tn}. Nothing stored on this device is deleted.</p>
<p><a href="{t}">Open {tn} &rsaquo;</a></p>{s}</body></html>
'''
REG = "<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){});</script>"
SW = '''/* Retired test folder (12 Dec 2026): removes only this folder's offline copy (caches whose name starts with PREFIX),
   then unregisters itself. Never touches localStorage, other folders' caches or other workers. tools/retire_test_folder.py */
'use strict';
var PREFIX = "%s";
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf(PREFIX) === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.registration.unregister(); })
    .then(function () { return self.clients.matchAll({ type: 'window' }); })
    .then(function (cs) { cs.forEach(function (c) { c.navigate(c.url); }); }));
});
'''
os.makedirs(d, exist_ok=True)
open(os.path.join(d, 'index.html'), 'w').write(PAGE.format(t=tgt, n=name, tn=tname, s=REG if prefix else ''))
if '--welcome' in sys.argv:
    open(os.path.join(d, 'welcome.html'), 'w').write(PAGE.format(t=tgt + 'welcome.html', n=name, tn=tname, s=REG if prefix else ''))
if prefix:
    assert prefix.endswith('-') and prefix not in ('pcv3-', 'pcv6-') and not 'pcv3-prod-'.startswith(prefix), prefix
    open(os.path.join(d, 'sw.js'), 'w').write(SW % prefix)
print('retired', d, prefix or '(no worker)')
