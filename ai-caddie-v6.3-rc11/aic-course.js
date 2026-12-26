/* AI Caddie multi-course pilot: course-page integration (course-agnostic; 13 Dec 2026).
   Loaded by every course page after caddie.js and before the page script. Configure first:
     window.AIC_COURSE={id:'osprey',name:'Falmouth Osprey',short:'Osprey',start:'#roundBtn'|'auto',prompt:true|false};
   What it does (no engine, GPS, view, advisor or scoring code is changed):
   - Tags each saved round with the active golfer's id and the course id, so Round History never mixes golfers.
   - Explore mode (?explore=1): the page never reads or writes the course's round, history or GPS state (apps that need
     a round to change hole get an in-memory one that is never saved), and the start-round controls are hidden, so exploring cannot create a round, change statistics or touch an active round.
   - ?start=1 opens the course's own tee choice; ?resume=1 resumes the course's unfinished round.
   - After a round is finished: offers Round History or AI Caddie home.
   - Registers the shared service worker (../sw.js, scope = the whole AI Caddie app).
   - Feature analytics for pages without the Pocasset layout layer (names from analytics.js's fixed catalogue only). */
(function () {
  'use strict';
  var CFG = window.AIC_COURSE || {}, K = window.PCaddie, q = location.search;
  var EXPLORE = /[?&]explore=1/.test(q), START = /[?&]start=1/.test(q), RESUME = /[?&]resume=1/.test(q);
  var NOSTATE = ['round', 'history', 'gps'];
  window.AIC_EXPLORE = EXPLORE;
  var AN = function (n) { try { if (window.AICaddieAnalytics && AICaddieAnalytics.event) AICaddieAnalytics.event(n); } catch (e) {} };
  var lastHistorySave = 0, finishedSheet = false;
  if (K && K.Store) {
    var P = K.Store.prototype, get = P.get, set = P.set, rem = P.remove;
    var demo = null;   // explore on an app that needs a round to move between holes (Pocasset): an in-memory round, never saved
    P.get = function (k) {
      if (EXPLORE && NOSTATE.indexOf(k) >= 0) {
        if (k === 'round' && CFG.exploreRound && K.newRound) { if (!demo) { var pr = get.call(this, 'prefs') || {}; demo = K.newRound(pr.tee || CFG.tee || 'White', '', ((window.COURSE || {}).scorecard || {}).par ? COURSE.scorecard.par.length : 18); demo.explore = true; } return demo; }
        return null;
      }
      return get.call(this, k);
    };
    P.set = function (k, v) {
      if (EXPLORE && NOSTATE.indexOf(k) >= 0) return false;   // exploring never saves round, history or GPS state
      if (k === 'round' && v && typeof v === 'object') {
        if (!v.course) v.course = CFG.id || '';
        if (!('golfer' in v)) { var G = window.AIC_GOLFERS, id = null; try { id = G && G.activeId ? G.activeId() : null; } catch (e) {} v.golfer = id || null; }
      }
      var ok = set.call(this, k, v);
      // a round replaced by "Start a new round" goes straight on to the new round (no "Round saved" sheet)
      if (k === 'history' && ok) lastHistorySave = Array.isArray(v) && v.length && /replaced by a new round/.test(v[v.length - 1].note || '') ? 0 : Date.now();
      return ok;
    };
    P.remove = function (k) {
      if (EXPLORE && NOSTATE.indexOf(k) >= 0) return;
      rem.call(this, k);
      if (k === 'round' && Date.now() - lastHistorySave < 3000) setTimeout(roundSaved, 350);
    };
  }
  function $(id) { return document.getElementById(id); }
  function css(t) { var s = document.createElement('style'); s.textContent = t; (document.head || document.documentElement).appendChild(s); }
  css('.aicSheet{position:fixed;inset:0;background:rgba(3,9,18,.82);z-index:40;display:flex;align-items:flex-end;justify-content:center}' +
    '.aicSheet>div{background:#0d2140;color:#fff;width:min(100%,560px);border-radius:18px 18px 0 0;padding:18px 14px calc(18px + env(safe-area-inset-bottom));font:15px/1.45 -apple-system,system-ui,sans-serif}' +
    '.aicSheet h2{margin:0 0 6px;font-size:20px}.aicSheet a,.aicSheet button{display:block;width:100%;box-sizing:border-box;text-align:center;border-radius:12px;padding:14px;margin-top:10px;font-weight:800;font-size:16px;text-decoration:none;border:1px solid #2c5591;background:#18345d;color:#fff}' +
    '.aicSheet a.pri{background:#1d6fe0;border-color:#1d6fe0}' +
    '#aicWarn{margin-left:auto;margin-right:8px;border:1px solid #6a4a16;background:#2a2410;color:#ffd38a;border-radius:999px;padding:6px 10px;font:800 11px/1.2 -apple-system,system-ui,sans-serif;max-width:38vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:32px}' +
    '#aicWarn.on{background:#5a2410;border-color:#c0602a;color:#fff}' +
    '#aicSim{position:absolute;left:8px;top:8px;z-index:3;display:flex;gap:6px;align-items:center;line-height:1.2;font:800 12.5px/1.2 -apple-system,system-ui,sans-serif;pointer-events:none}' +
    '#aicSim span{background:rgba(90,59,16,.92);color:#ffe3a8;border:1px solid #c08a2a;border-radius:999px;padding:7px 11px}' +
    '#aicSim button{pointer-events:auto;background:rgba(10,26,48,.9);color:#fff;border:1px solid #5a8ad0;border-radius:999px;padding:7px 11px;font:inherit;min-height:34px}' +
    '#advBar .advc.aicSel small{color:#fff}#advBar .advc.aicSel b{text-decoration:underline;text-decoration-color:#7be08f;text-decoration-thickness:3px;text-underline-offset:4px}' +
    '.aicCourse{display:none}.aicCourse.x{display:inline;text-transform:capitalize}@media(max-width:430px){.aicCourse.x{display:none}}' +   // phones: the title needs the room; the row below says SIMULATED
      // rc.6: the header title names the course; only "exploring" is shown
    '.aicCourse{font-size:11px;font-weight:800;letter-spacing:.6px;color:#cfe0ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:40vw}' +
    (EXPLORE ? '#roundBtn,#scoreBtn,#finish,#export,.aicNoX,[data-m="start"],[data-m="end"],[data-m="gps"]{display:none!important}' : ''));
  function sheet(title, msg, links) {
    var d = document.createElement('div'); d.className = 'aicSheet';
    d.innerHTML = '<div><h2></h2><p style="margin:0;color:#c9d6ea"></p></div>';
    d.querySelector('h2').textContent = title; d.querySelector('p').textContent = msg;
    links.forEach(function (l) {
      var a = document.createElement(l.href ? 'a' : 'button'); if (l.href) a.href = l.href; a.textContent = l.text; if (l.pri) a.className = 'pri';
      a.addEventListener('click', function () { if (l.fn) l.fn(); if (!l.href) d.remove(); });
      d.firstChild.appendChild(a);
    });
    document.body.appendChild(d); return d;
  }
  function roundSaved() {
    if (finishedSheet) return; finishedSheet = true;
    var tm = $('teeModal'), was = !!(tm && tm.classList.contains('open')); if (tm) tm.classList.remove('open');
    sheet('Round saved', 'Your scores are in Round History on this phone.', [
      { href: '../#history', text: 'See it in Round History', pri: true },
      { href: '../', text: 'AI Caddie home' },
      { text: 'Stay on this course', fn: function () { finishedSheet = false; if (was && tm) tm.classList.add('open'); } }]);
  }
  /* Pilot (owner 23 Dec 2026: Flyover, Green and Score from home): exploring has a practice scorecard. It lives in the
     in-memory explore round only (Store.set refuses round/history here), so nothing reaches Round History or statistics. */
  function practiceCard() {
    var ps = $('pScore'), h = $('history'), rd = $('roundDate'); if (!ps) return;
    if (h && h.previousElementSibling) h.previousElementSibling.classList.add('aicNoX');
    if (h) { h.classList.add('aicNoX'); if (h.nextElementSibling) h.nextElementSibling.classList.add('aicNoX'); }
    if (rd && rd.parentNode) rd.parentNode.classList.add('aicNoX');
    var n = document.createElement('p'); n.id = 'aicPractice'; n.style.cssText = 'margin:0;padding:10px 14px;background:#1a2f4f;color:#cfe0ff;font-size:13.5px';
    n.textContent = 'Practice scorecard: not saved. To keep a score, choose Start a Round on the home screen.';
    ps.insertBefore(n, ps.firstChild);
  }
  function stripQuery() { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {} }
  function onReady() {
    var P2 = window.__play || {};
    // the course is named on screen throughout play (the Pocasset layout hides the title row)
    var act = document.querySelector('.v6act');
    if (act) { var c = document.createElement('span'); c.className = 'aicCourse' + (EXPLORE ? ' x' : ''); c.textContent = EXPLORE ? 'exploring' : (CFG.short || CFG.name || ''); /* pilot: the title already names the course */ act.appendChild(c); }
    var sub = $('brandSub'); if (sub && EXPLORE) sub.textContent = (CFG.short || '') + ' · exploring · no score kept';
    if (EXPLORE) {
      AN('explore-start');
      try { if (window.AICaddieAnalytics) AICaddieAnalytics.hole = function (n) { n = +n; if (n >= 1 && n <= 18) AN('explore-hole-' + (n < 10 ? '0' : '') + n); }; } catch (e) {}
      var tm = $('teeModal'), tt = $('teeTitle');
      var closeStart = function () { if (tm && tm.classList.contains('open') && tt && /start/i.test(tt.textContent)) tm.classList.remove('open'); };
      if (tm) new MutationObserver(closeStart).observe(tm, { attributes: true, attributeFilter: ['class'] });
      practiceCard();
      closeStart();   // ?explore=1 stays in the address, so a reload stays in explore mode
    } else {
      var R = P2.R ? P2.R() : null;
      if (START && !R && CFG.start && CFG.start !== 'auto') { var b = document.querySelector(CFG.start); if (b) b.click(); }
      if (RESUME) { AN('round-resume'); var rm = $('resumeModal'); if (rm && rm.classList.contains('open') && $('resumeGo')) $('resumeGo').click(); }
      if (START || RESUME) stripQuery();
    }
    if (CFG.prompt && !window.ADVISOR_CONFIG && $('flyWrap')) {   // no golfer profile: club advice needs one (same prompt as the Pocasset layout)
      var G = window.AIC_GOLFERS, others = G ? G.list().length : 0, a = document.createElement('a');
      a.id = 'aicSetup'; a.href = '../welcome.html';
      a.style.cssText = 'position:sticky;bottom:0;z-index:4;display:block;background:#123a26;border-top:1px solid #2f7a52;color:#cfeedd;font-weight:800;font-size:14px;padding:14px 12px calc(14px + env(safe-area-inset-bottom));text-decoration:none;text-align:center';
      a.textContent = others ? 'Club advice: choose my caddie profile ›' : 'Club advice: set up my caddie · 2–3 min ›';
      a.addEventListener('click', function () { AN('adv-setup'); });
      $('flyWrap').appendChild(a);
    }
    if (CFG.analytics) falmouthAnalytics(P2);
    warnChip(); oneClub(P2); simUI(P2); pinsEntry(P2); tour(P2);
  }
  /* Course-data warning: the fixed BETA banner (it could cover the Shot Advisor) becomes a compact chip in the scorecard
     row. It turns amber-red with ⚠ on a hole that has unverified geometry; tapping it shows the full, unchanged text. */
  function warnChip() {
    var pb = $('provBanner'), note = $('provNote'), row = document.querySelector('.meta'); if (!pb || !note || !row) return;
    pb.style.display = 'none';
    var b = document.createElement('button'); b.id = 'aicWarn'; b.type = 'button'; row.insertBefore(b, $('scoreBtn') || null);
    function upd() { var n = note.textContent || '', rel = n && !/^none/.test(n); b.className = rel ? 'on' : ''; b.textContent = rel ? '⚠ Unverified ›' : 'Beta map ›';
      b.setAttribute('aria-label', rel ? 'This hole has unverified map features. Details' : 'Beta course map. Details'); }
    new MutationObserver(upd).observe(note, { childList: true, characterData: true, subtree: true }); upd();
    b.onclick = function () { var n = note.textContent || ''; sheet('Course map notes', 'BETA · unverified aerial geometry on this hole: ' + n + '. Yardages and advice use verified data only. ' + (CFG.notes || ''), [{ text: 'Close', pri: true }]); };
  }
  /* Shot Advisor: the two recommended clubs are selection buttons; the details show ONE club at a time (the primary one
     first). Tapping the other club replaces the details; tapping the selected club again closes them. Advice unchanged. */
  function oneClub(P2) {
    var bar = $('advBar'), body = $('advBody'); if (!bar || !body || !P2.S) return;
    var sel = 0, key = '';
    var cells = function () { return [bar.querySelector('.advc:not(#advCell2)'), $('advCell2')]; };
    function apply() {
      var k = (P2.S.hd && P2.S.hd.n) + '|' + ((P2.S.adv && P2.S.adv.attack && P2.S.adv.attack.club) || ''); if (k !== key) { key = k; sel = 0; }
      var cards = [].slice.call(body.children).filter(function (e) { return e.classList.contains('ac'); });
      var two = cards.length > 1 && !$('advCell2').hidden; if (!two) sel = 0;
      cards.forEach(function (c, i) { c.hidden = two && i !== sel; });
      cells().forEach(function (c, i) { if (c) c.classList.toggle('aicSel', !!(two && P2.S.advOpen && i === sel)); });
    }
    bar.addEventListener('click', function (e) {
      var c = e.target.closest('.advc'); if (!c) return; var i = c.id === 'advCell2' ? 1 : 0;
      if (P2.S.advOpen && i !== sel) { sel = i; e.stopImmediatePropagation(); e.preventDefault(); apply(); return; }
      sel = i;
    }, true);
    new MutationObserver(apply).observe(body, { childList: true, attributes: true, attributeFilter: ['hidden'] }); apply();
  }
  /* Simulation: a short label on the map says what to do ("Tap the fairway to place your ball"), marks the simulated ball
     as SIMULATED (never live GPS) and offers Reset to tee. Explore opens in simulation. Nothing here saves a score. */
  function simUI(P2) {
    var st = $('stage'); if (!st || !P2.S) return;
    var d = document.createElement('div'); d.id = 'aicSim'; st.appendChild(d); var last = '';
    function tee() { var b = [].slice.call(document.querySelectorAll('#presets button')).filter(function (x) { return /tee/i.test(x.textContent); })[0]; if (b) b.click(); }
    function start() { if (P2.enterSim && !P2.S.simActive) P2.enterSim(); else { var sb = $('simBtn'); if (sb && !P2.S.simOpen) sb.click(); } setTimeout(tee, 250); AN('sim-on'); }
    function upd() {
      var S = P2.S, sim = S.mode === 'sim' || S.simActive, h = '';
      if (sim && !S.me) h = '<span>☝ Tap the fairway to place your ball</span>';
      // rc.6 (owner 22 Dec 2026): no label or Reset to tee button over the map once the ball is placed; the header says
      // SIMULATED and Reset to tee is the tee button under the map (Simulate a position)
      else if (sim && EXPLORE) h = '';   // pilot.2: how to move the ball is the first step of the guided tour (above the map)
      else if (EXPLORE || !(P2.R && P2.R())) h = '<button type="button" data-a="sim">▶ Simulate a shot</button>';
      if (h !== last) { last = h; d.innerHTML = h; }
    }
    d.addEventListener('click', function (e) { var b = e.target.closest('button[data-a]'); if (!b) return; e.stopPropagation(); if (b.dataset.a === 'tee') tee(); else start(); });
    setInterval(upd, 400); upd();
    if (EXPLORE) start();
  }
  /* PILOT-004 (owner 23 Dec 2026): ?pins=1 (home screen › course card) opens the existing pin-sheet upload in the Menu. No GPS and no
     position is needed: the file is read on the phone and saved with the course. After a confirmed import, say when it applies
     and offer the offline download, so the flags are there without a signal. */
  function pinsEntry() {
    window.AIC_PINS_SAVED = function (day, st) {
      sheet(st === 'current' ? 'Today\u2019s pins are loaded' : st === 'future' ? 'Pins ready for ' + day : 'Saved, but this sheet has expired',
        (st === 'current' ? 'All 18 flags are placed.' : st === 'future' ? 'They become current on that day.' : 'It is dated ' + day + ' and stays marked EXPIRED. Upload a newer sheet when you have one.') +
        ' Saved on this phone, also after you close AI Caddie. Weak signal at the course? Download it for offline play before you go.',
        [{ text: 'Done', pri: true }, { href: '../#offline', text: 'Download for offline play' }]);
    };
    if (!/[?&]pins=1/.test(q) || !$('psOpen') || $('psSec').hidden) return;
    $('psOpen').click();
    try { history.replaceState(null, '', location.pathname + (EXPLORE ? '?explore=1' : '') + location.hash); } catch (e) {}   // a reload does not open it again
  }
  /* PILOT-002/003 (owner 23 Dec 2026): guided tour. The pilot.1 hint ("Tap the hole to move your ball"), extended to the owner's eight
     hints, one at a time in a strip ABOVE the map, so no course information is covered; the control it speaks of gets a ring.
     A hint moves on when the golfer does it, or with Next; Skip ends the tour. Shown by itself only to a golfer (or guest) who
     has not had it and has no finished round on this phone; unfinished tours continue at the same hint, at most 3 times.
     Menu › Guided tour starts it again. Kept in localStorage aic_tour_v1 {golfer id or 'guest': {done}|{step,shown}}. */
  function tour(P2) {
    var S = P2.S, nav = document.querySelector('.nav'), TK = 'aic_tour_v1', G = window.AIC_GOLFERS; if (!S || !nav) return;
    var vis = function (e) { return !!e && !e.hidden && e.getClientRects().length > 0; };
    var STEPS = [
      { t: 'Tap the fairway to move your ball.', on: ['stage'], fly: 1, skip: function () { return S.mode === 'live'; } },
      { t: 'See your distances update as you move.', on: ['yard'], act: ['stage'], fly: 1 },
      { t: 'Explore the green and its slopes.', on: ['tGreen'] },
      { t: 'Keep score and track your round.', on: ['tScore'] },
      { t: 'See which club your caddie recommends.', guest: 'Set up your caddie to see which club it recommends.', on: ['advBar', 'v6Setup'], fly: 1 },
      { t: 'Choose the tees you play from.', on: ['cardBtn'] },
      { t: 'Explore different views of the hole.', on: ['nextView'] },
      { t: 'Explore the rest of the course.', on: ['next', 'prev'] }];
    var id = function () { try { return (G && G.activeId && G.activeId()) || 'guest'; } catch (e) { return 'guest'; } };
    function all() { try { return JSON.parse(localStorage.getItem(TK) || '{}') || {}; } catch (e) { return {}; } }
    function rec() { var A = all(), r = A[id()]; if (!r && id() !== 'guest' && A.guest) { try { if (G.list().length === 1) r = A.guest; } catch (e) {} } return r || null; }   // a guest who then sets up is the same person
    function put(r) { try { var A = all(); A[id()] = r; localStorage.setItem(TK, JSON.stringify(A)); } catch (e) {} }
    function played() {   // a returning golfer: has a finished round on this phone, on any course (their own, or an older unlinked one)
      try { return Object.keys(localStorage).some(function (k) { if (!/:history$/.test(k)) return false; var H = JSON.parse(localStorage.getItem(k) || '[]'), me = id(); return Array.isArray(H) && H.some(function (r) { return r && (!r.golfer || r.golfer === me); }); }); } catch (e) { return false; } }
    var bar = null, i = 0, ring = null, busy = 0;
    function setRing(e) { if (e === ring) return; if (ring) ring.classList.remove('aicRing'); ring = e || null; if (ring) ring.classList.add('aicRing'); }
    function target() { var s = STEPS[i], e = s.on.map($).filter(vis)[0]; return e || (s.fly ? $('tFly') : null); }
    function close() { setRing(null); if (bar) { bar.remove(); bar = null; P2.render(); } }
    function draw() {
      var s = STEPS[i]; while (s && s.skip && s.skip()) s = STEPS[++i]; if (!s) return end();
      put({ step: i, shown: (rec() || {}).shown || 1 });
      var fresh = !bar; if (fresh) { bar = document.createElement('div'); bar.id = 'aicTour'; bar.setAttribute('role', 'status'); nav.insertAdjacentElement('afterend', bar); }
      bar.innerHTML = '<small></small><span></span><button type="button" class="s">Skip</button><button type="button" class="n"></button>';
      bar.children[0].textContent = (i + 1) + '/' + STEPS.length; bar.children[1].textContent = s.guest && !window.ADVISOR_CONFIG ? s.guest : s.t;
      bar.children[2].hidden = i === STEPS.length - 1; bar.children[2].setAttribute('aria-label', 'Skip the guided tour'); bar.children[3].textContent = i === STEPS.length - 1 ? 'Done' : 'Next';
      bar.children[2].onclick = end; bar.children[3].onclick = function () { go(true); };
      setRing(target()); setTimeout(function () { if (bar && ring) setRing(target()); }, 0);   // the setup bar shows itself again just after a change to the Flyover
      if (fresh) P2.render();
    }
    function go(tapped) { clearTimeout(busy); busy = 0; if (++i >= STEPS.length) return end(); if (tapped && STEPS[i].fly && S.tab !== 'fly') P2.setTab('fly'); draw(); }
    function end() {
      clearTimeout(busy); busy = 0; put({ done: 1 }); setRing(null); if (!bar) return;
      bar.innerHTML = '<small>✓</small><span>See this again any time: Menu › Guided tour.</span><button type="button" class="n">OK</button>'; bar.lastChild.onclick = close;
      var b = bar; setTimeout(function () { if (bar === b && b.children.length === 3) close(); }, 6000);
    }
    function start(at) { i = at || 0; if (bar) { bar.remove(); bar = null; } window.scrollTo(0, 0); if (STEPS[i].fly && S.tab !== 'fly') P2.setTab('fly'); draw(); }
    // doing what the hint says moves the tour on, after a moment to see the result
    document.addEventListener('click', function (e) {
      if (!bar || busy || !STEPS[i] || bar.contains(e.target) || !e.target.closest) return; var s = STEPS[i], hit = (s.act || s.on).some(function (k) { return e.target.closest('#' + k); });
      if (hit && !(i === 0 && e.target.closest('#aicSim'))) { var at = i; busy = setTimeout(function () { busy = 0; if (bar && i === at) go(false); }, 900); }
    }, true);
    var free = function () { return !document.querySelector('.modal.open,.aicSheet') && S.hd && S.hd.data; };
    setInterval(function () { if (bar && ring && STEPS[i] && bar.children.length === 4) setRing(target()); }, 500);
    // Menu entry
    var mc = $('menuClose'), b = document.createElement('button'); b.type = 'button'; b.className = 'btn2 menuitem'; b.id = 'tourBtn'; b.style.cssText = 'text-align:center;margin-top:10px'; b.textContent = 'Guided tour';
    var ad = $('advOnOff'); if (mc && ad) { ad.parentNode.insertBefore(b, ad); b.onclick = function () { mc.click(); start(0); }; }
    var asked = /[?&]tour=1/.test(q), r = rec();
    if (asked) { try { history.replaceState(null, '', location.pathname + (EXPLORE ? '?explore=1' : '') + location.hash); } catch (e) {} }
    else if (navigator.webdriver || (r && (r.done || r.shown >= 3)) || (!r && played())) return;   // automated course suites run without it (same rule as the first-visit redirect)
    var at = asked ? 0 : (r && r.step) || 0, w = setInterval(function () { if (!free()) return; clearInterval(w); if (!asked) put({ step: at, shown: ((r && r.shown) || 0) + 1 }); else put({ step: 0, shown: 1 }); start(at); }, 400);
  }
  function falmouthAnalytics(P2) {
    function on(id, fn) { var el = $(id); if (el) el.addEventListener('click', fn, true); }
    function cur() { try { var R = P2.R && P2.R(); return R ? R.hole : P2.S.pvHole; } catch (e) { return 0; } }
    var hole = function () { setTimeout(function () { try { if (window.AICaddieAnalytics) AICaddieAnalytics.hole(cur()); } catch (e) {} }, 0); };
    on('prev', hole); on('next', hole);
    on('advBar', function () { if (P2.S && !P2.S.advOpen) AN('adv-open'); });
    on('gvSlope', function () { AN('green-slope'); }); on('gvElev', function () { AN('green-elevation'); });
    on('teeGo', function () { if (/start/i.test(($('teeTitle') || {}).textContent || '')) AN('round-start'); });
    on('finish', function () { AN('round-finish'); });
    on('scoreBtn', function () { AN('score-open'); });
    var pg = $('pGreen'); if (pg) new MutationObserver(function () { if (!pg.hidden) AN('view-green'); }).observe(pg, { attributes: true, attributeFilter: ['hidden'] });
    window.addEventListener('error', function () { AN('error-script'); });
  }
  /* Feedback context (pilot sprint, 20 Dec 2026): when the golfer leaves a course page (Send feedback, My caddie, home),
     remember where they were in this tab only (sessionStorage, never sent anywhere): course, hole, explore/round, GPS or
     simulation. welcome.html#feedback adds it to the feedback text so the owner knows what the golfer was looking at. */
  function where() {
    try {
      var hn = $('hn'), S = (window.__play || {}).S || {}, R = null; try { R = window.__play && __play.R && __play.R(); } catch (e) {}
      var w = { course: CFG.name || CFG.id || '', hole: hn ? String(hn.textContent || '').replace(/[^0-9]/g, '') : '', mode: EXPLORE ? 'exploring' : R ? 'round' : 'no round',
        pos: S.mode === 'live' ? 'live GPS' : (S.mode === 'sim' || S.simActive) ? 'simulated' : 'GPS off', at: Date.now() };
      sessionStorage.setItem('aic_where_v1', JSON.stringify(w));
    } catch (e) {}
  }
  window.addEventListener('pagehide', where);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') where(); });
  document.addEventListener('click', function (e) { try { if (e.target.closest && e.target.closest('a,button')) where(); } catch (x) {} }, true);
  if (document.readyState === 'complete') setTimeout(onReady, 0); else window.addEventListener('load', function () { setTimeout(onReady, 0); });
  try {
    if ('serviceWorker' in navigator && location.protocol === 'https:')
      window.addEventListener('load', function () { navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(function () {}); });
  } catch (e) {}
})();
