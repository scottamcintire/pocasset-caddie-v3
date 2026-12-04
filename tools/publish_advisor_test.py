"""Build the separate Shot Advisor test copy (v5.8.0 test, 4 Dec 2026) from the DEPLOYED golden baseline.

  python3 -I tools/publish_advisor_test.py BASELINE_PLAY_DIR OUT_DIR

BASELINE_PLAY_DIR = play/ exactly as deployed at tag golden-baseline-v5.7.0 (e.g. `git archive golden-baseline-v5.7.0 play`).
OUT_DIR           = the new folder to publish as /play-advisor-test/ on gh-pages.

Only three files differ from the baseline: advisor.js and advisor_config.js (from app/) and index.html (from
prototype/play_src/). In the TEST copy only, the storage prefix in caddie.js is changed from "pocasset_v3:" to
"pocasset_v3_advtest:" so that testing never reads or writes the production rounds, scores, pins or preferences
(same site, same browser storage). Everything else is copied byte for byte. Changes nothing outside OUT_DIR."""
import os, shutil, sys, hashlib
base, out = sys.argv[1], sys.argv[2]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if os.path.exists(out): sys.exit('refusing: %s exists' % out)
shutil.copytree(base, out)
shutil.copy2(os.path.join(root, 'app', 'advisor.js'), os.path.join(out, 'advisor.js'))
shutil.copy2(os.path.join(root, 'app', 'advisor_config.js'), os.path.join(out, 'advisor_config.js'))
shutil.copy2(os.path.join(root, 'prototype', 'play_src', 'index.html'), os.path.join(out, 'index.html'))
p = os.path.join(out, 'caddie.js'); s = open(p, encoding='utf-8').read()
old, new = "var PREFIX = 'pocasset_v3:';", "var PREFIX = 'pocasset_v3_advtest:';   // TEST COPY ONLY: storage isolated from production"
assert s.count(old) == 1, 'storage prefix not found exactly once'
open(p, 'w', encoding='utf-8').write(s.replace(old, new))
h = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()
changed = sorted(os.path.relpath(os.path.join(d, f), out) for d, _, fs in os.walk(out) for f in fs
                 if not os.path.exists(os.path.join(base, os.path.relpath(os.path.join(d, f), out)))
                 or h(os.path.join(d, f)) != h(os.path.join(base, os.path.relpath(os.path.join(d, f), out))))
assert changed == ['advisor.js', 'advisor_config.js', 'caddie.js', 'index.html'], changed
print('advisor test built:', out, '| differs from baseline only in', ', '.join(changed))
