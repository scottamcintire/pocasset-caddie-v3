/* Pocasset v6 (alpha.2 prototype): golfer profile -> Shot Advisor settings.
   Reuses the Falmouth platform profile format 'ai-caddie-platform/golfer-profile@1' and its mapping (ai-caddie-platform
   app_template/play/index.html advisorConfig()), so one profile works on every course.
   Storage: localStorage 'aic_profile_v6a' (v6 test key). Never reads or writes Falmouth's 'aic_profile_v1' or any production key.
   Import: the Falmouth profile link fragment '#aicp=<base64url JSON>' is accepted too (stored under the v6 key, then removed
   from the address bar). Load AFTER advisor_config.js and BEFORE the page script.
   alpha.3 (BL-141): advisor_config.js ships RULES ONLY (no golfer's clubs, distances or preferences in public files).
   No profile = no club advice (guests get a set-up prompt, v6ui.js). Course overrides live in the profile:
   course_strategy.pocasset = { exclude_clubs: [...], holes: { "2": { go_for_green_within_yd, note }, ... } }.
   Canonical copy: ai-caddie-platform engine/modules/profile/profile.js (byte-identical). */
(function () {
  'use strict';
  var COURSE = window.AICADDIE_COURSE || 'pocasset', KEY = 'aic_profile_v6a', SCHEMA = 'ai-caddie-platform/golfer-profile@1', base = window.ADVISOR_CONFIG, msg = '';
  function valid(p) { return !!p && p.schema === SCHEMA && Array.isArray(p.clubs) && p.clubs.length > 0 && p.clubs.every(function (c) { return c && typeof c.name === 'string'; }); }
  function b64uDecode(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  try {
    var m = /[#&]aicp=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (m) {
      var p = JSON.parse(b64uDecode(m[1]));
      if (valid(p)) { localStorage.setItem(KEY, JSON.stringify(p)); msg = 'Golfer profile saved on this phone.'; } else msg = 'That profile link could not be read.';
      history.replaceState(null, '', location.pathname + location.search);
    }
  } catch (e) { msg = 'That profile link could not be read.'; }
  function get() { try { var p = JSON.parse(localStorage.getItem(KEY) || 'null'); return valid(p) ? p : null; } catch (e) { return null; } }
  /* Club names: a bare loft ("52°", Falmouth profile style) is shown as "52° Wedge" (Pocasset style); other names unchanged. */
  function cn(n) { return /^\d{2}°$/.test(n) ? n + ' Wedge' : n; }
  function strList(v) { return Array.isArray(v) ? v.filter(function (t) { return typeof t === 'string'; }).map(cn) : []; }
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
      hole_strategy: (cs.holes && typeof cs.holes === 'object') ? cs.holes : {}, rules: base ? base.rules : {}
    };
  }
  var prof = get();
  var hasBuiltIn = !!(base && Array.isArray(base.clubs) && base.clubs.length);   // test copies only (public files carry no clubs)
  if (prof) { try { window.ADVISOR_CONFIG = toConfig(prof); } catch (e) { window.ADVISOR_CONFIG = hasBuiltIn ? base : null; } }
  else if (!hasBuiltIn) window.ADVISOR_CONFIG = null;
  window.AIC_V6_PROFILE = { key: KEY, schema: SCHEMA, get: get, valid: valid, toConfig: toConfig, active: !!prof, course: COURSE, message: msg,
    save: function (p) { if (!valid(p)) return false; localStorage.setItem(KEY, JSON.stringify(p)); return true; },
    clear: function () { localStorage.removeItem(KEY); } };
})();
