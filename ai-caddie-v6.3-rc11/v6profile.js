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
   v6.2 (owner decisions 19 Dec 2026, platform docs/PLAYER_PROFILE_SPEC.md): the golfer's own distances are authoritative and are
   never changed by an answer (no planned-distance shift for a usual miss; tendencies only widen risk margins); ranges and
   partial swings are kept as entered; no substitution is generated from closeness to a trusted club; a profile's explicit
   preferences (approach_layup, favoured_clubs) win over values derived from the onboarding answers. repair() fixes the damage
   the pilot editor did to imported profiles (fill only, backup first, never overwrites a value the golfer changed).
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
    autoRepair(s);
    return s;
  }
  /* ---------- v6.2 repair of profiles damaged by the pilot editor (owner 19 Dec 2026) ----------
     The pilot.2-pilot.4 editor rewrote an imported profile on its first save: club ranges kept only their low end, explicit
     preferences (approach_layup, favoured_clubs) were deleted and "avoid unless necessary" clubs became "struggle" clubs.
     repairInto() only FILLS what is missing or restores a collapsed range (stored value == the reference's low end); any other
     stored value is the golfer's own edit and is kept (reported). The whole store is backed up first (aic_golfers_backups_v1).
     Automatic (once per golfer, flag migrations:'v6.2-repair'): source = the legacy profile still on this device that the
     golfer was imported from (same status text). By link: '#aicp=' with apply_as:'repair' (the golfer's own reference). */
  var SWINGS = ['quarter', 'half', 'three_quarter', 'controlled', 'full'], BACKUPS = 'aic_golfers_backups_v1', MIG = 'v6.2-repair';
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function fmt(v) { return Array.isArray(v) ? v[0] + '–' + v[1] : String(v); }
  function backup(reason) {
    try { var raw = localStorage.getItem(STORE); if (!raw) return; var b = rd(BACKUPS); b = Array.isArray(b) ? b : [];
      b.push({ at: new Date().toISOString(), reason: reason, store: raw }); while (b.length > 5) b.shift(); localStorage.setItem(BACKUPS, JSON.stringify(b)); } catch (e) { }
  }
  function overlap(p, q) { var a = (p.clubs || []).map(function (c) { return cn(c.name); }), b = (q.clubs || []).map(function (c) { return cn(c.name); });
    var n = a.filter(function (x) { return b.indexOf(x) >= 0; }).length; return n / Math.max(1, Math.min(a.length, b.length)); }
  function repairInto(p, ref, authoritative) {
    var q = clone(p), ch = [], kept = [], by = {};
    (q.clubs || []).forEach(function (c) { by[cn(c.name)] = c; });
    (ref.clubs || []).forEach(function (r) {
      var c = by[cn(r.name)]; if (!c) return;
      SWINGS.forEach(function (k) {
        var rv = r[k], cv = c[k]; if (rv == null || same(cv, rv)) return;
        if (cv == null) { c[k] = clone(rv); ch.push(c.name + ' ' + k + ': added ' + fmt(rv)); }
        else if (Array.isArray(rv) && !Array.isArray(cv) && cv === rv[0]) { c[k] = clone(rv); ch.push(c.name + ' ' + k + ': range restored ' + fmt(rv) + ' (was ' + cv + ')'); }
        else kept.push(c.name + ' ' + k + ': kept your ' + fmt(cv) + ' (reference ' + fmt(rv) + ')');
      });
      if (Array.isArray(r.estimated_swings) && !c.estimated_swings) { c.estimated_swings = r.estimated_swings.slice(); ch.push(c.name + ': estimated swings marked (' + r.estimated_swings.join(', ') + ')'); }
      if (authoritative && c.provisional && !r.provisional && same(c.full, r.full)) { delete c.provisional; if (r.note != null) c.note = r.note; else delete c.note; ch.push(c.name + ': no longer provisional'); }
    });
    var rp = ref.preferences || {}, qp = q.preferences = q.preferences || {};
    Object.keys(rp).forEach(function (k) { if (qp[k] == null) { qp[k] = clone(rp[k]); ch.push('preference ' + k + ' restored'); } });
    var av = (((qp.approach_layup || {}).avoid_unless_necessary) || []).map(cn), rs = (ref.struggle_clubs || []).map(cn);
    if (Array.isArray(q.struggle_clubs)) {
      var ks = q.struggle_clubs.filter(function (n) { return !(av.indexOf(cn(n)) >= 0 && rs.indexOf(cn(n)) < 0); });
      if (ks.length !== q.struggle_clubs.length) { ch.push('lower-confidence club(s) ' + q.struggle_clubs.filter(function (n) { return ks.indexOf(n) < 0; }).join(', ') + ': "avoid unless necessary", not "struggle"'); q.struggle_clubs = ks; }
    }
    var rc = ref.course_strategy || {}; q.course_strategy = q.course_strategy || {};
    Object.keys(rc).forEach(function (k) {
      var cur = q.course_strategy[k];
      if (!cur) { q.course_strategy[k] = clone(rc[k]); ch.push(k + ' course strategy restored'); return; }
      var rh = rc[k].holes || {}; cur.holes = cur.holes || {};
      Object.keys(rh).forEach(function (h) { if (!cur.holes[h]) { cur.holes[h] = clone(rh[h]); ch.push(k + ' hole ' + h + ' strategy restored'); } });
      if (authoritative && rc[k].exclude_clubs && !same(cur.exclude_clubs || [], rc[k].exclude_clubs)) { ch.push(k + ' excluded clubs: ' + ((cur.exclude_clubs || []).join(', ') || 'none') + ' → ' + (rc[k].exclude_clubs.join(', ') || 'none')); cur.exclude_clubs = rc[k].exclude_clubs.slice(); if (rc[k].exclude_note == null) delete cur.exclude_note; }
    });
    if ((q.distances_are === 'unknown' || !q.distances_are) && ref.distances_are && ref.distances_are !== 'unknown') { q.distances_are = ref.distances_are; ch.push('distance type restored'); }
    return { p: q, changes: ch, kept: kept };
  }
  function autoRepair(s) {
    var dirty = false, saved = false, srcs = [FALMOUTH, OLD_V6].map(function (k) { var o = rd(k); return valid(o) ? { key: k, p: o } : null; }).filter(Boolean);
    Object.keys(s.golfers).forEach(function (id) {
      var g = s.golfers[id]; if (!valid(g) || g.answers !== 2 || (g.migrations || []).indexOf(MIG) >= 0) return;
      var src = srcs.filter(function (x) { return x.p.status && x.p.status === g.status && overlap(g, x.p) >= 0.7; })[0], r = src ? repairInto(g, src.p, false) : { p: clone(g), changes: [], kept: [] };
      if (r.changes.length && !saved) { backup(MIG + ' (automatic, from ' + src.key + ')'); saved = true; }
      r.p.migrations = (g.migrations || []).concat([MIG]); if (r.changes.length || r.kept.length) r.p.repairs = (g.repairs || []).concat([{ at: new Date().toISOString(), from: src ? src.key : null, changes: r.changes, kept: r.kept }]);
      s.golfers[id] = r.p; dirty = true;
    });
    if (dirty) { try { write(s); } catch (e) { } }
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
    var pl = m ? parseCode(m[1]) : null;
    if (m && pl && pl.apply_as === 'repair' && valid(pl)) {   // the golfer's own reference: repair, never replace
      var S0 = store(), tid = pl.id && S0.golfers[pl.id] ? pl.id : S0.active, tg = tid && S0.golfers[tid];
      if (tg && overlap(tg, pl) >= 0.7) {
        var rr = repairInto(tg, pl, true); backup('repair link');
        rr.p.repairs = (tg.repairs || []).concat([{ at: new Date().toISOString(), from: 'link', changes: rr.changes, kept: rr.kept }]); S0.golfers[tid] = rr.p; write(S0);
        msg = rr.changes.length ? 'Profile repaired (' + rr.changes.length + ' fixes' + (rr.kept.length ? ', ' + rr.kept.length + ' of your own changes kept' : '') + '). A backup is kept on this phone.' : 'Your profile already matches; nothing changed.';
        m = null; history.replaceState(null, '', location.pathname + location.search);
      } else { delete pl.apply_as; }
    }
    if (m) { var r = upsert(pl || {}, { importing: true }); msg = r.status === 'bad' ? 'That profile link could not be read.' : r.status === 'older' ? 'This phone already has a newer copy of that profile.' : 'Golfer profile saved on this phone.'; history.replaceState(null, '', location.pathname + location.search); }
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
      /* v6.2 (owner 19 Dec 2026): no substitution is generated from closeness to a trusted club (was: any club within 10 yd of a
         trusted one). A club the golfer says they struggle with still gets a swap to the nearest other club (trusted first). */
      if (isS) cand = nonTee.filter(function (o) { return o !== c && sg.indexOf(o.name) < 0 && Math.abs(fullOf(o) - f) <= 25; });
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
  /* 25 Dec 2026: one swing distance as the engine needs it: a number or [low, high]. Normal values pass through unchanged; a
     distance stored as text ("45", "40-50") is read whole, anything else is left out, so it can never become a wrong yardage. */
  function swing(v) {
    var ok = function (n) { return typeof n === 'number' && isFinite(n) && n > 0; };
    if (ok(v)) return v;
    if (typeof v === 'string') { var m = /^\s*(\d+)\s*(?:(?:-|–|—|to)\s*(\d+)\s*)?$/.exec(v); v = m ? (m[2] ? [+m[1], +m[2]] : +m[1]) : null; if (ok(v)) return v; }
    return Array.isArray(v) && v.length === 2 && ok(v[0]) && ok(v[1]) ? (v[0] < v[1] ? v : v[0] > v[1] ? [v[1], v[0]] : v[0]) : undefined;
  }
  /* The onboarding answers apply to every profile saved by this app's own screens. Those saved from 20 to 25 Dec 2026 lack the
     'answers: 2' mark (BL-305), but carry all three answer lists, which no other profile does. */
  function answered(p) { return p.answers === 2 || (p.answers == null && Array.isArray(p.trusted_clubs) && Array.isArray(p.struggle_clubs) && Array.isArray((p.tendencies || {}).miss)); }
  /* STRAT-01 (owner 25 Dec 2026): the course's landing-area settings with this golfer's own answers: playing style, an
     inconsistent miss (wider spread) and the favourite approach distance. Nothing is invented for a golfer who did not answer. */
  /* Shot spread from the golfer's handicap (else their ability answer). Never touches a club distance and never reads the playing style. */
  function spreadFor(p, S) {
    if (!S) return null;
    var ab = (S.ability || {})[p.ability], h = typeof p.handicap === 'number' && isFinite(p.handicap) ? p.handicap : ab != null ? ab : null, T = S.by_handicap, i = 1;
    if (h === null) return { handicap: null, distance: S.unknown[0], side: S.unknown[1], by_club: null };
    h = Math.max(T[0][0], Math.min(T[T.length - 1][0], h)); while (i < T.length - 1 && T[i][0] < h) i++;
    var f = (h - T[i - 1][0]) / (T[i][0] - T[i - 1][0]), at = function (k) { return T[i - 1][k] + f * (T[i][k] - T[i - 1][k]); };
    return { handicap: h, distance: at(1), side: at(2), by_club: S.side_by_club };
  }
  function landingFor(p) {
    var L = base && base.landing, b = p.approach_band; if (!L) return null;
    var al = (p.preferences || {}).approach_layup, own = al && al.enabled !== false && al.min_distance_yd > 0 ? al.min_distance_yd : p.layup_over_yd > 0 ? p.layup_over_yd : null;   // the golfer's own maximum comfortable approach
    return Object.assign({}, L, { spread_now: spreadFor(p, L.spread), widen: misses(p).indexOf('inconsistent') >= 0 ? L.widen_if_inconsistent : 1, level: L.levels[p.strategy] ? p.strategy : 'balanced', band: b && b.lo != null ? { lo: b.lo, hi: b.hi } : null,
      own_layup: !!own, max_approach_yd: own, on: (L.test_holes || {})[COURSE] || [] });
  }
  function toConfig(p) {
    var pr = p.preferences || {}, sg = pr.short_game || null, al = pr.approach_layup, cs = ((p.course_strategy || {})[COURSE]) || {}, ex = strList(cs.exclude_clubs);
    var clubs = p.clubs.filter(function (c) { return ex.indexOf(cn(c.name)) < 0; }).map(function (c) { return { name: cn(c.name), quarter: swing(c.quarter), half: swing(c.half), three_quarter: swing(c.three_quarter), controlled: swing(c.controlled), full: swing(c.full), tee_only: !!c.tee_only }; });
    var own = (pr.reliable_swaps || []).map(function (x) { return { instead_of: cn(x.instead_of), use: cn(x.use), swing: 'full', off_tee_favoured: /tee/i.test(x.when || ''), note: x.note || ('Your preference: ' + cn(x.use) + ' over ' + cn(x.instead_of)) }; });
    var v2 = answered(p) ? derived(p, clubs) : null;   // pilot.2 onboarding answers; older profiles keep their explicit preferences
    /* v6.2: the golfer's distances are used exactly as entered (owner 19 Dec 2026: the pilot.2 rule that planned each club 5%
       shorter/longer for a usual short/long miss, or as a +/-5% range when inconsistent, is removed; tendencies only change risk
       margins in rulesFor). Explicit preferences win over derived ones. */
    var explicitLayup = !!(al && al.enabled !== false && typeof al.min_distance_yd === 'number' && al.min_distance_yd > 0);
    if (v2) { if (!explicitLayup) al = v2.layup; own = own.concat(v2.swaps.filter(function (x) { return !own.some(function (o) { return o.instead_of === x.instead_of; }); })); }
    var fav = strList(pr.favoured_clubs); if (v2) v2.favoured.forEach(function (n) { if (fav.indexOf(n) < 0) fav.push(n); });
    return {
      version: 1, holes: base ? base.holes : [], distances_confirmed_as: p.distances_are || 'typical playing yards',
      clubs: clubs,
      preferences: {
        more_reliable: own,
        favoured: fav, balance: pr.balance || '', auto_driver_on_par4: false, auto_closest_club: false,
        short_game: sg && sg.below_yd ? Object.assign({ below_yd: sg.below_yd, tight_lie_club: cn(sg.tight_lie_club || ''), tight_lie_avoid: strList(sg.tight_lie_avoid), prefer_partial_over_full: !!sg.prefer_partial_over_full, prefer_three_quarter_over_full: !!sg.prefer_partial_over_full }, sg.rough_club ? { rough_club: cn(sg.rough_club) } : {}) : null,   // rc.6: rough club only when the golfer chose one
        approach_layup: al && al.enabled !== false && typeof al.min_distance_yd === 'number' && al.min_distance_yd > 0 ?
          { enabled: true, min_distance_yd: al.min_distance_yd, highly_preferred: strList(al.highly_preferred), preferred: strList(al.preferred), avoid_unless_necessary: strList(al.avoid_unless_necessary) } : { enabled: false }
      },
      hole_strategy: (cs.holes && typeof cs.holes === 'object') ? cs.holes : {}, rules: rulesFor(p), landing: landingFor(p)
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
    repairInto: repairInto, backups: function () { var b = rd(BACKUPS); return Array.isArray(b) ? b : []; },
    restoreBackup: function (i) { var b = API.backups()[i]; if (!b) return false; backup('before restore'); localStorage.setItem(STORE, b.store); return true; },
    falmouthProfile: function () { var p = rd(FALMOUTH); return valid(p) ? p : null; }     // read-only; Falmouth's key is never written
  };
  window.AIC_GOLFERS = API; window.AIC_V6_PROFILE = API;
})();
