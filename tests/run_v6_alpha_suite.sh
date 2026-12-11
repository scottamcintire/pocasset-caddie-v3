#!/bin/sh
# v6.0.0-alpha.1 regression suite (v6-dev). Runs the v5.x suites against a v6 alpha folder.
# The v5 tests hard-wire the v5 storage prefix, analytics event names, cache prefix and header label; this script
# makes temporary copies (tests/zz_v6_*.js, git-ignored, deleted at the end) with only those names swapped:
#   pocasset_v3[_advtest]: -> pocasset_v6a:   pocasset-hole -> pocasset-v6a-hole   pcv3- -> pcv6-   label -> v6.0.0-alpha.1 · test
# Usage: PLAY_DIR=<published alpha folder> sh tests/run_v6_alpha_suite.sh     (NODE_PATH must reach playwright)
set -u
cd "$(dirname "$0")/.."
A=${PLAY_DIR:?set PLAY_DIR to the alpha folder}; S=/pocasset-caddie-v3/$(basename "$A")/
VER=${V6_VER:-6.0.0-alpha.1}; VRX=v$(echo "$VER" | sed 's/\./\\\\./g'); CT=${V6_CACHE:-alpha1}   # V6_VER=6.0.0-alpha.2 V6_CACHE=alpha2 for alpha.2
# alpha.2+ (V6_UI=1): the bottom tabs are removed, so clicks on #tFly/#tGreen/#tScore become __play.setTab() (same code path as the tabs);
# 'bar flush above the tab bar' becomes 'flush with the screen bottom'; Course information is opened from the Menu first
UI=''; [ "${V6_UI:-0}" = 1 ] && UI="s/\\([A-Za-z.]*pg\\)\\.click('#tFly')/\\1.evaluate(()=>__play.setTab('fly'))/g; s/\\([A-Za-z.]*pg\\)\\.click('#tGreen')/\\1.evaluate(()=>__play.setTab('green'))/g; s/\\([A-Za-z.]*pg\\)\\.click('#tScore')/\\1.evaluate(()=>__play.setTab('score'))/g; s/document.querySelector('.tabs').getBoundingClientRect()/({top:innerHeight})/g; s/T.pg.click('#infoBox summary');/T.pg.click('#holesBtn');await T.pg.click('#infoBox summary');/g; s/tabs=R('.tabs')/tabs={t:innerHeight}/g; s/T.pg.check('#gcSkip');/T.pg.check('#gcSkip');await T.pg.click('#menuClose');/g; s/T.pg.uncheck('#gcSkip');/T.pg.uncheck('#gcSkip');await T.pg.click('#menuClose');/g"
for t in test_advisor test_v59 test_v512 test_v511 test_v513 test_v5121 test_v510; do
  sed -e "s/pocasset_v3_advtest:/pocasset_v6a:/g; s/pocasset_v3:/pocasset_v6a:/g; s/pocasset-hole/pocasset-v6a-hole/g" \
      -e "s/course:'pocasset'/course:'pocasset-v6a'/g; s#/^Pocasset hole #/^Pocasset v6 alpha hole #" \
      -e "s/V3 test v5\\\\.16\\\\.0 · play the round/$VRX · test/g; s/V3 test v5\\\\.16\\\\.0/$VRX/g" \
      -e "s/'V3 test v'+VRE+' · play the round'/'v'+VRE+' · test'/; s#/v5\\\\.16\\\\.0/.test#/$VRX/.test#g; s#'\\^pcv3-'+CT#'^pcv6-'+CT#; s#\"pcv3-'+CT#\"pcv6-'+CT#g" \
      -e "${UI:-s/^\$//}" tests/$t.js > tests/zz_v6_$t.js
done
R=0; run(){ echo "== $*"; o=$("$@" 2>&1); echo "$o" | grep -E '^FAIL|ALL PASS|FAILED|"pass"'; echo "$o" | grep -qE '^ALL PASS|"pass":true' && ! echo "$o" | grep -qE '^FAIL' || R=1; }
TEST_LABEL=v$VER PLAY_DIR=$A run node tests/test_v516.js
PLAY_DIR=$A TEST_SCOPE=$S TEST_VER=$VER TEST_CACHE=$CT run node tests/zz_v6_test_v513.js
PLAY_DIR=$A TEST_SCOPE=$S run node tests/zz_v6_test_v5121.js
for t in test_advisor test_v59 test_v512 test_v511 test_v510; do run node tests/zz_v6_$t.js; done
run node tests/test_zoom.js      # serve prototype/play (the v6 build)
rm -f tests/zz_v6_*.js; git checkout -q -- prototype/screenshots_advisor prototype/screenshots_zoom 2>/dev/null; rm -f prototype/screenshots_v59_*_mid.png
exit $R
