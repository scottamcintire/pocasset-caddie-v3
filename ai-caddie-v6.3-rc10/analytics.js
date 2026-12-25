/* AI Caddie visitor analytics (GoatCounter), reusable by every course app.
   Canonical copy: ai-caddie-platform engine/modules/analytics/analytics.js (course apps carry a byte-identical copy).
   Configure in the page BEFORE this script:
     window.AICADDIE_ANALYTICS={account:'<goatcounter code>',course:'pocasset',label:'Pocasset',hosts:['scottamcintire.github.io']};
   Counts one page view per app open and one custom event per manual hole change (event name '<course>-hole-NN').
   Sends nothing else: no GPS, scores, profiles, names, emails or identifiers (GoatCounter adds screen width,
   referrer and the page path/title; it stores no IP or cookie).
   Never counts: no account set, a host not listed (localhost, file:, previews, development), automated browsers
   (navigator.webdriver), offline, or a device excluded with GoatCounter's own flag localStorage skipgc='t'.
   Owner exclusion: open the app once with #toggle-goatcounter (GoatCounter's standard), #gc-exclude / #gc-include,
   or use the "Don't count visits from this device" switch (needed for the iPhone Home Screen app, whose
   storage is separate from Safari's).
   Fail-safe: the script loads only after the page has loaded, asynchronously, with subresource integrity; any
   failure (blocked, offline, error) leaves analytics off and the app untouched. Every entry point catches errors. */
