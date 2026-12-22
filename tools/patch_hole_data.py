#!/usr/bin/env python3
"""Refresh the map data inside already-built hole files from the committed hole packages, without re-rendering.

    python3 -I tools/patch_hole_data.py <built folder with holes/holeNN.js> 1 5 6 7 9 17 18

For each listed hole, replaces only the "hole" (hole.json) and "features" (features.geojson) records of
holes/holeNN.js with data/holes/holeNN/. The pictures ("views") and the terrain stay byte-identical, and the
green, playing line and frame must be unchanged (they position the approved pictures): the tool stops otherwise.
Used for hole-assignment corrections (source_corrections.json), which never move geometry (20 Dec 2026, BL-211).

A hole written N:view[,view] (e.g. 8:tee) also takes the re-rendered picture and projection of those views from
data/holes/holeNN/render/, for a feature that was added (surveyed Hole 8 bunker, 22 Dec 2026). The camera, picture size
and height model must be unchanged: the tool stops otherwise."""
import json, os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out, holes = sys.argv[1], [(int(x.split(':')[0]), [v for v in x.partition(':')[2].split(',') if v]) for x in sys.argv[2:]]
if not holes:
    sys.exit('usage: patch_hole_data.py <folder> <hole> [<hole> ...]')
key = lambda F, c: [json.dumps(f['geometry'], sort_keys=True) for f in F['features'] if f['properties']['class'] == c]
for n, redo in holes:
    p = os.path.join(out, 'holes', 'hole%02d.js' % n)
    t = open(p, encoding='utf-8').read()
    pre = 'window.PLAYHOLES=window.PLAYHOLES||{};PLAYHOLES[%d]=' % n
    if not t.startswith(pre):
        sys.exit('STOP: %s is not a built hole file' % p)
    D = json.loads(t[len(pre):].rstrip().rstrip(';'))
    d = os.path.join(ROOT, 'data', 'holes', 'hole%02d' % n)
    H, F = json.load(open(os.path.join(d, 'hole.json'))), json.load(open(os.path.join(d, 'features.geojson')))
    for c in ('green', 'centerline'):
        if key(F, c) != key(D['features'], c):
            sys.exit('STOP: hole %d %s geometry changed; the approved pictures would no longer fit' % (n, c))
    if H['frame'] != D['hole']['frame']:
        sys.exit('STOP: hole %d frame changed' % n)
    for v in redo:
        new = json.load(open(os.path.join(d, 'render', 'hole%02d_%s.json' % (n, v)))); old = D['views'][v]; src = os.path.join(d, 'render', new['image'])
        new['image'] = 'img/' + new['image']
        diff = [k for k in set(new) | set(old) if k != 'inputs_sha256' and new.get(k) != old.get(k)]
        if diff:
            sys.exit('STOP: hole %d %s view: %s changed (camera, size and height model must stay as approved)' % (n, v, ', '.join(diff)))
        D['views'][v] = new; shutil.copyfile(src, os.path.join(out, new['image']))
    D2 = {'hole': H, 'features': F, 'views': D['views'], 'terrain': D['terrain']}
    open(p, 'w', encoding='utf-8').write(pre + json.dumps(D2, separators=(',', ':')) + ';\n')
    print('hole %d: map data refreshed (%d features; %s; terrain unchanged)' % (n, len(F['features']), 'picture re-rendered: ' + ', '.join(redo) if redo else 'views unchanged'))
