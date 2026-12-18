"""Import the 18 Pocasset independent LiDAR green maps (EXPERIMENTAL, platform R&D pipeline v0) into this repo for the
v5.17.0 green-comparison TEST app. Copies only; never renders, re-fits or changes a map (the maps come from the platform's
experiments/independent_pipeline_2026-12-14, run unchanged). Approved greens and slope_experimental are not touched.

usage: python3 -I tools/import_independent_greens.py <R&D asset dir: .../out/assets/pocasset> <V0_SHA256.txt> [<style dir>]

v5.17.1: with <style dir> (output of the platform's pipeline/greens/indep_greenkit_render.py: the same v0 data drawn by the
approved greenkit renderer in the CURRENT Slope view's style and palette) the map and confidence pictures are taken from there
(2x of the same 1x frame); otherwise the v0 pictures (green_map_2x.png, confidence_1x.png) are used as in v5.17.0.

Writes greens/independent_v0/: Pocasset_HoleNN_Indep_<W>x<H>.png (map, 2x), Pocasset_HoleNN_IndepConf_<W>x<H>.png
(confidence overlay, 1x) and independent_manifest.json: per hole the 1x pixel frame, the green outline in that frame
(OSM polygon of data/sources/pocaset-GEO.json in the asset's own frame, for the pin rule), stats, confidence and file
checksums. Each green_asset.json must match the R&D project's frozen hash list (V0_SHA256.txt) or the import stops.
"""
import hashlib, json, math, os, shutil, sys
import numpy as np
from pyproj import Transformer
from shapely.geometry import Polygon

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'greens', os.environ.get('INDEP_SET', 'independent_v0'))   # v5.18.0: INDEP_SET=independent_refined_c
GEO = os.path.join(ROOT, 'data', 'sources', 'pocaset-GEO.json')
LL2UTM = Transformer.from_crs('EPSG:4326', 'EPSG:6348', always_xy=True)
R_EARTH, DEG = 6371008.8, math.pi / 180   # same equirectangular hole frame as app/geo.js and the V2.3.1 pin model


def registration(n, outline_uv, fr):
    """Check only (nothing is moved): the approved pin model's outline, placed on the ground by its own origin/bearing,
    against the OSM outline in the independent frame; plus the affine from pin-model hole-frame metres to independent 1x px."""
    pm = json.load(open(os.path.join(ROOT, 'greens', 'hole%02d' % n, 'pin_model.json')))
    lon0, lat0 = pm['origin']; k = math.cos(lat0 * DEG); b = pm['bearing'] * DEG
    c = fr['centre_utm']; bb = math.radians(fr['play_bearing_deg']); bx, by = math.sin(bb), math.cos(bb)
    ox, oy = fr['origin_uv_m']; ppm = fr['px_per_m_1x']
    def to_px(Q):
        Q = np.asarray(Q, float); e = Q[:, 0] * math.cos(b) + Q[:, 1] * math.sin(b); nn = -Q[:, 0] * math.sin(b) + Q[:, 1] * math.cos(b)
        x, y = LL2UTM.transform(lon0 + e / (R_EARTH * k) / DEG, lat0 + nn / R_EARTH / DEG)
        u = (x - c[0]) * by - (y - c[1]) * bx; v = (x - c[0]) * bx + (y - c[1]) * by
        return np.c_[(u - ox) * ppm, (oy - v) * ppm]
    P = np.array(pm['points']); lo, hi = P.min(0) - 5, P.max(0) + 5
    gu, gv = np.meshgrid(np.linspace(lo[0], hi[0], 7), np.linspace(lo[1], hi[1], 7)); S = np.c_[gu.ravel(), gv.ravel()]
    X = np.c_[S, np.ones(len(S))]; T = to_px(S); M = np.linalg.lstsq(X, T, rcond=None)[0]
    a = Polygon(to_px(P)).buffer(0); o = np.array(outline_uv); bp = Polygon(np.c_[(o[:, 0] - ox) * ppm, (oy - o[:, 1]) * ppm]).buffer(0)
    return {'pinmodel_uv_to_px1x': [[round(float(v), 6) for v in row] for row in M.T], 'fit_resid_px': round(float(np.abs(X @ M - T).max()), 4),
            'iou_current_outline_vs_osm': round(a.intersection(bp).area / a.union(bp).area, 3),
            'centroid_offset_m': round(float(np.hypot(*(np.array(a.centroid.coords[0]) - np.array(bp.centroid.coords[0])))) / ppm, 2),
            'bearing_diff_deg': round((pm['bearing'] - fr['play_bearing_deg'] + 540) % 360 - 180, 2)}
