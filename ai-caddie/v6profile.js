/* AI Caddie platform: golfer profiles on this device -> Shot Advisor settings (any course).
   Canonical copy: ai-caddie-platform engine/modules/profile/profile.js (byte-identical). Course-agnostic: the course id comes
   from window.AICADDIE_COURSE (default 'pocasset'); per-course overrides live in the golfer's own profile
   (course_strategy.<course> = { exclude_clubs: [...], holes: { "2": { go_for_green_within_yd, note } } }).
   Storage (pilot, 13 Dec 2026): one store per device/app, localStorage 'aic_golfers_v1' =
     { schema:'ai-caddie-platform/golfer-store@1', active:<id|null>, golfers:{ <id>: golfer-profile@1 + id, golfer (name),
       ability, handicap, tendencies {direction, distance}, strategy } }.
   Every course app on scottamcintire.github.io reads the same store, so a golfer onboards once (per browser or Home Screen app).
   Several golfers can share one phone; each has an id, and imports never overwrite a different golfer.
   Migration (read-only): alpha.3 'aic_profile_v6a' is copied in once; Falmouth 'aic_profile_v1' is offered, never written.
   Move to another phone / the Home Screen app: exportLink() -> '#aicp=<base64url JSON>' (the Falmouth link format), or paste
   the code in welcome.html. No profile = no club advice (window.ADVISOR_CONFIG = null); public files carry rules only.
   Load AFTER advisor_config.js and BEFORE advisor.js / the page script. */
