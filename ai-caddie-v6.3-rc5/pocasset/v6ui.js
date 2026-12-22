/* AI Caddie v6 playing interface (pilot; first built as the alpha.2 prototype). A layout layer only: it moves and relabels existing
   controls; the engine, GPS, views, advisor, greens, scoring and storage code are unchanged. Remove the <script> tag to
   get the v5.16.0 layout back. Load at the end of <body>, after the page script.
   - Bottom FLYOVER / GREEN / SCORE bar removed (+47 px of picture). Green: the view button (Tee -> Fairway -> Approach ->
     Green -> Tee, Green never automatic). Score: one tap on the header "Score" button; the same button closes it.
   - Title and version leave the header (version and Course information move into the Menu). Accuracy warnings and
     attribution are kept unchanged, only moved: hazard UNVERIFIED notice stays beside the hazard list; slope legend stays
     on the green; "Course information & data accuracy" (privacy, sources, attribution) opens from the Menu.
   - "Holes" is renamed "Menu"; it gains "My caddie profile" (onboarding / profile editing prototype). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, P = window.__play;
  if (!P || !$('holesBtn')) return;
  var css = document.createElement('style');
  css.textContent =
    '.tabs{display:none!important}' +
    '.brand{padding:6px 10px 4px}.brand>div:first-child{display:none}.brand>span{width:100%;justify-content:space-between}' +
    '.v6act{display:flex;gap:8px;align-items:center}' +
    '#v6Score{font-size:12px;font-weight:800;border-radius:999px;padding:6px 14px;background:#1f6fe0;color:#fff;border:0}' +
    '#v6Score.on{background:#fff;color:#0a1a30}' +
    '.nav{padding:5px 10px}.nav button{padding:7px 6px}' +
    '#adv{padding-bottom:env(safe-area-inset-bottom)}' +
    '.v6ver{font-size:11px;color:#9fb3cf;text-align:center;margin-top:12px}';
  document.head.appendChild(css);
  // header action row: [Menu] [Score] ........ [GPS]
  var holes = $('holesBtn'), span = holes.parentNode, left = document.createElement('span');
  left.className = 'v6act'; span.insertBefore(left, holes); left.appendChild(holes);
  holes.textContent = 'Menu';
  var sc = document.createElement('button'); sc.id = 'v6Score'; sc.className = 'pillbtn'; sc.type = 'button'; sc.textContent = 'Score';
  sc.setAttribute('aria-label', 'Open the scorecard'); left.appendChild(sc);
  sc.onclick = function () { P.setTab(P.S.tab === 'score' ? 'fly' : 'score'); };
  function syncScore() {
    var on = P.S.tab === 'score'; sc.classList.toggle('on', on);
    sc.textContent = on ? 'Close score ✕' : 'Score'; sc.setAttribute('aria-label', on ? 'Close the scorecard' : 'Open the scorecard');
  }
  new MutationObserver(syncScore).observe($('pScore'), { attributes: true, attributeFilter: ['hidden'] }); syncScore();
  // Menu: profile link, Course information (moved, unchanged), version
  var sheet = $('holesMenu').querySelector('.sheet'), close = $('menuClose').parentNode;
  var prof = document.createElement('a'); prof.className = 'btn2 menuitem'; prof.href = '../welcome.html#profile'; prof.style.cssText = 'display:block;text-align:center;margin-top:10px';
  var G = window.AIC_GOLFERS, me = G && G.get(), others = G ? G.list().length : 0;
  prof.textContent = me ? 'My caddie · ' + (me.golfer || 'profile') : others ? 'Choose my caddie profile' : 'Set up my caddie (2–3 min)';
  if (!me) prof.href = '../welcome.html';
  sheet.insertBefore(prof, sheet.children[2] || null);
  var fb = document.createElement('a'); fb.className = 'btn2 menuitem'; fb.href = '../welcome.html#feedback'; fb.style.cssText = prof.style.cssText; fb.textContent = 'Send feedback';
  sheet.insertBefore(fb, prof.nextSibling);
  var info = $('infoBox'); if (info) { sheet.insertBefore(info, close); }
  var ver = document.createElement('p'); ver.className = 'v6ver';
  ver.textContent = 'AI Caddie · Pocasset · Beta · version ' + (document.documentElement.dataset.ver || '6'); if (info) info.appendChild(ver); else sheet.insertBefore(ver, close);   // rc.5: version only inside Course information
  if (window.AIC_V6_PROFILE && window.AIC_V6_PROFILE.message) { try { P.toast ? P.toast(window.AIC_V6_PROFILE.message) : 0; } catch (e) {} }
  // alpha.3 (BL-141): no profile = no club advice; a slim prompt sits where the advisor bar would be (Flyover only)
  var prompt = null;
  if (!window.ADVISOR_CONFIG) {
    prompt = document.createElement('a'); prompt.id = 'v6Setup'; prompt.href = '../welcome.html';
    prompt.style.cssText = 'position:sticky;bottom:0;z-index:4;display:block;background:#123a26;border-top:1px solid #2f7a52;color:#cfeedd;font-weight:800;font-size:14px;padding:14px 12px calc(14px + env(safe-area-inset-bottom));text-decoration:none;text-align:center';
    prompt.textContent = others ? 'Club advice: choose my caddie profile ›' : 'Club advice: set up my caddie · 2–3 min ›';
    $('flyWrap').appendChild(prompt);
    new MutationObserver(function () { prompt.hidden = P.S.tab !== 'fly'; }).observe($('pFly'), { attributes: true, attributeFilter: ['hidden'] });
  }
  // alpha.3 (BL-146): feature-use analytics. Names only, from the module's fixed catalogue (analytics.js); never positions,
  // yardages, scores, clubs or profile content. Listeners observe existing controls; behaviour is unchanged.
  var AN = function (n) { try { if (window.AICaddieAnalytics && AICaddieAnalytics.event) AICaddieAnalytics.event(n); } catch (e) {} };
  function on(id, fn) { var el = $(id); if (el) el.addEventListener('click', fn, true); }
  on('nextView', function () { var t = ($('nextView').textContent || '').toLowerCase(), m = /tee|fairway|approach|green/.exec(t); if (m) AN('view-' + m[0]); });
  on('advBar', function () { if (!P.S.advOpen) AN('adv-open'); });
  on('advOnOff', function () { setTimeout(function () { AN(/ON$/.test($('advOnOff').textContent) ? 'adv-on' : 'adv-off'); }, 0); });
  on('gvSlope', function () { AN('green-slope'); }); on('gvElev', function () { AN('green-elevation'); });
  on('srcTag', function () { if (/GPS OFF/.test($('srcTag').textContent)) AN('gps-on'); });
  on('teeGo', function () { if (/Start/.test(($('teeTitle') || {}).textContent || '')) AN('round-start'); });
  on('finish', function () { AN('round-finish'); });
  on('v6Score', function () { if (P.S.tab !== 'score') AN('score-open'); });
  if (prompt) prompt.addEventListener('click', function () { AN('adv-setup'); });
  var psf = $('psFile'); if (psf) psf.addEventListener('change', function () { AN('pinsheet-upload'); });
  var inf = $('inFront'); if (inf) inf.addEventListener('change', function () { AN('pin-manual'); });
  var simHole = 0; $('stage').addEventListener('click', function () { if (P.S.mode === 'sim' && P.S.tapMode === 'me' && P.S.hd && simHole !== P.S.hd.n) { simHole = P.S.hd.n; AN('sim-move'); } }, true);
  window.addEventListener('error', function () { AN('error-script'); });
  P.render();
})();