# Desk check against a printed green book (platform experiments/pocasset_greenbook_check_2026-12-17/FINDINGS.md §2,
# commit 4cc26fc). Verdict words only; no book content. Neither source is ground truth.
BOOK = {1: 'agrees', 2: 'agrees', 3: 'agrees', 4: 'broadly', 5: 'agrees', 6: 'agrees', 7: 'agrees', 8: 'agrees', 9: 'agrees',
        10: 'partly', 11: 'agrees', 12: 'agrees', 13: 'agrees', 14: 'agrees', 15: 'broadly', 16: 'agrees', 17: 'agrees', 18: 'agrees'}
BOOK_NOTE = {8: 'outermost metre of the left edge differs', 9: 'front left differs', 4: 'gentle green; a narrow steep back edge is spread out by the 2 m fit',
             10: 'directions differ by 25-40° in parts of the front and right', 15: 'complex two-lobe green; steepness and outline differ',
             16: 'rotation less certain', 12: 'gentle back area differs', 17: 'gentle back area differs'}


def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def png_size(p):
    b = open(p, 'rb').read(24)
    return int.from_bytes(b[16:20], 'big'), int.from_bytes(b[20:24], 'big')


def main(src, shafile, style=None):
    SM = json.load(open(os.path.join(style, 'render_meta.json')))['holes'] if style else None
    ref = {}
    for line in open(shafile):
        h, _, path = line.strip().partition('  ')
        ref[path] = h
    geo = json.load(open(GEO))
    os.makedirs(OUT, exist_ok=True)
    holes = []
    for n in range(1, 19):
        d = os.path.join(src, 'h%02d' % n)
        aj = os.path.join(d, 'green_asset.json')
        if sha(aj) != ref.get('out/assets/pocasset/h%02d/green_asset.json' % n):
            sys.exit('STOP: hole %d green_asset.json does not match the frozen v0 hash list' % n)
        A = json.load(open(aj))
        assert A['course'] == 'pocasset' and A['hole'] == n and A['status'].startswith('EXPERIMENTAL')
        g1, g2 = A['image_1x'], A['image_2x']
        files = {}
        if SM:
            m = SM[str(n)]; assert m['frame_1x'] == [g1['width_px'], g1['height_px']], 'style render frame differs (hole %d)' % n
            W2, H2 = 2 * g1['width_px'], 2 * g1['height_px']
            if m.get('map_2x_frame') == 'v0':      # v5.18.0 Refined C: the 2x map is drawn on v0's own 2x grid (same size as v5.17.0)
                W2, H2 = g2['width_px'], g2['height_px']
            cf = os.path.join(style, 'h%02d_conf_1x.png' % n)        # confidence layer kept at 1x to limit the offline download
            from PIL import Image
            Image.open(os.path.join(style, m['files']['conf'])).resize((g1['width_px'], g1['height_px']), Image.LANCZOS).save(cf, optimize=True)
            srcs = (('map', os.path.join(style, m['files']['map']), W2, H2), ('confidence', cf, g1['width_px'], g1['height_px']))
        else:
            srcs = (('map', os.path.join(d, 'green_map_2x.png'), g2['width_px'], g2['height_px']),
                    ('confidence', os.path.join(d, 'confidence_1x.png'), g1['width_px'], g1['height_px']))
        for key, f, w, h in srcs:
            fn = os.path.basename(f)
            if png_size(f) != (w, h):
                sys.exit('STOP: hole %d %s size differs from its asset JSON' % (n, fn))
            name = 'Pocasset_Hole%02d_%s_%dx%d.png' % (n, 'Indep' if key == 'map' else 'IndepConf', w, h)
            shutil.copy2(f, os.path.join(OUT, name))
            files[key] = {'file': name, 'sha256': sha(os.path.join(OUT, name)), 'width_px': w, 'height_px': h}
        # green outline in the asset frame (u right, v toward the back of the green), metres; same polygon and frame as the R&D run
        c = A['frame']['centre_utm']; b = math.radians(A['frame']['play_bearing_deg'])
        bx, by = math.sin(b), math.cos(b); rx, ry = by, -bx
        gf = next(f for f in geo['features'] if f['properties']['layer'] == 'green' and f['properties']['holes'] == [n])
        ring = gf['geometry']['coordinates'][0]
        xs, ys = LL2UTM.transform([p[0] for p in ring], [p[1] for p in ring])
        outline = [[round((x - c[0]) * rx + (y - c[1]) * ry, 3), round((x - c[0]) * bx + (y - c[1]) * by, 3)] for x, y in zip(xs, ys)]
        S = A['stats']
        holes.append({'hole': n, 'files': files, 'asset_json_sha256': sha(aj),
                      'frame': {'px_per_m_1x': g1['px_per_m'], 'origin_uv_m': g1['origin_uv_m'], 'width_1x': g1['width_px'], 'height_1x': g1['height_px'],
                                'centre_utm': c, 'crs': A['frame']['crs'], 'play_bearing_deg': A['frame']['play_bearing_deg']},
                      'outline_uv_m': outline,
                      'stats': {k: S[k] for k in ('area_m2', 'median_slope_pct', 'p90_slope_pct', 'share_pct', 'tiers', 'high_share_pct',
                                                  'confidence_grade', 'low_conf_regions', 'displayed_markers')},
                      'registration_check': registration(n, outline, {'centre_utm': c, 'play_bearing_deg': A['frame']['play_bearing_deg'], 'origin_uv_m': g1['origin_uv_m'], 'px_per_m_1x': g1['px_per_m']}),
                      'book_check': BOOK[n], 'book_note': BOOK_NOTE.get(n, ''), 'dem': A['source']['dem']})
    man = {'schema': 'pocasset-v3/independent-greens@0-experimental', 'status': 'EXPERIMENTAL - UNVALIDATED - TEST APP ONLY',
           'source': {'repo': 'scottamcintire/ai-caddie-platform', 'pipeline': 'experiments/independent_pipeline_2026-12-14 (indep-gmap-0.1.0-experimental)',
                      'commit': '2475786', 'generator': 'indep-gmap-0.1.0-experimental', 'dem': 'USGS 3DEP OPR MA_CentralEastern_2021_B21, 0.5 m bare-earth DEM',
                      'outline': 'OSM green polygon (not surveyed)', 'commercial_maps_used': False,
                      'book_check': 'experiments/pocasset_greenbook_check_2026-12-17/FINDINGS.md (commit 4cc26fc), desk study'},
           'slope_thresholds_pct': [2.0, 4.0], 'colors': {'green': '#3fa45b', 'yellow': '#f0cf3f', 'red': '#de4a3c'}, 'holes': holes}
    if style and 'display_style' in json.load(open(os.path.join(style, 'render_meta.json'))):
        man['display_style'] = json.load(open(os.path.join(style, 'render_meta.json')))['display_style']; man['display_style']['render_meta'] = SM
        man['colors'] = man['display_style']['colors']
    elif style:
        man['display_style'] = {'renderer': 'greenkit (unchanged) via platform pipeline/greens/indep_greenkit_render.py', 'palette': 'C2, same as the CURRENT Slope view',
                                'classes_pct': [2.0, 3.0, 4.0], 'colors': ['#2f9a4c', '#ead86e', '#f08a22', '#d42f2a'], 'render_meta': SM}
    json.dump(man, open(os.path.join(OUT, 'independent_manifest.json'), 'w'), indent=1)
    print('imported 18 independent greens ->', OUT)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