(function () {
  'use strict';
  var COURSE = window.AICADDIE_COURSE || 'pocasset', STORE = 'aic_golfers_v1', STORE_SCHEMA = 'ai-caddie-platform/golfer-store@1',
    SCHEMA = 'ai-caddie-platform/golfer-profile@1', OLD_V6 = 'aic_profile_v6a', FALMOUTH = 'aic_profile_v1', base = window.ADVISOR_CONFIG, msg = '';
  function valid(p) { return !!p && p.schema === SCHEMA && Array.isArray(p.clubs) && p.clubs.length > 0 && p.clubs.every(function (c) { return c && typeof c.name === 'string'; }); }
  function rd(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function newId() { var a = new Uint8Array(5); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (v, i) { a[i] = Math.random() * 256; }); return 'g_' + Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function load() { var s = rd(STORE); return s && s.schema === STORE_SCHEMA && s.golfers && typeof s.golfers === 'object' ? s : null; }
  function write(s) { localStorage.setItem(STORE, JSON.stringify(s)); }
  function store() {
    var s = load();
    if (!s) {   // first run on this device/app: create the store; copy the alpha.3 profile once (the old key is kept)
      s = { schema: STORE_SCHEMA, active: null, golfers: {} };
      var o = rd(OLD_V6);
      if (valid(o)) { o = JSON.parse(JSON.stringify(o)); o.id = o.id || newId(); if (!o.golfer || o.golfer === 'me') o.golfer = 'Me'; s.golfers[o.id] = o; s.active = o.id; }
      try { write(s); } catch (e) { }
    }
    return s;
  }
  function b64uDecode(t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; return decodeURIComponent(escape(atob(t))); }
  function b64uEncode(t) { return btoa(unescape(encodeURIComponent(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  /* add or update one golfer; never replaces a different golfer. Returns {status, id}. */
  function upsert(p, opts) {
    if (!valid(p)) return { status: 'bad' };
    var s = store(); p = JSON.parse(JSON.stringify(p)); p.id = p.id || newId(); p.updated = p.updated || new Date().toISOString();
    var cur = s.golfers[p.id], status = cur ? 'updated' : 'added';
    if (cur && opts && opts.importing && cur.updated && p.updated && cur.updated > p.updated) return { status: 'older', id: p.id };
    s.golfers[p.id] = p; if (!opts || opts.activate !== false) s.active = p.id;
    try { write(s); } catch (e) { return { status: 'failed', id: p.id }; }
    var back = load();   // read back: a save only counts when it can be read again
    if (!back || !back.golfers[p.id] || back.golfers[p.id].updated !== p.updated) return { status: 'failed', id: p.id };
    return { status: status, id: p.id };
  }
  function parseCode(t) {
    t = String(t || '').trim(); var m = /aicp=([A-Za-z0-9_-]+)/.exec(t); var raw = m ? m[1] : (/^[A-Za-z0-9_-]{20,}$/.test(t) ? t : null);
    if (raw) { try { return JSON.parse(b64uDecode(raw)); } catch (e) { return null; } }
    try { return JSON.parse(t); } catch (e) { return null; }
  }
  try {   // profile link: '#aicp=...' (from another phone, the Home Screen app, or the owner's private link)
    var m = /[#&]aicp=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (m) { var r = upsert(parseCode(m[1]) || {}, { importing: true }); msg = r.status === 'bad' ? 'That profile link could not be read.' : r.status === 'older' ? 'This phone already has a newer copy of that profile.' : 'Golfer profile saved on this phone.'; history.replaceState(null, '', location.pathname + location.search); }
  } catch (e) { msg = 'That profile link could not be read.'; }
  function active() { var s = store(); var p = s.active && s.golfers[s.active]; return valid(p) ? p : null; }
  function list() { var s = store(); return Object.keys(s.golfers).map(function (k) { return s.golfers[k]; }).filter(valid); }
  /* Club names: a bare loft ("52°", Falmouth profile style) is shown as "52° Wedge" (Pocasset style); other names unchanged. */
  function cn(n) { return /^\d{2}°$/.test(n) ? n + ' Wedge' : n; }
  function strList(v) { return Array.isArray(v) ? v.filter(function (t) { return typeof t === 'string'; }).map(cn) : []; }
  /* Tendencies and strategy only adjust existing engine margins (no new engine logic): wider side tolerance for a left/right
     miss, more water margin for a short miss, a bigger layup buffer for a long miss or a safe strategy. */
  /* Usual miss (pilot.2): p.tendencies.miss = any of left/right/short/long/inconsistent ('notsure' or empty = none);
     pilot.1 profiles stored {direction, distance}. */
  function misses(p) {
    var t = p.tendencies || {}, m = Array.isArray(t.miss) ? t.miss.slice() : [];
    if (!Array.isArray(t.miss)) { if (t.direction === 'left' || t.direction === 'right') m.push(t.direction); if (t.direction === 'both') m.push('inconsistent'); if (t.distance === 'short' || t.distance === 'long') m.push(t.distance); }
    return m.filter(function (x) { return x !== 'notsure'; });
  }
  function rulesFor(p) {
    var r = {}, b = (base && base.rules) || {}, m = misses(p), has = function (x) { return m.indexOf(x) >= 0; }, inc = has('inconsistent'), k;
    for (k in b) r[k] = b[k];
    if (has('left') || has('right') || inc) { r.side_tolerance_pct = Math.max(r.side_tolerance_pct || 7, inc ? 12 : 10); r.side_tolerance_min_yd = Math.max(r.side_tolerance_min_yd || 8, inc ? 15 : 12); }
    if (has('short') || inc) { r.water_short_margin_yd = Math.max(r.water_short_margin_yd || 10, 15); r.water_carry_margin_yd = Math.max(r.water_carry_margin_yd || 15, 25); }
    if (has('long') || inc || p.strategy === 'safe') r.layup_buffer_yd = Math.max(r.layup_buffer_yd || 10, 15);
    /* strategy: safe = go for a green only when it is inside the club's range (no reach tolerance) and accept longer
       hazard-free alternatives; aggressive = go for greens up to 10 yd past the club's range and offer fewer alternatives */
    if (p.strategy === 'safe') { r.alt_max_shorter_yd = Math.max(r.alt_max_shorter_yd || 25, 35); r.reach_tolerance_yd = 0; }
    if (p.strategy === 'aggressive') { r.alt_max_shorter_yd = Math.min(r.alt_max_shorter_yd || 25, 15); r.reach_tolerance_yd = Math.max(r.reach_tolerance_yd || 5, 10); }
    return r;
  }
  function fullOf(c) { return Array.isArray(c.full) ? c.full[1] : c.full; }
  /* Pilot.2 answers -> the engine's existing preference fields (no new engine logic; no universal yardage):
     - trusted clubs: preferences.favoured (front-hazard lay-ups) and a "more reliable" swap from any club within 10 yd of a
       trusted one; struggle clubs: a swap to the nearest other club within 15 yd (trusted first), and avoided in lay-ups.
     - favourite approach distance (band) or a safe strategy: the approach lay-up rule, applied only beyond the golfer's own
       reach (longest non-tee club), ranking lay-ups that leave a full swing of a club whose distance is in the band.
       An explicit threshold (Advanced: layup_over_yd) replaces the reach. */
  function derived(p, clubs) {
    var tr = strList(p.trusted_clubs), sg = strList(p.struggle_clubs), swaps = [], nonTee = clubs.filter(function (c) { return !c.tee_only && fullOf(c); });
    clubs.forEach(function (c) {
      var f = fullOf(c); if (!f || c.tee_only) return;
      var isS = sg.indexOf(c.name) >= 0, cand;
      if (isS) cand = nonTee.filter(function (o) { return o !== c && sg.indexOf(o.name) < 0 && Math.abs(fullOf(o) - f) <= 25; });
      else if (tr.indexOf(c.name) < 0) cand = nonTee.filter(function (o) { return o !== c && tr.indexOf(o.name) >= 0 && Math.abs(fullOf(o) - f) <= 10; });
      if (!cand || !cand.length) return;
      cand.sort(function (x, y) { return (tr.indexOf(y.name) >= 0) - (tr.indexOf(x.name) >= 0) || (isS ? (fullOf(y) < f) - (fullOf(x) < f) : 0) || Math.abs(fullOf(x) - f) - Math.abs(fullOf(y) - f); });
      var u = cand[0];
      swaps.push({ instead_of: c.name, use: u.name, swing: 'full', off_tee_favoured: false, note: isS ? 'You struggle with ' + c.name + ': ' + u.name + ' instead' : 'You trust your ' + u.name });
    });
    var band = p.approach_band && p.approach_band.lo != null ? p.approach_band : null, over = typeof p.layup_over_yd === 'number' && p.layup_over_yd > 0 ? p.layup_over_yd : null, al = { enabled: false };
    if (band || over || p.strategy === 'safe') {
      var reach = Math.max.apply(null, nonTee.filter(function (c) { return sg.indexOf(c.name) < 0; }).map(fullOf).concat([0]));   // the golfer's own reach, struggle clubs excluded
      var inBand = band ? nonTee.filter(function (c) { var f = fullOf(c); return f >= band.lo && f <= band.hi; }).map(function (c) { return c.name; }) : [];
      if (over || reach) al = { enabled: true, min_distance_yd: over || reach, highly_preferred: inBand, preferred: tr.filter(function (n) { return inBand.indexOf(n) < 0; }), avoid_unless_necessary: sg };
    }
    return { swaps: swaps, favoured: tr, layup: al };
  }
  function toConfig(p) {
    var pr = p.preferences || {}, sg = pr.short_game || null, al = pr.approach_layup, cs = ((p.course_strategy || {})[COURSE]) || {}, ex = strList(cs.exclude_clubs);
    var clubs = p.clubs.filter(function (c) { return ex.indexOf(cn(c.name)) < 0; }).map(function (c) { return { name: cn(c.name), quarter: c.quarter, half: c.half, three_quarter: c.three_quarter, controlled: c.controlled, full: c.full, tee_only: !!c.tee_only }; });
    var own = (pr.reliable_swaps || []).map(function (x) { return { instead_of: cn(x.instead_of), use: cn(x.use), swing: 'full', off_tee_favoured: /tee/i.test(x.when || ''), note: x.note || ('Your preference: ' + cn(x.use) + ' over ' + cn(x.instead_of)) }; });
    var v2 = p.answers === 2 ? derived(p, clubs) : null;   // pilot.2 onboarding answers; older profiles keep their explicit preferences
    if (v2) {
      /* usual distance miss: short = plan each club ~5% shorter, long = ~5% longer (one value, so "leave a full swing"
         still works); inconsistent = the range lo..hi (the engine already checks hazards over a club's whole range) */
      var m = misses(p), inc = m.indexOf('inconsistent') >= 0, sh = !inc && m.indexOf('short') >= 0 && m.indexOf('long') < 0, lg = !inc && m.indexOf('long') >= 0 && m.indexOf('short') < 0;
      if (sh || lg || inc) clubs.forEach(function (c) { if (typeof c.full === 'number') { var w = Math.max(3, Math.round(c.full * 0.05)); c.full = inc ? [c.full - w, c.full + w] : c.full + (sh ? -w : w); } });
      al = v2.layup; own = own.concat(v2.swaps.filter(function (x) { return !own.some(function (o) { return o.instead_of === x.instead_of; }); })); }
    return {
      version: 1, holes: base ? base.holes : [], distances_confirmed_as: p.distances_are || 'typical playing yards',
      clubs: clubs,
      preferences: {
        more_reliable: own,
        favoured: v2 ? v2.favoured : strList(pr.favoured_clubs), balance: pr.balance || '', auto_driver_on_par4: false, auto_closest_club: false,
        short_game: sg && sg.below_yd ? { below_yd: sg.below_yd, tight_lie_club: cn(sg.tight_lie_club || ''), tight_lie_avoid: strList(sg.tight_lie_avoid), prefer_partial_over_full: !!sg.prefer_partial_over_full, prefer_three_quarter_over_full: !!sg.prefer_partial_over_full } : null,
        approach_layup: al && al.enabled !== false && typeof al.min_distance_yd === 'number' && al.min_distance_yd > 0 ?
          { enabled: true, min_distance_yd: al.min_distance_yd, highly_preferred: strList(al.highly_preferred), preferred: strList(al.preferred), avoid_unless_necessary: strList(al.avoid_unless_necessary) } : { enabled: false }
      },
      hole_strategy: (cs.holes && typeof cs.holes === 'object') ? cs.holes : {}, rules: rulesFor(p)
    };
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }   // ask the browser to keep this data
  /* Can this browser save at all? (blocked storage, quota 0). Private Browsing cannot be detected: there the data lasts
     until the tab is closed, and the welcome screen says so. */
  function storageOK() { try { var k = 'aic_probe'; localStorage.setItem(k, '1'); var ok = localStorage.getItem(k) === '1'; localStorage.removeItem(k); return ok; } catch (e) { return false; } }
  function sig() { var p = active(); return p ? p.id + '|' + p.updated : ''; }
  var SIG0 = '';
  /* A page restored from the back/forward cache (Safari keeps it) or left open in another tab still shows the golfer it
     loaded with; when the active golfer or their profile changed meanwhile, reload so advice uses the current profile. */
  try {
    window.addEventListener('pageshow', function (e) { if (e.persisted && sig() !== SIG0 && !window.AIC_NO_PROFILE_RELOAD) location.reload(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && sig() !== SIG0 && !window.AIC_NO_PROFILE_RELOAD) location.reload(); });
  } catch (e) { }
  var prof = active(); SIG0 = sig();
  var hasBuiltIn = !!(base && Array.isArray(base.clubs) && base.clubs.length);   // test copies only (public files carry no clubs)
  if (prof) { try { window.ADVISOR_CONFIG = toConfig(prof); } catch (e) { window.ADVISOR_CONFIG = hasBuiltIn ? base : null; } }
  else if (!hasBuiltIn) window.ADVISOR_CONFIG = null;
  var API = {
    key: STORE, schema: SCHEMA, course: COURSE, message: msg, valid: valid, toConfig: toConfig, rulesFor: rulesFor,
    get: active, active: !!prof, list: list, upsert: upsert, parseCode: parseCode, storageOK: storageOK, misses: misses,
    resync: function () { SIG0 = sig(); },
    activeId: function () { return store().active; },
    setActive: function (id) { var s = store(); if (id && !s.golfers[id]) return false; s.active = id || null; write(s); return true; },
    signOut: function () { var s = store(); s.active = null; write(s); },          // profile stays on this phone; choose it again later
    remove: function (id) { var s = store(); delete s.golfers[id]; if (s.active === id) s.active = null; write(s); },
    save: function (p) { return upsert(p).status !== 'bad'; },
    clear: function () { var s = store(); if (s.active) { delete s.golfers[s.active]; s.active = null; write(s); } },
    exportLink: function (id) { var s = store(), p = s.golfers[id || s.active]; return p ? location.origin + location.pathname.replace(/[^/]*$/, '') + '#aicp=' + b64uEncode(JSON.stringify(p)) : ''; },
    importCode: function (t) { return upsert(parseCode(t) || {}, { importing: true }); },
    falmouthProfile: function () { var p = rd(FALMOUTH); return valid(p) ? p : null; }     // read-only; Falmouth's key is never written
  };
  window.AIC_GOLFERS = API; window.AIC_V6_PROFILE = API;
})();
