/* Pocasset v6 (alpha.2 prototype): simplified playing interface. A layout layer only: it moves and relabels existing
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
  var prof = document.createElement('a'); prof.className = 'btn2 menuitem'; prof.href = 'welcome.html#profile'; prof.style.cssText = 'display:block;text-align:center;margin-top:10px';
  prof.textContent = (window.AIC_V6_PROFILE && window.AIC_V6_PROFILE.active) ? 'My caddie profile · edit' : 'Set up my caddie (3 min)';
  sheet.insertBefore(prof, sheet.children[2] || null);
  var info = $('infoBox'); if (info) { sheet.insertBefore(info, close); }
  var ver = document.createElement('p'); ver.className = 'v6ver';
  ver.textContent = 'Pocasset AI Caddie · v6.0.0-alpha.2 · prototype'; sheet.insertBefore(ver, close);
  if (window.AIC_V6_PROFILE && window.AIC_V6_PROFILE.message) { try { P.toast ? P.toast(window.AIC_V6_PROFILE.message) : 0; } catch (e) {} }
  P.render();
})();
