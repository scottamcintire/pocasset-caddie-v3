#!/usr/bin/env python3
"""Build the AI Caddie multi-course pilot (one app, one URL) from already-published course builds.

    python3 -I tools/make_multicourse.py --out /tmp/mc/ai-caddie --version 6.1.0-pilot.3 \
        --course pocasset=<pilot folder> --course osprey=<falmouth-caddie docs/play-test-v0.13.0> \
        --course talon=<falmouth-talon-caddie docs/play-test-v0.4.0>

Nothing is re-rendered and no course data is changed: every course folder is a copy of its published build, with
a few documented text patches to index.html so it uses the shared golfer profile (v6profile.js), the shared
onboarding (welcome.html), analytics, the shared service worker and the integration layer (aic-course.js).
Course list, order and storage prefixes: multicourse/courses.json. Each course keeps its existing storage prefix,
so rounds and history already on the phone appear in the new app. A patch that does not match stops the build.
"""
import argparse, hashlib, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHELL = os.path.join(ROOT, 'multicourse', 'shell')
BRAND = os.path.join(ROOT, 'multicourse', 'brand')


def rd(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def wr(p, t):
    with open(p, 'w', encoding='utf-8') as f:
        f.write(t)


def sub1(t, old, new, what, count=1):
    n = t.count(old)
    if n != count:
        sys.exit('patch failed (%s): expected %d match(es), found %d' % (what, count, n))
    return t.replace(old, new)


def resub1(t, pat, new, what):
    t2, n = re.subn(pat, new, t, count=1)
    if n != 1:
        sys.exit('patch failed (%s)' % what)
    return t2


def course_data(folder):
    t = rd(os.path.join(folder, 'course.js'))
    return json.JSONDecoder().raw_decode(t[t.index('{'):])[0]


def js_str(s):
    return json.dumps(s, ensure_ascii=False)


POCASSET_APP_JS = ('geo.js', 'green.js', 'flyover.js', 'caddie.js', 'pinsheet.js', 'advisor.js', 'advisor_config.js', 'v6ui.js')


def overlay_pocasset_source(d):
    """v6.3: the Pocasset course page and its app scripts come from THIS source tree (prototype/play_src/index.html, app/*.js),
    laid over the published pilot copy (course data, pictures, greens and vendor files stay the published ones). The published
    pilot page is the source page plus five Home Screen head lines (build_play.py publish recipe); they are re-added here, so a
    source tree equal to the pilot's rebuilds the pilot byte-identically (checked by the gate's module/suite steps)."""
    page = rd(os.path.join(ROOT, 'prototype', 'play_src', 'index.html'))
    head = ('<link rel="apple-touch-icon" sizes="180x180" href="icons/pocasset-icon-180.png">\n'
            '<link rel="icon" type="image/png" sizes="192x192" href="icons/pocasset-icon-192.png">\n'
            '<link rel="manifest" href="manifest.webmanifest">\n'
            '<meta name="apple-mobile-web-app-title" content="Pocasset Beta">\n'
            '<meta name="application-name" content="Pocasset Beta">\n')
    lines = page.split('\n')
    if len(lines) < 8 or 'apple-touch-icon' in page:
        sys.exit('overlay failed: unexpected prototype/play_src/index.html head')
    wr(os.path.join(d, 'index.html'), '\n'.join(lines[:7]) + '\n' + head + '\n'.join(lines[7:]))
    for f in POCASSET_APP_JS:
        shutil.copy2(os.path.join(ROOT, 'app', f), os.path.join(d, f))


def brand(t, up, cls, ver):
    """PILOT-001 (owner 23 Dec 2026): the brand layer (multicourse/brand/brand.css) after the page's own styles, a body class and
    the ground colour. Colours, type and logo only; without it a page is exactly the earlier design."""
    t = sub1(t, '</head>', '<link rel="stylesheet" href="%sbrand/brand.css?v=%s">\n</head>' % (up, ver), 'brand css')
    t = sub1(t, '\n<body>', '\n<body%s>' % (' class="%s"' % cls if cls else ''), 'brand body class')
    return sub1(t, '<meta name="theme-color" content="#0a1a30">', '<meta name="theme-color" content="%s">' % GROUND, 'theme colour')


GROUND = '#06140d'


def patch_pocasset(d, c, ver):
    overlay_pocasset_source(d)
    p = os.path.join(d, 'index.html'); t = rd(p)
    t = resub1(t, r'data-ver="[^"]*"', 'data-ver="%s"' % ver, 'data-ver')
    t = sub1(t, 'href="icons/pocasset-icon-180.png"', 'href="../icons/aic-icon-180.png"', 'icon 180')
    t = sub1(t, 'href="icons/pocasset-icon-192.png"', 'href="../icons/aic-icon-192.png"', 'icon 192')
    t = sub1(t, 'href="manifest.webmanifest"', 'href="../manifest.webmanifest"', 'manifest')
    t = resub1(t, r'<meta name="apple-mobile-web-app-title" content="[^"]*">', '<meta name="apple-mobile-web-app-title" content="AI Caddie">', 'app title')
    t = resub1(t, r'<meta name="application-name" content="[^"]*">', '<meta name="application-name" content="AI Caddie">', 'app name')
    # first visits go to the AI Caddie home screen, not to a course page
    t = sub1(t, "location.replace('welcome.html')", "location.replace('../')", 'first-visit redirect')
    t = resub1(t, r"<small>v[^<]*· beta</small>", '', 'header label')   # pilot.2 (PILOT-001): the version is in Menu › Course information only
    t = brand(t, '../', 'play', ver)
    t = sub1(t, '<b>Pocasset <i>AI</i> Caddie</b>', '<b>%s <i>AI</i> Caddie</b>' % c['short'], 'header title')
    t = sub1(t, '<a class="btn2 menuitem" href="../">All holes · hole list ›</a>', '<a class="btn2 menuitem" href="../">⌂ AI Caddie home ›</a>', 'home link')
    t = resub1(t, r"window\.AICADDIE_ANALYTICS=\{[^}]*\};",
               "window.AICADDIE_ANALYTICS={account:'ai-caddie',course:'%s',label:'%s',hosts:['scottamcintire.github.io']};"
               "window.AIC_COURSE=%s;window.AIC_COURSES_ROOT='../';window.AICADDIE_COURSE=%s;" % (c['analytics'], c['name'], js_str(c['page_cfg']), js_str(c['profile_course'])), 'analytics config')
    t = sub1(t, '<script src="analytics.js"></script>', '<script src="../analytics.js?v=%s"></script>' % ver, 'analytics src')
    t = resub1(t, r'<script src="v6profile\.js\?v=[^"]*"></script>', '<script src="../v6profile.js?v=%s"></script><script src="../aic-course.js?v=%s"></script>' % (ver, ver), 'profile src')
    t = resub1(t, r"if\('serviceWorker' in navigator&&location\.protocol==='https:'\)window\.addEventListener\('load',function\(\)\{navigator\.serviceWorker\.register\('sw\.js'\)\.catch\(function\(\)\{\}\)\}\);",
               '/* multi-course pilot: the shared service worker (../sw.js) is registered by aic-course.js */', 'sw registration')
    t = resub1(t, r'<script src="v6ui\.js\?v=[^"]*"></script>', '<script src="v6ui.js?v=%s"></script>' % ver, 'v6ui src')
    t = resub1(t, r'<title>[^<]*</title>', '<title>%s · AI Caddie</title>' % c['name'], 'title')
    wr(p, t)
    p = os.path.join(d, 'v6ui.js'); t = rd(p)
    t = sub1(t, "'welcome.html#profile'", "'../welcome.html#profile'", 'v6ui profile link')
    t = sub1(t, "prof.href = 'welcome.html';", "prof.href = '../welcome.html';", 'v6ui setup link')
    t = sub1(t, "'welcome.html#feedback'", "'../welcome.html#feedback'", 'v6ui feedback link')
    t = sub1(t, "prompt.href = 'welcome.html';", "prompt.href = '../welcome.html';", 'v6ui prompt link')
    t = sub1(t, "'Pocasset AI Caddie · Beta · version '", "'AI Caddie · Pocasset · version '", 'v6ui version line')
    wr(p, t)
    for f in ('sw.js', 'manifest.webmanifest', 'welcome.html', 'v6profile.js', 'analytics.js'):
        if os.path.exists(os.path.join(d, f)):
            os.remove(os.path.join(d, f))
    if os.path.isdir(os.path.join(d, 'icons')):
        shutil.rmtree(os.path.join(d, 'icons'))


def apply_tee_positions(d, rec_path):
    """rc.5 (BL-248): add owner-authorised tee positions to one built hole file. Only hole.tee_positions and hole.tee_sets_not_mapped
    change; the build stops if the published hole file is not the one the record was made for (published_sha256)."""
    rec = json.load(open(os.path.join(ROOT, rec_path), encoding='utf-8'))
    n = rec['hole']; p = os.path.join(d, 'holes', 'hole%02d.js' % n); raw = open(p, 'rb').read()
    if hashlib.sha256(raw).hexdigest() != rec['published_sha256']:
        sys.exit('STOP: %s is not the published file the tee record %s was made for' % (p, rec_path))
    pre = 'window.PLAYHOLES=window.PLAYHOLES||{};PLAYHOLES[%d]=' % n; t = raw.decode('utf-8')
    D = json.loads(t[len(pre):].rstrip().rstrip(';'))
    if pre + json.dumps(D, separators=(',', ':')) + ';\n' != t:
        sys.exit('STOP: %s does not round-trip byte for byte' % p)
    sets = [e['tee_set'] for e in rec['tee_positions']]
    D['hole']['tee_positions'] = (D['hole'].get('tee_positions') or []) + rec['tee_positions']
    D['hole']['tee_sets_not_mapped'] = [s for s in D['hole'].get('tee_sets_not_mapped', []) if s not in sets]
    wr(p, pre + json.dumps(D, separators=(',', ':')) + ';\n')


def add_independent_greens(d, src):
    """rc.5 (owner 22 Dec 2026, BL-249): the existing INDEPENDENT green maps (Refined C, published in the v5.18.0 green test, gh-pages
    play-advisor-test-v5.18/) next to the CURRENT maps. Reused as published: the pictures are copied byte for byte and their
    COURSE.indep records go into indep.js; course.js and every existing file stay unchanged. The test build's other course data
    must equal this course's (same greens, pins and pictures), else the build stops."""
    a, b = course_data(src), course_data(d)
    ind = a.pop('indep', None)
    if not ind or a != b:
        sys.exit('STOP: %s is not an independent-green build of this course data' % src)
    for I in ind:
        for k in ('img', 'conf'):
            shutil.copy2(os.path.join(src, I[k]), os.path.join(d, I[k]))
    wr(os.path.join(d, 'indep.js'), '/* INDEPENDENT green maps (Refined C), from the v5.18.0 green test build; generated by tools/make_multicourse.py */\n'
       'window.COURSE.indep=' + json.dumps(ind, ensure_ascii=False, separators=(',', ':')) + ';\n')
    p = os.path.join(d, 'index.html')
    wr(p, resub1(rd(p), r'(<script src="course\.js[^"]*"></script>)', lambda m: m.group(1) + '\n<script src="indep.js"></script>', 'indep script'))


def apply_green_style(d, rel):
    """rc.10 (owner 25 Dec 2026, BL-311): draw the INDEPENDENT green maps in an approved slope-colour style. `rel` (courses.json
    "green_style") holds hNN.png and style.json, made by the platform's pipeline/greens/slope_style_greens.py. Only the slope pictures
    change, under the same names: each one must replace exactly the picture it was made from (replaces_sha256) at the same pixel
    size. indep.js (outlines, pin placement, statistics) and the CURRENT maps stay byte-identical. The page takes the legend and
    thresholds from green_style.js, so another course or style needs data only."""
    src = os.path.join(ROOT, rel); st = json.load(open(os.path.join(src, 'style.json'), encoding='utf-8'))
    t = rd(os.path.join(d, 'indep.js')); ind = json.JSONDecoder().raw_decode(t[t.index('=') + 1:])[0]
    sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest(); size = lambda p: open(p, 'rb').read(24)[16:24]
    new = {g['hole']: g for g in st['greens']}
    if sorted(new) != sorted(I['hole'] for I in ind):
        sys.exit('STOP: green style %s does not cover every independent green' % rel)
    for I in ind:
        g, old = new[I['hole']], os.path.join(d, I['img']); f = os.path.join(src, g['file'])
        if sha(old) != g['replaces_sha256'] or sha(f) != g['sha256'] or size(old) != size(f):
            sys.exit('STOP: green style %s, hole %d: not made from the published picture' % (rel, I['hole']))
        shutil.copy2(f, old)
    wr(os.path.join(d, 'green_style.js'), '/* slope-colour style of the INDEPENDENT green maps; generated by tools/make_multicourse.py */\n'
       'window.COURSE.green_style=' + json.dumps({'id': st['style']['id'], 'classes': [{k: c[k] for k in ('label', 'color')} for c in st['style']['classes']]},
                                                 ensure_ascii=False, separators=(',', ':')) + ';\n')
    p = os.path.join(d, 'index.html')
    wr(p, sub1(rd(p), '<script src="indep.js"></script>', '<script src="indep.js"></script>\n<script src="green_style.js"></script>', 'green style script'))


FALMOUTH_APP_FILES = ('index.html', 'caddie.js', 'flyover.js', 'geo.js', 'advisor.js')


def patch_v6_course(d, c, ver):
    """v6.3.0-rc.5 (owner 22 Dec 2026, BL-247): a course built with the standard pipeline (Falmouth Osprey, Talon) runs on the SAME
    course page as Pocasset (the master template): the published build's course data (course.js, holes/, img/) is kept byte for
    byte; its older page and scripts are replaced by this source tree's page and app scripts, with the course's own storage prefix
    (rounds already on the phone stay visible), name, analytics and hole list. The page takes course differences from the data."""
    for f in FALMOUTH_APP_FILES:
        os.remove(os.path.join(d, f))
    patch_pocasset(d, c, ver)
    p = os.path.join(d, 'caddie.js')
    wr(p, sub1(rd(p), "var PREFIX = 'pocasset_v6a:';", "var PREFIX = '%s';" % c['prefix'], 'storage prefix'))
    holes = course_data(d)['flyover_holes']
    p = os.path.join(d, 'advisor_config.js')
    wr(p, resub1(rd(p), r'holes: \[[0-9, ]+\],', 'holes: %s,' % json.dumps(sorted(holes)), 'advisor holes'))
    p = os.path.join(d, 'v6ui.js')
    wr(p, sub1(rd(p), "'AI Caddie · Pocasset · version '", "'AI Caddie · %s · version '" % c['short'], 'v6ui version line'))


def patch_falmouth(d, c, ver, data):
    p = os.path.join(d, 'index.html'); t = rd(p)
    t = sub1(t, '<html lang="en">', '<html lang="en" data-ver="%s">' % ver, 'data-ver')
    t = resub1(t, r'<title>[^<]*</title>',
               '<title>%s · AI Caddie</title>\n<link rel="apple-touch-icon" sizes="180x180" href="../icons/aic-icon-180.png">\n'
               '<link rel="icon" type="image/png" sizes="192x192" href="../icons/aic-icon-192.png">\n<link rel="manifest" href="../manifest.webmanifest">\n'
               '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="AI Caddie">\n<meta name="application-name" content="AI Caddie">' % c['name'], 'title/head')
    m = re.search(r'var ADV_RULES=(\{[^}]*\});', t)
    if not m:
        sys.exit('patch failed (ADV_RULES)')
    rules = m.group(1)
    cfg = ("<script>/* multi-course pilot: shared golfer profile, analytics and course integration */\n"
           "window.AICADDIE_COURSE=%s;window.AIC_COURSE=%s;\n"
           "window.AICADDIE_ANALYTICS={account:'ai-caddie',course:'%s',label:'%s',hosts:['scottamcintire.github.io']};\n"
           "window.ADVISOR_CONFIG={version:1,holes:(window.COURSE||{}).flyover_holes||[],clubs:[],preferences:{},hole_strategy:{},rules:%s};</script>\n"
           '<script src="../analytics.js?v=%s"></script>\n<script src="../v6profile.js?v=%s"></script>\n<script src="../aic-course.js?v=%s"></script>\n'
           % (js_str(c['profile_course']), js_str(c['page_cfg']), c['analytics'], c['name'], rules, ver, ver, ver))
    t = resub1(t, r'(<script src="course\.js\?v=[^"]*"></script>\n)', lambda mm: mm.group(1) + cfg, 'config block')
    # the golfer profile comes from the shared store (v6profile.js builds window.ADVISOR_CONFIG with this course's rules)
    t = resub1(t, r"function getProfile\(\)\{try\{var p=JSON\.parse\(localStorage\.getItem\(PROFILE_KEY\)", "function getProfile(){var G=window.AIC_GOLFERS;return G&&G.get?G.get():null}\nfunction oldGetProfile(){try{var p=JSON.parse(localStorage.getItem(PROFILE_KEY)", 'getProfile')
    t = sub1(t, "cfg=null;try{cfg=advisorConfig(p)}catch(e){cfg=null}", "cfg=null;try{cfg=p?window.ADVISOR_CONFIG||null:null}catch(e){cfg=null}", 'advisor config')
    # menu: My caddie, Send feedback, AI Caddie home (profile removal now lives in My caddie)
    t = sub1(t, "L.push(['unprof','Remove golfer profile from this phone'])", "0", 'menu unprof')
    t = sub1(t, "L.push(['home','Course page']);",
             "L.push(['caddie',getProfile()?'My caddie · '+escH(getProfile().golfer||'profile'):(window.AIC_GOLFERS&&AIC_GOLFERS.list().length?'Choose my caddie profile':'Set up my caddie (2–3 min)')]);"
             "L.push(['fb','Send feedback']);L.push(['home','⌂ AI Caddie home']);", 'menu items')
    t = sub1(t, "else if(m==='home')location.href='../';else if(m==='end')endRound()});",
             "else if(m==='home')location.href='../';else if(m==='end')endRound();"
             "else if(m==='caddie')location.href='../welcome.html'+(getProfile()?'#profile':'');else if(m==='fb')location.href='../welcome.html#feedback'});", 'menu actions')
    t = resub1(t, r"\$\('brandSub'\)\.textContent='[^']*'\+\(C\.app_version\|\|'\?'\);",
               "$('brandSub').textContent=%s+' · beta · course v'+(C.app_version||'?');" % js_str(c['short']), 'brand subtitle')
    t = sub1(t, 'Rounds are saved on this phone only, separately from the Pocasset apps.', 'Rounds are saved on this phone only. All your rounds: AI Caddie home › Round History.', 'history note')
    # v6.3 par 3s (sprint #14): same rule as the Pocasset source page (prototype/play_src/index.html par3View): Tee View on the
    # tee and until the golfer is 40 yd along the hole, then Approach (which still needs the Approach picture to cover the
    # golfer, else the wider picture is shown). Par 4/5 rules unchanged. The view button already skips Fairway (no mid picture).
    t = sub1(t, "function autoViewFor(n,c,cur){\n  if(PARS[n-1]===3)return 'tee';",
             "var PAR3_OFF_TEE_YD=40;\nfunction par3View(n,c,cur){var L=+yardsCard(n)||course.pathLengthYd(n),lim=L-PAR3_OFF_TEE_YD;if(!(L>0))return 'tee';\n"
             "  if(cur==='approach')return c<lim+AUTO_HYST_YD?'approach':'tee';if(cur==='tee')return c<lim-AUTO_HYST_YD?'approach':'tee';return c<lim?'approach':'tee'}\n"
             "function autoViewFor(n,c,cur){\n  if(PARS[n-1]===3)return par3View(n,c,cur);", 'par-3 view')
    if "profileMsg='Golfer profile saved on this phone.'" in t:   # the old Falmouth link import is handled by v6profile.js now
        t = sub1(t, "localStorage.setItem(PROFILE_KEY,JSON.stringify(p));profileMsg='Golfer profile saved on this phone.'", "profileMsg=''", 'old link import')
    wr(p, t)


def file_list(base, sub):
    out, total = [], 0
    for dp, dn, fn in os.walk(os.path.join(base, sub)):
        dn.sort()
        for f in sorted(fn):
            rel = os.path.relpath(os.path.join(dp, f), base).replace(os.sep, '/')
            out.append(rel); total += os.path.getsize(os.path.join(dp, f))
    return out, total


def digest(base, files):
    h = hashlib.sha256()
    for f in files:
        h.update(f.encode()); h.update(hashlib.sha256(open(os.path.join(base, f), 'rb').read()).digest())
    return h.hexdigest()[:12]


def notes_for(c, data, page):
    n, sc = [], data['scorecard']
    m = re.search(r'var N=(\{[^}]*\});', page or '')
    if m:
        N = json.loads(m.group(1))
        hs = sorted(int(k) for k in N)
        if hs:
            n.append('Fairways and bunkers on hole%s %s are mapped from aerial imagery (approximate, not surveyed)' % ('s' if len(hs) > 1 else '', ', '.join(map(str, hs))))
        tp = {json.load(open(os.path.join(ROOT, r)))['hole'] for r in c.get('tee_positions', [])}
        for k in sorted(N, key=int):
            if 'tee not mapped' in N[k]:
                n.append('Hole %s: tee positions are approximate (from aerial imagery), pending a course check' % k if int(k) in tp else 'Hole %s: tee not mapped' % k)
    prov = [k for k, v in (sc.get('display', {}).get('use') or {}).items() if v == 'provisional']
    if prov:
        n.append('Provisional yardages for %s tees' % ', '.join(prov))
    if 'UNVERIFIED' in (sc.get('status_note') or ''):
        n.append("Scorecard not yet checked against the club's own card")
    return n


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--version', required=True)
    ap.add_argument('--course', action='append', default=[], help='id=published build folder')
    ap.add_argument('--indep', action='append', default=[], help='id=published independent-green test build (e.g. gh-pages play-advisor-test-v5.18)')
    ap.add_argument('--cache-prefix', default='aic-mc-', help="cache-name prefix; a TEST folder on the same origin must use its own "
                    "(e.g. aic-mct-) so its service worker never removes the pilot's caches (same-origin caches are shared)")
    ap.add_argument('--analytics-prefix', default='aic-', help="GoatCounter name prefix (pilot link: 'pilot-', so its visits are counted apart from test builds)")
    ap.add_argument('--site-url', default='', help='public address of this folder; adds the link preview (title, text, picture) shown by Messages, Mail and WhatsApp')
    a = ap.parse_args()
    if not re.fullmatch(r'[a-z0-9-]+-', a.analytics_prefix):
        sys.exit('bad --analytics-prefix')
    CP = a.cache_prefix
    if not re.fullmatch(r'[a-z0-9-]+-', CP):
        sys.exit('bad --cache-prefix')
    src = dict(x.split('=', 1) for x in a.course)
    indep = dict(x.split('=', 1) for x in a.indep)
    reg = json.load(open(os.path.join(ROOT, 'multicourse', 'courses.json')))
    out, ver = a.out, a.version
    if os.path.exists(out):
        shutil.rmtree(out)
    os.makedirs(out)
    courses = []
    for c in reg['courses']:
        if c['id'] not in src:
            sys.exit('missing --course %s=...' % c['id'])
        d = os.path.join(out, c['folder'])
        shutil.copytree(src[c['id']], d)
        for rp in c.get('tee_positions', []):
            apply_tee_positions(d, rp)
        c['analytics'] = a.analytics_prefix + c['analytics'][len('aic-'):]
        data = course_data(d)
        page0 = rd(os.path.join(d, 'index.html'))
        c['page_cfg'] = {'id': c['id'], 'name': c['name'], 'short': c['short'], 'start': c['start'], 'prompt': c['family'] == 'v3-falmouth', 'analytics': c['family'] == 'v3-falmouth', 'exploreRound': c['family'] in ('v3-pocasset-v6', 'v6-course')}
        if c['family'] == 'v3-pocasset-v6':
            patch_pocasset(d, c, ver)
            if c['id'] in indep:
                add_independent_greens(d, indep[c['id']])
                if c.get('green_style'):
                    apply_green_style(d, c['green_style'])
        elif c['family'] == 'v6-course':
            patch_v6_course(d, c, ver)
        elif c['family'] == 'v3-falmouth':
            patch_falmouth(d, c, ver, data)
        else:
            sys.exit('unknown app family ' + c['family'])
        sc = data['scorecard']; par = sc['par']
        courses.append({'id': c['id'], 'name': c['name'], 'short': c['short'], 'club': c['club'], 'folder': c['folder'], 'prefix': c['prefix'],
                        'holes': len(par), 'par': par, 'par_total': sum(par), 'tees': list(sc['original']['tees'].keys()),
                        'beta': True, 'notes': notes_for(c, data, page0), 'data_version': c['data_version'], **({'featured': True} if c.get('featured') else {}), **({'pins': True} if data.get('greens') else {})})
        # the copied build must use the storage prefix the registry says (rounds already on the phone stay visible)
        if ("'%s'" % c['prefix']) not in rd(os.path.join(d, 'caddie.js')):
            sys.exit('storage prefix mismatch for ' + c['id'])
    # shared shell
    for f in ('aic-course.js',):
        shutil.copy2(os.path.join(SHELL, f), os.path.join(out, f))
    for f in ('v6profile.js', 'analytics.js'):
        shutil.copy2(os.path.join(ROOT, 'app', f), os.path.join(out, f))
    home = rd(os.path.join(SHELL, 'index.html')).replace('__VER__', ver).replace("'aic-mc-'", "'%s'" % CP)
    home = brand(home, '', '', ver)
    home = sub1(home, "course:'aic-home'", "course:'%shome'" % a.analytics_prefix, 'home analytics')
    if a.site_url:
        u = a.site_url.rstrip('/') + '/'
        shutil.copy2(os.path.join(SHELL, 'share.jpg'), os.path.join(out, 'share.jpg'))
        desc = 'Know the course. Plan your shot. Play smarter. Personalized club recommendations and course strategy built around your game.'
        home = sub1(home, '<title>AI Caddie</title>', '<title>AI Caddie</title>\n<meta name="description" content="%s">\n<meta property="og:type" content="website">\n<meta property="og:title" content="AI Caddie">\n'
                    '<meta property="og:description" content="%s">\n<meta property="og:url" content="%s">\n<meta property="og:image" content="%sshare.jpg">\n<meta property="og:image:width" content="1200">\n'
                    '<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">' % (desc, desc, u, u), 'link preview')
    wr(os.path.join(out, 'index.html'), home)
    w = rd(os.path.join(ROOT, 'prototype', 'play_src', 'welcome.html'))
    w = resub1(w, r'data-ver="[^"]*"', 'data-ver="%s"' % ver, 'welcome ver')
    w = sub1(w, '<meta name="theme-color" content="#0a1a30">',
             '<meta name="theme-color" content="#0a1a30">\n<link rel="apple-touch-icon" sizes="180x180" href="icons/aic-icon-180.png">\n'
             '<link rel="icon" type="image/png" sizes="192x192" href="icons/aic-icon-192.png">\n<link rel="manifest" href="manifest.webmanifest">\n'
             '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="AI Caddie">\n<meta name="application-name" content="AI Caddie">', 'welcome head')
    w = resub1(w, r"<script>window\.AIC_COURSE_INFO=\{[^}]*\};window\.AICADDIE_COURSE='[^']*';\nwindow\.AICADDIE_ANALYTICS=\{[^}]*\};</script>",
               "<script>window.AIC_COURSE_INFO={id:'ai-caddie',name:'',play:'index.html',guest:'Explore as a guest',back:'AI Caddie home'};window.AICADDIE_COURSE='home';\n"
               "window.AICADDIE_ANALYTICS={account:'ai-caddie',course:'%shome',label:'AI Caddie',hosts:['scottamcintire.github.io']};</script>" % a.analytics_prefix, 'welcome config')
    w = sub1(w, '<script src="analytics.js"></script>', '<script src="analytics.js?v=%s"></script>' % ver, 'welcome analytics')
    w = resub1(w, r'<script src="v6profile\.js\?v=[^"]*"></script>', '<script src="courses.js?v=%s"></script>\n<script src="v6profile.js?v=%s"></script>' % (ver, ver), 'welcome profile')
    w = brand(w, '', 'onb', ver)
    wr(os.path.join(out, 'welcome.html'), w)
    os.makedirs(os.path.join(out, 'icons'))
    # pilot.2: AI Caddie's own icon (multicourse/brand/icons, made by tools/make_brand_assets.js), no longer the Pocasset club buoy
    for s in ('180', '192', '512'):
        shutil.copy2(os.path.join(BRAND, 'icons', 'aic-icon-%s.png' % s), os.path.join(out, 'icons', 'aic-icon-%s.png' % s))
    os.makedirs(os.path.join(out, 'brand'))
    for f in sorted(os.listdir(BRAND)):
        if os.path.isfile(os.path.join(BRAND, f)):
            shutil.copy2(os.path.join(BRAND, f), os.path.join(out, 'brand', f))
    man = {'name': 'AI Caddie', 'short_name': 'AI Caddie', 'start_url': './', 'scope': './', 'display': 'standalone',
           'background_color': GROUND, 'theme_color': GROUND,
           'icons': [{'src': 'icons/aic-icon-%s.png' % s, 'sizes': '%sx%s' % (s, s), 'type': 'image/png'} for s in ('192', '512') if os.path.exists(os.path.join(out, 'icons', 'aic-icon-%s.png' % s))]}
    wr(os.path.join(out, 'manifest.webmanifest'), json.dumps(man, indent=1))
    wr(os.path.join(out, 'courses.js'), '/* AI Caddie multi-course pilot: course registry (generated by tools/make_multicourse.py from multicourse/courses.json and each course.js) */\n'
       'window.AIC_COURSES=' + json.dumps(courses, ensure_ascii=False) + ';\n')
    # offline file lists and cache names; the service worker never touches caches outside the 'aic-mc-' prefix
    off = {'version': ver, 'courses': {}}
    for c in courses:
        files, size = file_list(out, c['folder'])
        files = [c['folder'] + '/'] + files
        off['courses'][c['id']] = {'cache': '%s%s-%s' % (CP, c['id'], digest(out, files[1:])), 'files': files, 'bytes': size}
    shell = ['./', 'index.html', 'welcome.html', 'v6profile.js', 'analytics.js', 'aic-course.js', 'courses.js', 'manifest.webmanifest'] + \
            ['icons/' + f for f in sorted(os.listdir(os.path.join(out, 'icons')))] + ['brand/' + f for f in sorted(os.listdir(os.path.join(out, 'brand')))]
    wr(os.path.join(out, 'offline.js'), '/* generated */\nself.AIC_OFFLINE=' + json.dumps(off) + ';\n')
    shell.append('offline.js')
    off_shell = {'cache': CP + 'shell-' + digest(out, shell[1:]), 'files': shell}
    wr(os.path.join(out, 'offline.js'), '/* generated by tools/make_multicourse.py */\nself.AIC_OFFLINE=' + json.dumps(dict(off, shell=off_shell)) + ';\n')
    wr(os.path.join(out, 'sw.js'), rd(os.path.join(SHELL, 'sw.js')).replace('__VER__', ver).replace('__SHELL__', off_shell['cache']).replace("'aic-mc-shell-'", "'%sshell-'" % CP))
    print('NEXT (mandatory before publishing): platform tests/personalization/release_gate.sh on this build, then tools/check_gate.py', file=sys.stderr)
    print(json.dumps({'out': out, 'version': ver, 'shell_cache': off_shell['cache'],
                      'courses': {k: {'files': len(v['files']), 'MB': round(v['bytes'] / 1e6, 1), 'cache': v['cache']} for k, v in off['courses'].items()}}, indent=1))


if __name__ == '__main__':
    main()