(function () {
  'use strict';
  var C = window.AICADDIE_ANALYTICS || {}, KEY = 'skipgc';
  var SRC = 'https://gc.zgo.at/count.v5.js',
      SRI = 'sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';
  var A = { state: 'idle', reason: '', notice: '' }, loaded = false, queue = [];   // queue: events from before GoatCounter's script has loaded (setup started, exploring started); sent once it is on, dropped if it is off
  function ls() { try { return window.localStorage } catch (e) { return null } }
  function excluded() { try { var s = ls(); return !!s && s.getItem(KEY) === 't' } catch (e) { return false } }
  function setExcluded(on) {
    try { var s = ls(); if (!s) return false; if (on) s.setItem(KEY, 't'); else s.removeItem(KEY) } catch (e) { return false }
    if (on) { A.state = 'off'; A.reason = 'owner excluded' } else if (A.state === 'off' && A.reason === 'owner excluded') { A.reason = ''; start() }
    return true;
  }
  function blockReason() {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(C.account || '')) return 'no account configured';
    if (location.protocol !== 'https:') return 'not https';
    if ((C.hosts || []).indexOf(location.hostname) < 0) return 'host not listed';
    if (navigator.webdriver) return 'automated browser';
    if (excluded()) return 'owner excluded';
    if (navigator.onLine === false) return 'offline';
    return '';
  }
  // One-time owner switch by URL hash. The hash is removed so GoatCounter's script does not toggle it back.
  function readHash() {
    var h = location.hash, on = null;
    if (h === '#toggle-goatcounter') on = !excluded();
    else if (h === '#gc-exclude') on = true;
    else if (h === '#gc-include') on = false;
    if (on === null) return;
    if (setExcluded(on)) A.notice = on ? 'Analytics: visits from this device are no longer counted.' : 'Analytics: visits from this device are counted again.';
    try { history.replaceState(null, '', location.pathname + location.search) } catch (e) {}
    try { if (typeof A.onnotice === 'function') A.onnotice(A.notice) } catch (e) {}
  }
  function start() {
    if (A.state === 'loading' || A.state === 'on') return;
    var r = blockReason(); if (r) { A.state = 'off'; A.reason = r; return }
    if (loaded) { A.state = 'on'; A.reason = ''; return }   // script already loaded in this page: resume counting
    A.state = 'loading';
    window.goatcounter = { no_onload: true, no_events: true };
    var s = document.createElement('script');
    s.async = true; s.src = SRC; s.integrity = SRI; s.crossOrigin = 'anonymous';
    s.setAttribute('data-goatcounter', 'https://' + C.account + '.goatcounter.com/count');
    s.onload = function () {
      try {
        if (!window.goatcounter || typeof window.goatcounter.count !== 'function') throw new Error('count missing');
        A.state = 'on'; loaded = true;
        if (!excluded()) window.goatcounter.count({ title: (C.label || C.course || '') + ' AI Caddie' });
        visits();
        queue.splice(0).forEach(function (n) { A.event(n) });
      } catch (e) { A.state = 'off'; A.reason = 'script error' }
    };
    s.onerror = function () { A.state = 'off'; A.reason = 'blocked or offline' };
    try { (document.head || document.body).appendChild(s) } catch (e) { A.state = 'off'; A.reason = 'script error' }
  }
  A.excluded = excluded;
  A.setExcluded = setExcluded;
  // Call only for a manual change to a different hole (Prev, Next, hole selector); never for GPS, zoom or redraws.
  A.hole = function (n) {
    try {
      n = +n; if (!(n >= 1 && n <= 99)) return;
      if (A.state !== 'on' || excluded() || !window.goatcounter) return;
      window.goatcounter.count({ path: (C.course || 'course') + '-hole-' + (n < 10 ? '0' : '') + n, title: (C.label || C.course || '') + ' hole ' + n, event: true });
    } catch (e) {}
  };
  /* v6 (11-12 Dec 2026, owner): feature-use events. Only names from this fixed catalogue (plus explore-hole-NN and
     error-<code> from a fixed code list) are sent, as '<course>-<name>'; nothing else can be passed in, so no personal
     data, yardage, score, club distance or position can reach GoatCounter. Same exclusions as page views. */
  var EVENTS = ['onboard-start', 'onboard-guest', 'onboard-bag', 'onboard-dist', 'onboard-style', 'onboard-done',
    'onboard-skip-bag', 'onboard-skip-dist', 'onboard-skip-style', 'auth-email-sent', 'auth-code', 'auth-google', 'auth-done',
    'preview-open', 'view-tee', 'view-fairway', 'view-approach', 'view-green', 'adv-open', 'adv-on', 'adv-off', 'adv-setup',
    'green-slope', 'green-elevation', 'pinsheet-upload', 'pin-manual', 'sim-on', 'sim-move', 'gps-on',
    'round-start', 'round-finish', 'round-abandon', 'score-open', 'profile-edit', 'feedback-sent',
    /* pilot (13 Dec): onboarding name step, golfer profiles on a shared phone, profile copy, return visits (one per day) */
    'onboard-me', 'golfer-switch', 'golfer-add', 'golfer-signout', 'golfer-delete', 'profile-copy', 'profile-import',
    'visit-first', 'visit-return', 'visit-profile',
    /* pilot.2 (13 Dec): a profile that could not be saved (storage blocked/private), advanced preferences saved */
    'onboard-save-fail', 'profile-advanced',
    /* multi-course pilot (13 Dec): home screen, course choice (pick-start-<id> / pick-explore-<id>, ids from courses.js),
       resume, exploration, history, statistics, offline preparation, linking older rounds, ending a round from home */
    'round-resume', 'explore-start', 'history-open', 'stats-open', 'offline-prepare', 'offline-ready', 'rounds-claim', 'home-round-end',
    /* v6.3 sprint (20 Dec): round history management and golfer-named clubs (names only; no club name or score is sent) */
    'round-edit', 'round-delete', 'round-restore', 'club-custom-add', 'club-rename'],
    ERRORS = ['load-fail', 'gps-denied', 'gps-timeout', 'hole-retry', 'storage-full', 'script'];
  /* Return visits without cookies or ids: the device keeps only the date of its last visit ('aic_seen_v1', shared by every
     course app on this origin). First visit, a visit on a later day, and whether a golfer profile is active (no content). */
  function visits() {
    try {
      var d = new Date().toISOString().slice(0, 10), k = 'aic_seen_v1', v = localStorage.getItem(k); if (v === d) return;
      localStorage.setItem(k, d); A.event(v ? 'visit-return' : 'visit-first');
      var g = JSON.parse(localStorage.getItem('aic_golfers_v1') || 'null'); if (g && g.active) A.event('visit-profile');
    } catch (e) {}
  }
  A.EVENTS = EVENTS; A.ERRORS = ERRORS; A.sent = [];
  A.event = function (name) {
    try {
      var m = /^explore-hole-(\d\d)$/.exec(name), e = /^error-([a-z-]+)$/.exec(name), pk = /^pick-(start|explore)-([a-z0-9-]+)$/.exec(name);
      var ids = (window.AIC_COURSES || []).map(function (c) { return c.id; });
      if (!(EVENTS.indexOf(name) >= 0 || (m && +m[1] >= 1 && +m[1] <= 18) || (e && ERRORS.indexOf(e[1]) >= 0) || (pk && ids.indexOf(pk[2]) >= 0))) return false;
      if ((A.state === 'idle' || A.state === 'loading') && queue.length < 20) { queue.push(name); return false; }
      if (A.state !== 'on' || excluded() || !window.goatcounter) return false;
      window.goatcounter.count({ path: (C.course || 'course') + '-' + name, title: (C.label || C.course || '') + ' ' + name, event: true });
      A.sent.push(name); return true;
    } catch (x) { return false }
  };
  window.AICaddieAnalytics = A;
  try { readHash() } catch (e) {}
  try { window.addEventListener('hashchange', function () { try { readHash() } catch (e) {} }) } catch (e) {}   // hash typed into an already open page
  try {
    if (document.readyState === 'complete') setTimeout(start, 0);
    else window.addEventListener('load', function () { setTimeout(start, 0) });
  } catch (e) {}
})();
