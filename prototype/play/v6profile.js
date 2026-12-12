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
    s.golfers[p.id] = p; if (!opts || opts.activate !== false) s.active = p.id; write(s); return { status: status, id: p.id };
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
  function rulesFor(p) {
    var r = {}, b = (base && base.rules) || {}, t = p.tendencies || {}, k;
    for (k in b) r[k] = b[k];
    if (t.direction && t.direction !== 'straight') { r.side_tolerance_pct = Math.max(r.side_tolerance_pct || 7, 10); r.side_tolerance_min_yd = Math.max(r.side_tolerance_min_yd || 8, 12); }
    if (t.distance === 'short') { r.water_short_margin_yd = Math.max(r.water_short_margin_yd || 10, 15); r.water_carry_margin_yd = Math.max(r.water_carry_margin_yd || 15, 25); }
    if (t.distance === 'long' || p.strategy === 'safe') r.layup_buffer_yd = Math.max(r.layup_buffer_yd || 10, 15);
    if (p.strategy === 'safe') r.alt_max_shorter_yd = Math.max(r.alt_max_shorter_yd || 25, 35);
    if (p.strategy === 'aggressive') r.alt_max_shorter_yd = Math.min(r.alt_max_shorter_yd || 25, 15);
    return r;
  }
  function toConfig(p) {
    var pr = p.preferences || {}, sg = pr.short_game || null, al = pr.approach_layup, cs = ((p.course_strategy || {})[COURSE]) || {}, ex = strList(cs.exclude_clubs);
    return {
      version: 1, holes: base ? base.holes : [], distances_confirmed_as: p.distances_are || 'typical playing yards',
      clubs: p.clubs.filter(function (c) { return ex.indexOf(cn(c.name)) < 0; }).map(function (c) { return { name: cn(c.name), quarter: c.quarter, half: c.half, three_quarter: c.three_quarter, controlled: c.controlled, full: c.full, tee_only: !!c.tee_only }; }),
      preferences: {
        more_reliable: (pr.reliable_swaps || []).map(function (x) { return { instead_of: cn(x.instead_of), use: cn(x.use), swing: 'full', off_tee_favoured: /tee/i.test(x.when || ''), note: x.note || ('Your preference: ' + cn(x.use) + ' over ' + cn(x.instead_of)) }; }),
        favoured: strList(pr.favoured_clubs), balance: pr.balance || '', auto_driver_on_par4: false, auto_closest_club: false,
        short_game: sg && sg.below_yd ? { below_yd: sg.below_yd, tight_lie_club: cn(sg.tight_lie_club || ''), tight_lie_avoid: strList(sg.tight_lie_avoid), prefer_partial_over_full: !!sg.prefer_partial_over_full, prefer_three_quarter_over_full: !!sg.prefer_partial_over_full } : null,
        approach_layup: al && al.enabled !== false && typeof al.min_distance_yd === 'number' && al.min_distance_yd > 0 ?
          { enabled: true, min_distance_yd: al.min_distance_yd, highly_preferred: strList(al.highly_preferred), preferred: strList(al.preferred), avoid_unless_necessary: strList(al.avoid_unless_necessary) } : { enabled: false }
      },
      hole_strategy: (cs.holes && typeof cs.holes === 'object') ? cs.holes : {}, rules: rulesFor(p)
    };
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }   // ask the browser to keep this data
  var prof = active();
  var hasBuiltIn = !!(base && Array.isArray(base.clubs) && base.clubs.length);   // test copies only (public files carry no clubs)
  if (prof) { try { window.ADVISOR_CONFIG = toConfig(prof); } catch (e) { window.ADVISOR_CONFIG = hasBuiltIn ? base : null; } }
  else if (!hasBuiltIn) window.ADVISOR_CONFIG = null;
  var API = {
    key: STORE, schema: SCHEMA, course: COURSE, message: msg, valid: valid, toConfig: toConfig, rulesFor: rulesFor,
    get: active, active: !!prof, list: list, upsert: upsert, parseCode: parseCode,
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
