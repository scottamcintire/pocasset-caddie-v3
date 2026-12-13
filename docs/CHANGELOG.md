# Changelog: Pocasset AI Caddie V3

All changes to the V3 project, newest first. V3 is separate from production: nothing here changes the live app (V2.3.1 at scottamcintire.github.io/pocasset_caddie), its repository, the archived V2.2.1, or the approved greens. Git tags mark preserved versions.

## 13 Dec 2026 — AI Caddie v6.1.1-pilot.4 (owner iPhone corrections, same /ai-caddie/ URL)

gh-pages 3e70aa3 (rollback rollback/pre-v6.1.1-pilot.4-pages). Root causes, fixes and tests: ai-caddie-platform docs/CHANGELOG.md.

## 13 Dec 2026 — AI Caddie multi-course pilot v6.1.0-pilot.3

New folder `gh-pages` `ai-caddie/` (f03ee4c; rollback `rollback/pre-v6.1-multicourse-pages` c098f2d): home screen, shared onboarding/profile, Falmouth Osprey + Talon + Pocasset, history, statistics, explore, offline. Built by `tools/make_multicourse.py` from the published builds; source `multicourse/`. Tests: `tests/test_multicourse.js` 63/63; Pocasset suites on the integrated page 249/249. `/pilot/` and production unchanged. Full record: ai-caddie-platform `docs/POCASSET_V6_PLAN.md` §12.

## v6.0.0-pilot.2 (13 Dec 2026): owner pilot feedback, same URL /pilot/ (production untouched)
- Profile not recognised after onboarding: a page restored by Safari's back/forward cache (or open in another tab) kept the old "set up" state; pages now reload when the active profile changed. Saves are read back; blocked storage is announced on the first screen and a failed save keeps the answers and offers a code. Private Browsing note (data lasts until the tab closes). Unfinished setup can be resumed.
- No double-tap zoom on onboarding controls (touch-action: manipulation, 16 px inputs); pinch zoom kept; no horizontal overflow (tested iPhone 13/SE, Pixel 7, iPad Mini, desktop).
- New questions: clubs you trust, clubs you struggle with (never both), most common miss (left/right/short/long/inconsistent/not sure, several allowed), Play safe/Balanced/Aggressive with explanations (Balanced default), favourite approach distance (or none). Estimates can be confirmed without changing them. Removed the fixed 150-yd question; Advanced Playing Preferences (carry/total, lay-up threshold, tight-lie chip club, partial wedges) under My caddie.
- Answers map onto existing engine inputs only (v6profile.js `derived`, `rulesFor`): swaps for trusted/struggle clubs; approach lay-up beyond the golfer's own reach with the favourite band; short/long miss shifts planned distance ~5%, inconsistent = range; left/right = wider side tolerance; strategy = reach tolerance and alternative margins.
- Tests: test_v6_pilot 37/37, new test_v6_profiles 12/12 (six golfer types, 108 positions), suite (V6_VER=6.0.0-pilot.2) all pass, isolation 8/8. gh-pages c098f2d; rollback `rollback/pre-v6-pilot.2-pages`.

## v6.0.0-pilot.1 (13 Dec 2026): golfer pilot candidate at /pilot/ (production untouched)
- Shared platform golfer store `aic_golfers_v1` (v6profile.js): several golfers per phone, auto-recognised active golfer, profile code/link to move to the Home Screen app or a new phone (imports never overwrite another golfer), alpha.3 profile migrated, Falmouth profile offered read-only. Tendencies/strategy adjust existing engine margins only.
- Onboarding (welcome.html, course-agnostic): name, optional ability/handicap, bag, distances with labelled estimates, favourites/avoid, usual miss, strategy, layup, chip club; edit any section; add golfer, sign out, delete; feedback via the phone's share sheet. First visit opens the welcome once.
- Analytics: onboarding name step, golfer switching, profile copy/import, daily first/return/profile visits (names only).
- Beta wording replaces prototype wording. Folder `/pilot/` (gh-pages 4ef3671), cache `pcv6-pilot1-`, storage `pocasset_v6a:` (alpha.3 rounds kept). alpha.3 retired (rollback `rollback/pre-v6-pilot-pages`).
- Tests: test_v6_pilot 22/22; suite (V6_SUFFIX=beta V6_VER=6.0.0-pilot.1 V6_CACHE=pilot1) v516 18, v513 22, v5121 25, advisor 132, v59 37, v512 19, v511 22, v510 21, analytics 6, zoom 202; isolation 8/8; retirement 9/9.

## Test-folder retirement (12 Dec 2026, owner approval; production untouched)
- gh-pages 2325713: v6 alpha.1/alpha.2 and v5.10–v5.16 test folders replaced by a retired page (+ a worker that deletes only that folder's own caches and unregisters). alpha.3 is the sole v6 development version. Rollback `rollback/pre-test-folder-retirement-pages` (68b5e47), `rollback/v6.0.0-alpha.1-src`, `rollback/v6.0.0-alpha.2-src`.
- New `tools/retire_test_folder.py`, `tests/test_retire_test_folders.js` (BEFORE_DIR/AFTER_DIR) 9/9.

## v6.0.0-alpha.3 PROTOTYPE: private profile, shared advisor, feature analytics (12 Dec 2026, branch v6-dev; production untouched)
- BL-141: public `app/advisor_config.js` now holds Shot Advisor RULES only (clubs/preferences/hole_strategy empty); golfer distances come only from the private golfer-profile@1 (`aic_profile_v6a`, link import `#aicp=`). `v6profile.js` adds `course_strategy[<course>]` (exclude_clubs, per-hole rules) and wedge-name normalisation (`48°` → `48° Wedge`); with the owner profile the resulting config equals v5.16.0's clubs and preferences.
- Guests with no profile see "Club advice: set up my caddie" (Menu/header) → welcome.html. welcome.html adds the 6-digit email code box (prototype only; no real auth).
- BL-146: `analytics.js` adds a fixed feature-event catalogue (`A.event`), counted as `<course>-<event>`; no personal data, no coordinates. `v6ui.js` wires views, advisor, slope, sim, GPS, round start/finish, scorecard, pin sheet, script errors.
- Tests (owner profile seeded into a /tmp copy via V6_PROFILE; never published): test_v516 18/18, test_v513 22/22, test_v5121 25/25, test_advisor 132/132, test_v59 37/37, test_v512 19/19, test_v511 22/22, test_v510 21/21, test_v6_analytics 6/6, test_zoom 202 checks; test_v6_isolation 16/16 (production + alpha, alpha2, alpha3). Adapter: v6 feature events are not hole hits; `aic_profile_v6a` is the one allowed key outside `pocasset_v6a:`.
- Published `/play-advisor-v6-alpha3/` (gh-pages 68b5e47), cache `pcv6-alpha3-`. Not changed: production `play-advisor-test/`, alpha/alpha2 folders, all rollback refs.

## v6.0.0-alpha.2 PROTOTYPE: simplified playing interface + onboarding (11 Dec 2026, branch v6-dev; production untouched)
- `app/v6ui.js`: layout layer (remove the script tag to get the v5.16.0 layout): no bottom FLYOVER/GREEN/SCORE bar; header Score button (one tap; "Close score ✕"); Green via the view button; title/version and Course information in the Menu ("Holes" renamed Menu, adds My caddie profile). Engine, GPS, views, advisor, greens and scoring code unchanged.
- `app/v6profile.js`: golfer profile `ai-caddie-platform/golfer-profile@1` (Falmouth format and mapping) from `aic_profile_v6a` → ADVISOR_CONFIG; Falmouth `#aicp=` link import. No profile = built-in settings.
- `prototype/play_src/welcome.html`: welcome (guest / set up / sign in), simulated email-link and Google sign-in, bag, distances (driver-based suggestions in amber until confirmed), playing style, profile editing (`#profile`).
- `tools/build_play.py` copies the v6 files; `tools/make_sw.py` keeps one offline copy per page (index, welcome).
- Published `play-advisor-v6-alpha2/` (gh-pages 03d87dd; Pages deployment succeeded). Cache `pcv6-alpha2-`; storage `pocasset_v6a:` + `aic_profile_v6a`.
- Tests: `V6_UI=1 V6_VER=6.0.0-alpha.2 V6_CACHE=alpha2 PLAY_DIR=<folder> sh tests/run_v6_alpha_suite.sh` — test_v516 18/18, test_v513 22/22, test_v5121 25/25, test_advisor 132/132, test_v59 37/37, test_v512 19/19, test_v511 22/22, test_v510 21/21, test_zoom 202 checks (layout checks adapted: tab clicks → setTab, bar flush with screen bottom, Course information via Menu). New `tests/test_v6_isolation.js` (SITE_DIR=<gh-pages checkout>) 12/12.

## v6.0.0-alpha.1 TEST: v6 development baseline (11 Dec 2026, branch v6-dev; production untouched)
- Branch `v6-dev` from `baseline/v5.16.0-approved-src` (9b0032a). Behaviour identical to v5.16.0. Changes: header "v6.0.0-alpha.1 · test" (fits iPhone SE on one line); `app/caddie.js` storage prefix `pocasset_v6a:` (never reads or writes production `pocasset_v3_advtest:` or /play/ `pocasset_v3:`); analytics course `pocasset-v6a` (same GoatCounter account `ai-caddie`).
- Published `play-advisor-v6-alpha/` (gh-pages 2e01e09, only that folder added; Home Screen "Pocasset v6 Alpha"; `sw.js` by tools/make_sw.py, cache prefix renamed `pcv6-alpha1-`).
- Tests: `tests/run_v6_alpha_suite.sh` (v5.x suites with the v6 names swapped): test_v516 18/18, test_v513 22/22, test_v5121 25/25, test_advisor 132/132, test_v59 37/37, test_v512 19/19, test_v511 22/22, test_v510 21/21, test_zoom 202 checks pass. `test_v516` takes `TEST_LABEL`.
- Plan, audits and roadmap: ai-caddie-platform `docs/POCASSET_V6_PLAN.md`.

## v5.16.0 PRODUCTION: promoted to /play-advisor-test/ (owner approval, 10 Dec 2026)
- Owner tested v5.16.0 and approved it for production; chose the daily-use address /play-advisor-test/ (decision card, 10 Dec). v5.16.0 is the new **protected approved baseline**; v5.9.0 is retired from daily use and kept as a rollback.
- Published: gh-pages **03963b9** (only `play-advisor-test/` changed). Files = `play-advisor-test-v5.16/` except the app name "Pocasset Caddie" (as v5.9.0 had, so the Home Screen app keeps its name) and its own offline cache `pcv3-prod-v5160-*` (a separate prefix, so the production and test service workers never delete each other's caches). Storage prefix unchanged (`pocasset_v3_advtest:`), so rounds, scores, pins, tee, clubs/advisor settings, green view and the analytics exclusion carry over from v5.9.0.
- Checks on the production folder (cloud, Chromium iPhone 13 emulation): analytics test_v5121 25/25 (account ai-caddie, one view per open at /pocasset-caddie-v3/play-advisor-test/, hole events, owner exclusion via #gc-exclude and the in-app switch), test_v513 22/22 (Slope default, Elevation, choice remembered, offline service worker scoped to the folder; `TEST_SCOPE`/`TEST_CACHE`), test_v516 18/18 (automatic Tee/Fairway/Approach, next-view button, Green never automatic). Earlier on the same code: test_v59 37, test_v510 21, test_v511 22, test_v512 19, test_zoom 202, test_advisor 132, test_tools 5. Not checkable from the cloud: a real iPhone, on-course GPS, live GoatCounter dashboard counts (github.io is not reachable from here).
- Rollback: v5.9.0 frozen as `baseline/v5.9.0-approved-pages` 338d0f9 / `-src` 244e2ce (verified identical to the folder before promotion); pre-promotion site `rollback/pre-v5.16.0-production-pages` 5ff1227. To roll back, copy `play-advisor-test/` from 338d0f9 to gh-pages. New frozen refs: `baseline/v5.16.0-approved-src` / `-pages`.
- Tests made re-targetable: test_v5121 and test_v513 accept PLAY_DIR and TEST_SCOPE (test_v513 also TEST_CACHE).

## v5.16.0 test: button names the next view; Mid-Hole is called Fairway (test release, 10 Dec 2026)
Built on v5.15.0 (branch `v5.15-test` 36343f3). New path /play-advisor-test-v5.16/ (v5.9.0 to v5.15.0 untouched). Published 10 Dec at the owner's request: gh-pages 5ff1227 (only the new folder added). Not approved for daily use; no production promotion.
- **Owner (10 Dec):** the view button between Prev and Next names the view the next tap opens: Tee View → "Fairway", Fairway → "Approach", Approach → "Green", Green (and Score) → "Tee". Replaces the v5.14.0 "view on screen" label; cycle unchanged.
- **Mid-Hole → Fairway** on screen (button label and aria-label; no other on-screen text used the name). Code names unchanged (`S.mid`, `midBox`).
- **Sync kept:** the label is still written last in every render, so an automatic switch (simulation or live GPS) updates it at once. Green opens only by tapping (no code path opens it automatically; tested).
- **Unchanged:** thresholds (300/200 yd), 10 yd live-GPS hold, manual choice, zoom levels, Fairway framing, slope/elevation maps, analytics, scoring, startup default.
- Tests (cloud, Chromium iPhone 13 emulation, simulated geolocation): **new test_v516 18/18** (test_v515's 16 checks with the next-view labels, plus Green never opens automatically on Holes 1/3/5 simulated and live, and no "Mid-Hole" in text, aria-labels or titles); also 18/18 and test_v513 (`TEST_VER=5.16.0`) 22/22 against the published folder. test_v5121 25/25, test_v512 19/19, test_v511 22/22, test_v510 21/21, test_v59 37/37, test_zoom 202/202, test_advisor 132/132, test_tools 5/5. Label/version checks updated in test_v59 (5f, 12, 12b, 14), test_v510 (A), test_v511 (1c), test_v512 (3), test_v5121 (1b). test_v514/test_v515 superseded (their labels are v5.14/v5.15's; they still describe those folders).
- Rollback checkpoint: `rollback/v5.15.0-src` (36343f3) / `rollback/v5.15.0-pages` (2dc6934). Rollback of v5.16.0: delete `play-advisor-test-v5.16/`.

## v5.15.0 test: automatic Mid-Hole (owner thresholds), test release, 10 Dec 2026
Built on v5.14.0 (branch `v5.14-test` 1eba63d). New path /play-advisor-test-v5.15/ (v5.9.0 to v5.14.0 untouched). Published 10 Dec at the owner's request: gh-pages 2dc6934 (Pages deployment succeeded; only the new folder added). Not approved for daily use; no production promotion.
- **Automatic view (owner, 10 Dec):** centre yardage over 300 = Tee View, 200 to 300 = Mid-Hole, under 200 = Approach (was: over 200 Tee View, otherwise Approach; Mid-Hole manual only). Par 3s stay in Tee View (unchanged; their approach zoom by edge distance still applies). One function `autoViewFor` for simulated and live positions.
- **No flipping on GPS jitter:** live GPS keeps the showing view until the golfer is 10 yd past a boundary (Tee View holds to 290, Mid-Hole holds to 310 and to 190, Approach holds to 210). Simulated taps switch exactly at 300 and 200.
- **Kept:** v5.14.0 button sync (button = view on screen), manual choice holds for the hole, new hole opens in Tee View until the player moves, startup default, zoom curve, ZOOM_STEP, Mid-Hole framing (215 yd, 2.2x, 100 yd), slope/elevation maps, analytics, storage.
- **Known limitation (framing unchanged, owner decision needed):** the Mid-Hole frame starts at 215 yd (Falmouth method), so between about 250 and 300 yd the golfer's dot is outside the frame on 9 of 14 par 4/5 holes; and just under 200 yd the Approach camera (about 110 yd out) is ahead of the golfer, so no dot (as since v5.2.0).
- Tests (cloud, Chromium iPhone 13 emulation, simulated geolocation): **new test_v515 16/16** (bands on all 18 holes forward and backward, simulated and live; par 5 Hole 1, par 4 Hole 5, par 3 Hole 3 sequences; taps on the picture; manual cycle and hold; next hole; jitter at 300 and 200; exact simulated thresholds; constants unchanged); also 16/16 and test_v513 (`TEST_VER=5.15.0`) 22/22 against the published folder. test_v5121 25/25, test_v512 19/19, test_v511 22/22, test_v510 21/21, test_v59 37/37, test_zoom 202/202, test_advisor 132/132. test_v514 is superseded (its rule is v5.14.0's; still passes on the v5.14 folder). Version checks updated in test_v59 (5f), test_v511 (1c), test_v5121 (1b).
- Rollback checkpoint: `rollback/v5.14.0-src` (1eba63d) / `rollback/v5.14.0-pages` (dcd1960). Rollback of v5.15.0: delete `play-advisor-test-v5.15/`.

## v5.14.0 test: view button always names the view on screen (Tee/Mid-Hole/Approach sync fix, test release, 10 Dec 2026)
Built on v5.13.0 (branch `v5.13-test` 88f8acb). New path /play-advisor-test-v5.14/ (v5.9.0 to v5.13.0 untouched). Published 10 Dec with owner approval: gh-pages dcd1960 (only the new folder added). Not approved for daily use; no production promotion.
- **Owner report (10 Dec):** with a simulated position, tapping along the fairway changed the picture but the button above it kept saying "Mid".
- **Root cause:** `renderHeader` wrote the button label **before** `renderFly` made the automatic Tee/Approach choice, so the label described the previous position: it lagged one step at every automatic switch (forward and backward, simulated and live alike). Reproduced on v5.13.0 (Hole 5: at 199 yd the picture was Approach while the button still read "Mid-Hole ↻"; back at 249 yd Tee View with "Green ↻"). Also, the label named the **next** view, so in Tee View it always read "Mid-Hole".
- **Fix:** `resolveView` is now the only code that makes the automatic choice (rule unchanged: new hole stays Tee View until the player moves; then par 3 or more than 200 yd to the centre = Tee View, otherwise Approach; a manual choice holds for the hole); `syncViewButton` runs last in `render`, after every view change. The label now names the view **on screen** (Tee View, Mid-Hole, Approach, Green, Score) per the owner's requirement; the tap cycle is unchanged (Tee → Mid-Hole → Approach → Green → Tee). aria-label says the current view and the next one.
- **Unchanged:** zoom curve (`PFly.zoomFor`), ZOOM_STEP, the 200 yd switch, Mid-Hole framing constants (215 yd, 2.2x, 100 yd), approach edge zoom, heat maps/slope maps, startup default (v5.12.0), GPS engine, advisor, analytics, storage, images.
- Tests (cloud, Chromium iPhone 13 emulation, simulated geolocation): **new test_v514 11/11** (500 simulated positions on 18 holes forward and backward; real taps on the picture across the switch both ways; manual cycle; manual Mid-Hole held while moving; Score tab; next hole resets; 500 live-GPS fixes on 18 holes forward and backward; simulated = live on Hole 9; constants unchanged). On v5.13.0 the same test fails 9/11, as expected. test_v513 22/22 (with `TEST_VER=5.14.0` against the v5.14 folder, and unchanged against the v5.13 folder), test_v5121 25/25, test_v512 19/19, test_v511 22/22, test_v510 21/21, test_v59 37/37, test_zoom 202/202, test_advisor 132/132, test_tools 5/5. Label/version checks updated in test_v59 (12, 12b, 14, 5f), test_v510 (A), test_v511 (1c), test_v512 (3), test_v5121 (1b). test_scorecard/test_play not run (need the V2.3.1 clone; scorecard code unchanged).
- Rollback checkpoint before editing: `rollback/v5.13.0-src` (88f8acb) / `rollback/v5.13.0-pages` (532cb10). Rollback of v5.14.0: delete `play-advisor-test-v5.14/`.

## v5.13.0 test: Slope | Elevation green maps (experimental slope severity, BL-096) and offline cache (test release, 9 Dec 2026)
Built on v5.12.1 (branch `v5.12-test` d60aa86). New path /play-advisor-test-v5.13/ (v5.9.0, v5.10.0, v5.11.0, v5.12.1 untouched). Not approved; no production promotion.
- **Green tab:** two-option toggle Slope | Elevation above the green; **Slope is the default**; the choice is saved in V3 storage (`green_view`) and kept across holes, tabs and reloads (the v5.12.0 startup default is unchanged). Legend under the green for the active view: slope thresholds (under 2 % green, 2–3 % yellow, 3–4 % orange, 4 % and over red) with "derived from contour and lidar data, not surveyed", plus "Lower confidence on this green" on Holes 2, 4, 6, 10, 15; elevation low → high, relative within the green. Course information & data accuracy: slope limits added (about 1 m resolution, threshold pixels, estimated edges, lower-confidence greens).
- **Images:** `greens/slope_experimental/` (18 PNG, 29.3 MB, byte-for-byte from the platform experiment, manifest with checksums and sources). Same pixel size and alpha mask as each approved master, so `green.js` (pin math, rotation, flag) is unchanged; only the image URL differs. Approved masters, `course.js` and the elevation images unchanged.
- **Offline:** `sw.js` in the folder (scope = the folder; cache `pcv3-v5130-*`; precache of all 109 files, 71.8 MB; navigations network-first, files cache-first; cross-origin requests such as GoatCounter not touched). New `tools/make_sw.py`.
- Tests (cloud, Chromium iPhone emulation): **new test_v513 22/22** (also 22/22 against the published folder). test_v5121 25/25, test_v512 19/19, test_v511 22/22, test_v510 21/21, test_v59 37/37, test_advisor 132/132, test_zoom 202/202, test_tools 5/5, test_scorecard PASS. Version checks in test_v59/test_v511/test_v5121 updated to v5.13.0. Pre-existing: test_play 11 pass/2 fail (C2, D1) then stale click (BL-098; D1 must pick Elevation once repaired), test_minimal stale, pin-sheet tests need private PDFs.
- Source `v5.13-test` e1d3e4c; published gh-pages 532cb10. Rollback: delete `play-advisor-test-v5.13/`; v5.12.1 frozen as `rollback/v5.12.1-src` d60aa86 / `rollback/v5.12.1-pages` e254d4e.

## v5.12.1 test: GoatCounter visitor analytics (analytics-only update, 9 Dec 2026)
Published 9 Dec at gh-pages e254d4e (source 32127ef, account `ai-caddie`, dashboard https://ai-caddie.goatcounter.com). test_v5121 25/25 after setting the account (new check: shipped config).
Built on v5.12.0 (branch `v5.12-test` 860e0a1). Same path and URL /play-advisor-test-v5.12/ (owner explicitly authorised updating it in place, 9 Dec). Not approved for production; v5.9.0, v5.10.0, v5.11.0, `/play/`, V2.3.1 untouched.
- **What is counted:** one GoatCounter page view per app open (path `/pocasset-caddie-v3/play-advisor-test-v5.12/`, title "Pocasset AI Caddie") and one custom event per **manual** hole change (Prev, Next, scorecard hole selector) named `pocasset-hole-NN` (hole number only). Never counted: GPS updates and GPS auto-hole, zoom, view or tab changes, redraws, re-selecting the current hole, reloads (a reload is a new open).
- **Never sent:** GPS, scores, profiles, names, emails, identifiers. GoatCounter's own fields only (path, title, referrer, screen size, bot flag, query, nonce); no cookies.
- **Code:** new `app/analytics.js` (byte-identical copy of the platform module `engine/modules/analytics/analytics.js`), copied by `tools/build_play.py`; `prototype/play_src/index.html`: config line `window.AICADDIE_ANALYTICS={account:'',course:'pocasset',label:'Pocasset',hosts:['scottamcintire.github.io']}` (empty account = analytics off), `goHole` calls `gcHole(n)` only when manual and the hole differs, privacy paragraph and "Don't count visits from this device" switch in "Course information & data accuracy", version v5.12.1. Engine, GPS, geometry, data, images, storage prefix unchanged.
- **Fail-safe:** GoatCounter `count.v5.js` (SRI sha384) is injected only after the page `load` event, async; skipped when no account, host not listed (localhost, file:, previews), `navigator.webdriver` (automated tests), offline, or the owner flag. Blocked, altered (SRI), unreachable or offline = analytics off, app unchanged. If a content blocker blocks `analytics.js` itself, the app and the switch still work.
- **Owner exclusion:** GoatCounter's own flag `localStorage skipgc=t`. Set by opening the URL with `#gc-exclude` (or GoatCounter's `#toggle-goatcounter`; `#gc-include` undoes) or with the in-app switch. Safari and the iPhone Home Screen app keep separate storage, so set it once in each. The flag is per origin (`scottamcintire.github.io`), so it also covers any later course app on that host.
- **Tests (cloud, Chromium iPhone 13 emulation, GoatCounter script from an unmodified fixture, endpoint intercepted):** new **test_v5121 24/24** (no account = nothing loaded; one view per open; standard fields only; events for Next/Next/Prev/selector only; GPS fixes, views, zoom, tabs, taps send nothing; reload; saved data byte-identical; `#gc-exclude` on fresh open and on an open page, `#toggle-goatcounter`, switch on/off persists; webdriver and localhost not counted; script blocked, SRI mismatch, endpoint down, offline, analytics.js blocked: app normal, no page errors). test_v512 19/19, test_v511 22/22, test_v510 21/21, test_v59 37/37, test_advisor 132/132, test_zoom 202/202, test_tools 5/5. Version checks in test_v511/test_v59 updated to v5.12.1 (test_v59 crashed on the old check: its failure message had no detail argument).
- **Not tested here:** real iPhone Safari / Home Screen and a live hit in the GoatCounter dashboard (the cloud shell cannot reach gc.zgo.at or github.io). Pre-existing, unchanged: test_play (stale), test_minimal (stale), pin-sheet tests need the owner's private PDFs.
- Rollback: `rollback/v5.12.0-src` 860e0a1 and `rollback/v5.12.0-pages` efc82f0 (created before editing): restore `play-advisor-test-v5.12/` from `rollback/v5.12.0-pages`.

## v5.12.0 test: startup default configuration on every load / reload (test release, 9 Dec 2026)
Built on the v5.11.0 candidate (branch `v5.11-test` fd396ba). Path: /play-advisor-test-v5.12/ (v5.9.0, v5.10.0, v5.11.0 untouched). Not approved; no production promotion.
Owner requirement (9 Dec 2026), applied on every initial load and reload, all 18 holes:
1. Live GPS OFF (unchanged v5.9.0 rule), **Simulation ON**, selected tee **Green**, simulated player at the **Green tee box of the current hole**, **Move Me**, **Tee View** (FLYOVER tab, Mid-Hole/Approach/zoom reset).
2. Yardages, hazards (tee-box limit 250 yd) and the advisor bar are calculated at once from that position (advisor follows the golfer's existing ON/OFF switch, default ON).
3. Tapping **GPS OFF** ends Simulation (position cleared, Target mode) and starts live GPS acquisition (existing handler). The header says SIMULATED and the GPS button stays gray "GPS OFF" while simulated; a simulated position is never shown as a GPS fix.
4. Round, current hole, scores, putts, pins, pin sheet, history, advisor settings and other preferences are kept. The only stored change is the selected tee: round and preference tee become Green (scores unchanged).
5. Green tee unmapped (Holes 6 and 10): existing documented fallback, the start of the mapped playing line with the warning "Green tee not mapped on Hole N …". No coordinate invented.
6. New round: the simulated start follows the tee confirmed in the Start-round dialog.
- Code: `prototype/play_src/index.html` only (`startupDefaults()`, tee-dialog line, test hook `mappedTee`); build copy refreshed (`prototype/play/advisor*.js` now equal `app/`, byte-identical to the deployed v5.11 folder). Engine, GPS, geometry, data, images, storage prefix (`pocasset_v3_advtest:`) unchanged.
- Storage is shared with the other test paths (same prefix as v5.9.0–v5.11.0), so opening v5.12.0 sets the shared round's tee to Green, which v5.9.0 then also shows (tee dialog changes it back; scores unaffected).
- Tests (cloud, Chromium iPhone emulation, simulated GPS): **new test_v512 19/19** (first load; mid-round reload from Blue tee, Hole 7, scores, today's pin, history, live GPS ON, Approach; reload from Green/Score/Mid-Hole; GPS OFF tap → acquisition, first fix is the GPS position; reload on all 18 holes). test_v511 22/22, test_v510 21/21, test_v59 37/37, test_zoom 202/202, **test_advisor 132/132** (new check: bar shown at startup; the "no bar without a position" check kept, now after GPS OFF), test_tools 5/5, test_scorecard PASS. Version checks in test_v511/test_v59 updated to v5.12.0.
- **Pre-existing, unchanged:** test_play 11 pass / 2 fail (C2, D1 stale green-tab navigation) then the stale `#sPlus` timeout (same as v5.11.0); its later "Blue at start / Gold mid-round persist across reloads" checks are not reached and are superseded by this owner requirement. test_minimal stale at `#teeGo`; pin-sheet tests need the owner's private PDFs (not run). The 4 test_advisor failures recorded for v5.11.0 did not occur in this run with the freshly built engine copy.
- Rollback: delete `play-advisor-test-v5.12/` from gh-pages (site commit efc82f0, previous a2795e5). v5.11.0 frozen as `rollback/v5.11.0-src` fd396ba / `rollback/v5.11.0-pages` a2795e5.

## v5.11.0 test: simpler playing screen and Mid-Hole framing from the owner's iPhone test (test release, 9 Dec 2026)
Built on the v5.10.0 candidate (branch `v5.10-test` b2f4c6d). Path: /play-advisor-test-v5.11/ (v5.9.0 and v5.10.0 untouched). Not approved; no production promotion.
1. **Scorecard label.** Header now reads "● Green tee · 469 yd ▾" (no "SCORECARD · PROVISIONAL"/"PUBLISHED"). Why it was provisional: Green and Blue use the owner's newer yardages (16 Nov 2026), which no club-issued card confirms. Checked 9 Dec against the GolfPass scorecard page: it matches the app's *original* (published) card on all six tees except Silver Hole 2 (GolfPass 281, app 265; Silver total 4,570 vs 4,554), and it does **not** confirm the newer Green values (Hole 8 366 vs card 375, Hole 15 132 vs 152) or Blue. No yardage, tee or coordinate changed. The status, the differing holes and the source are in a new collapsed **Course information & data accuracy** section (with the existing data notes); the tee dialog and Score tab keep their provisional labels.
2. **Mid-Hole framing.** Reuses the Falmouth Osprey mid-range framing (platform BL-057: `frameBox` + `midRelVert`) on the existing Tee picture instead of the v5.9.0 fixed 1.6x box pinned to the green: the frame is fitted to the playing line from the golfer (or 215 yd, Falmouth's mid-camera distance) to the green, the whole green, and the outline of the hazards ahead that the map labels (within 40 m of the line). Bottom margin = the part of the picture the advisor bar and tab bar cover on that phone. Zoom up to 2.2x. Farther than 215 yd, a hazard carried within 100 yd (Hole 8/10 tee ponds) is left to Tee View. Approach zoom, registration (same box for image and overlay), markers, labels, green heat maps unchanged. No imagery or renderer added.
3. **Hazards.** Map annotations unchanged (250/200/125/50 yd limits, front and carry). The table is in a collapsed "Hazard yardages (N) · UNVERIFIED" section; the per-row UNVERIFIED badges and the long header are replaced by one summary badge and one accuracy note. Hazard calculation, geometry and advisor input unchanged.
4. **Simulation messages.** No status line for an ordinary simulated position or a Move Me tap (header already says SIMULATED). Kept: "<tee> tee not mapped on Hole N: simulated start is the beginning of the playing line, not a tee." and the tee notes under the shortcuts. Heading "Simulate a position". Controls, Move Me, shortcuts and Simulation across holes (v5.10.0) unchanged.
- Code: `prototype/play_src/index.html` only (plus `prototype/play/index.html` build copy). `app/*.js` (advisor engine, GPS, zoom, geometry), images, course data, storage prefix (`pocasset_v3_advtest:`) unchanged.
- Tests (cloud, Chromium iPhone emulation, simulated GPS): **new test_v511 22/22** (header text; info lists Holes 8/15; all six tees' yardages unchanged; hazard section collapsed, one badge, rows = filtered calculation, thresholds 250/200/125/50; no simulation message on shortcut or tap; Hole 6 unmapped-tee warning kept; Mid-Hole on all 18 holes on iPhone SE / 13 / 15 Pro Max: z>1, overlay registered, green and every framed point on screen above the advisor bar; no overflow). test_v510 21/21, test_v59 37/37 (version check updated to v5.11.0), test_zoom 202/202, test_tools 5/5, test_scorecard PASS.
- **Pre-existing, not caused by this release** (same results on unchanged v5.10.0 today): test_advisor 127/131 (4 checks at 100 yd and ~124 yd expect one RECOMMENDED card, get Attack/Play Smart with the same club); test_play 11 pass / 2 fail (C2, D1: stale green-tab navigation) then a stale `#sPlus` click timeout; test_minimal stops at `#teeGo` (stale); test_pinsheet / test_pinsheet_safari need the owner's private PDFs (not in the cloud). test_play E2 updated: one consolidated UNVERIFIED notice instead of per-row badges (owner requirement); rows still compared with the hazard calculation.
- Rollback: delete folder `play-advisor-test-v5.11/` from gh-pages; v5.10.0 frozen as `rollback/v5.10.0-src` b2f4c6d / `rollback/v5.10.0-pages` dbba1fb; v5.9.0 baseline unchanged.

## v5.10.0 test: Simulation kept on hole change, Tee View reset, dynamic hazard display (test release, 8 Dec 2026)
Built on the owner-approved **V3 Test v5.9.0 · Play the Round** (baseline, below). Path: /play-advisor-test-v5.10/ (v5.9.0 untouched).
Approved functional requirements (owner, 8 Dec 2026):
1. **Simulation survives a hole change** (Prev, Next or the hole selector): Simulation stays on; the simulated position resets to the selected tee box of the new hole (not the old coordinates); Move Me is selected; yardages, hazards and advisor recalculate; live GPS stays OFF; Simulation ends only when the golfer ends it.
2. **A new hole always opens in Tee View**, from Tee, Mid-Hole, Approach, Green or Score: zoom and framing reset, next-view button reset ("Mid-Hole"), scores/round/settings preserved. Live GPS keeps the real position and status. The view stays Tee until the player moves, then the existing automatic approach view applies.
3. **Dynamic hazard visibility (display filter only).** Limit on the NEAR-edge distance (reach) from the current GPS/simulated position: tee box 250 yd; fairway/rough 200; within 100 yd of the green edge 125; on or within 15 yd of the green 50. Carry is never capped (240 near edge / 260 carry is kept, both shown). Hazards behind the player stay hidden (existing rule). Same list drives map labels and the hazard table; recalculated on every move. Advisor input, hazard geometry and verification warnings unchanged. Existing Hole 2 filter (labelHole) generalised to all holes; the Hole 2 3-label cap is kept.
- Tee box = within 20 yd of a mapped tee position; on-green band 15 yd (owner wording "immediately around the green"); both are constants (TEE_ZONE_YD, ON_GREEN_YD) in prototype/play_src/index.html.
- Fix found in testing: choosing the hole you are already on, in Simulation, would clear the position; now returns to the tee.
- Code: prototype/play_src/index.html only (goHole, simToTee, labelHole/hzLimitYd, view-hold flag S.tf; test hooks hzLimitYd/labelHole on __play). Storage prefix unchanged (pocasset_v3_advtest:), so rounds/prefs are shared with the v5.9.0 test path; no schema change.
- Tests: test_v510 21/21 (new: Simulation + Tee View from Approach/Mid-Hole/Green/Score, Prev, hole selector, all 18 holes, scores preserved, live GPS kept, thresholds 350/240/190/220 and carry, all 18 tees); test_v59 37/37 (iPhone SE/13/15 Pro Max layout; the old "simulated position cleared on Next" rule 14 replaced); test_advisor 131/131; test_zoom 202/202 (hazard-table check now compares with the filtered calculation). test_minimal and test_play fail/skip on the unchanged v5.9.0 too (stale selectors; test_play needs the V2.3.1 clone) and were not changed. All GPS is a simulated geolocation stand-in; on-course GPS validation is still needed.

## BASELINE: owner-approved V3 Test v5.9.0 · Play the Round (Pocasset V3, 4–8 Dec 2026)
Treat as the owner's approved, production-quality Pocasset app. Not to be overwritten. Details and rollback: PROJECT_STATUS.md "Owner-approved baseline".

## v5.7.0-advisor-short-game: TIGHT LIE / ROUGH below 90 yd (test release, 24 Nov 2026)
- Owner: below 90 yd (her last full swing, 52° = 90) the cards become TIGHT LIE and ROUGH, no ⭐ (the golfer judges the lie). Tight lie = the 52° when one of its swings covers the distance, else the closest club (says "nearest swing, a bit softer/firmer" when that is still the 52°). Rough = closest club and swing. A ¾ swing beats a full swing when both cover the distance.
- 56° full = 70 yd (owner; was unknown). Config: preferences.short_game.
- Tests: test_advisor 128/128 (35 yd → 52° ½; 70 yd → 48° ¾); test_play 38/38 vs V2.3.1, test_minimal 82/82, test_zoom 202/202.

## v5.6.0-advisor-all-holes: Shot Advisor on all 18 holes (test release, 20 Nov 2026)
- Owner approved all 18. Starts hidden behind SHOW; once shown it stays on from hole to hole (remembered on the phone).
- Fixes found in the 18-hole check: side bunkers (L/R of the fairway, left/right of the green) are shown as information only and no longer change the picks or the ⭐ (no left/right dispersion data); water and bunkers across the line or in front of the green still do. "On the tee" = inside a mapped tee box or within 8 yd of its centre (was 15). Hole 6 rule: lay up off the tee (every tee is beyond 130), go for the green inside 130.
- Tests: test_advisor 122/122 (all 18 holes from a preset and from each mapped tee); test_play 38/38 vs V2.3.1, test_minimal 82/82, test_zoom 202/202.

## v5.5.2-advisor-show-button: club suggestion hidden until SHOW is tapped (test release, 20 Nov 2026)
- Owner: the AI Caddie strip starts as one line with a SHOW button; no club is on screen until it is tapped. HIDE folds it away; the choice is remembered on the phone. Phones that used v5.5.0/v5.5.1 start hidden once.
- Still Hole 2 only (all-hole rollout on hold). Tests: test_advisor 92/92, test_play 38/38, test_minimal 82/82, test_zoom 202/202.

## v5.5.1-advisor-owner-rules: Shot Advisor follows the owner's par-4 and Hole 2 rules (test release, 20 Nov 2026)
- Per-hole strategy in app/advisor_config.js `hole_strategy`. Hole 2 (owner): go for the green from 130 yd or closer to the centre (⭐ Attack); farther back, ⭐ Play Smart = lay up short of the trouble in front (pond / front bunkers). Hole 6 "always lay up" recorded, not active (Hole 6 not enabled).
- Par 4/5 tee (owner): Driver earns the ⭐ only if it is what brings the green into range for shot 2 (within the longest fairway club, and inside the hole's go-for-it distance if set); otherwise ⭐ 5-hybrid. Hole 2: Green/Blue/Gold → 5-hybrid; Bronze (candidate tee) → Driver (leaves ~120).
- Shorter swing labels (½, ¾, ¼). Tests: test_advisor 89/89 (adds 124/140 yd boundary, rule follows header centre); test_play 38/38, test_minimal 82/82, test_zoom 202/202.

## v5.5.0-shot-advisor-hole02: AI Caddie Shot Advisor, Hole 2 only (test release, 20 Nov 2026)
- New compact, collapsible **AI CADDIE · SHOT ADVISOR** strip under the GPS header (FLYOVER tab, Hole 2 only): 🎯 ATTACK and 🛡️ PLAY SMART side by side (club · swing, expected distance, distance remaining, risk / advantage), ⭐ on the better one. On/off in the Holes menu (saved as `pocasset_v3:advisor`).
- Engine app/advisor.js (hole-independent; reuses the header's V2.3.1 yardage, PGeo route and hazard reach/carry); owner's clubs and preferences in app/advisor_config.js (editable; no invented distances, dispersion or percentages). Target = today's pin if typed today or from a CURRENT sheet and placed cleanly, else green centre.
- Honesty rules: all Hole 2 hazards are unverified → every recommendation is labelled DISTANCE-BASED; no carry claims (carry vs total unconfirmed); a shorter shot is never called safe; Play Smart = Attack when the data give no meaningfully different option. Driver only from a tee (assumption, config `tee_only`).
- Tests: tests/test_advisor.js 68/68 (tee, 250 / 150 / 100 presets, Move Me partial wedge and beyond the green, flag/centre rule incl. expired and future sheets, tabs, other holes, on/off persistence, storage prefix). Regression: test_play 38/38 vs V2.3.1 (e8b22e4), test_minimal 82/82, test_zoom 202/202; every other /play/ file byte-identical to v5.4.1.

## v5.4.1-pinsheet-safari: fix pin-sheet upload on iPhone Safari (test release, 19 Nov 2026)
- Owner's iPhone: "Could not read this file as a PDF (undefined is not a function (near '...t of e...'))". Cause: pdf.js reads page text with `for await` over a ReadableStream (page and worker); Safari has no async iteration on ReadableStream and the pdf.js legacy build does not patch it.
- Fix: app/pdfjs_safari.js (standard polyfill, only where missing) loaded before pdf.js on the page and, via app/pdf.worker.safari.js, in the worker. pdf.js files unchanged (checksums).
- Tests: tests/test_pinsheet_safari.js 3/3 — with the stream feature removed (as in Safari) the old build fails exactly like the iPhone and the fixed build reads all 18 holes; test_pinsheet 38/38; test_play 38/38. Real-iPhone confirmation still needed.

## v5.4.0-pinsheet-upload: daily EZLocator pin-sheet PDF upload in /play/ (test release, 19 Nov 2026)
- Holes button now opens a small Holes menu: "All holes · hole list" (same link as before) + Pin sheet: status, loaded date, **Upload Pins PDF** (iPhone Files picker, PDF only), **Clear saved pins** (two taps).
- Reading: pdf.js 6.2.108 legacy build (Mozilla, Apache-2.0, vendored unmodified in vendor/, checksums verified by the build; loaded only when a file is chosen). app/pinsheet.js matches values to holes by position on the page (hole number → "D: depth" beside it → "front, side L/R" below), requires every printed copy of the sheet to agree, reads and checks the date (weekday must match), and validates all 18 holes (ranges + V2.3.1 placePin on the approved green). Any problem → "Pin sheet not applied", saved pins unchanged.
- Review screen with all 18 holes before anything is saved; Apply saves `pocasset_v3:pinsheet` on the phone. Never removed or changed by date — only by a confirmed newer upload or Clear.
- Status by the phone's calendar date (not 24 h): CURRENT (green) on the sheet's date, EXPIRED (amber, original date, "Pin positions may have changed.") after it, FUTURE DATE before it; re-checked on open, resume and at midnight. Expired flags and FLAG yardage stay (header "FLAG … · EXPIRED").
- Flag source: a pin typed today (unchanged V2.3.1 entry) → uploaded sheet → Oct 21 sample. Flags placed by the unchanged V2.3.1 placePin; green images, geometry, GPS, zoom, hazards, scoring, navigation unchanged. Built /play/ differs from v5.3.1 in index.html plus the new pinsheet.js and vendor/pdfjs/.
- Tests: tests/test_pinsheet.js 38/38 (owner's 3 Nov 2026 sheet + 8 variants from tests/make_pinsheet_variants.py; PDFs kept outside the public repo); test_play 38/38, test_zoom 202/202 (byte-identical), test_minimal 82/82. Chromium with iPhone emulation only: no WebKit/Safari available here — iPhone Safari check pending.

## v5.3.1-hole02-hazard-reach: hazard labels by golfer-to-hazard distance (Hole 2 only, test release, 19 Nov 2026)
- Owner report: at 261 yd from the green the pond ahead had no label (v5.3.0 hid all labels when the green was > 250 yd). Hazard labels no longer depend on the green distance: a hazard is labelled when its near edge is ≤ 250 yd from the golfer and ahead (existing hazard calculation: ahead, in the ±40 yd corridor, nearest first), max 3. The centre-only header beyond 250 yd from the green is unchanged.
- Pond H02-WA-01 inspected first: closed OSM outline, 68 points, no self-intersections, ~1,765 m², 13–76 yd short of the green centre, imagery check Mar 2025 ±1.1 yd (pre-restoration, unverified). Front · carry come from the existing crossings of the playing line; no geometry or distance changed. The playing line runs through the mapped pond ~50–76 yd out: a golfer inside the outline has no near edge ahead, so no pond front · carry label there (the table still lists it, unchanged).
- Page code only (labels drawn from a filtered hazard list); app/*.js, GPS, zoom, images, coordinates, hazard table and UNVERIFIED warnings unchanged; built /play/ differs from v5.3.0 in index.html only.
- Tests: tests/test_minimal.js 82/82, Move Me taps at 300/261/251/250/200/100/60/40 yd + the same spots as live GPS; test_play 38/38; test_zoom 202/202 (results and screenshots byte-identical). Production V2.3.1 unchanged (e8b22e4).

## v5.3.0-minimal-hole02: minimalist display, Phase 1 (Hole 2 only, test release, 19 Nov 2026)
- /play/ on Hole 2: beyond 250 yd from the green centre (the header's existing V2.3.1 centre yardage) the header shows the centre yardage only and the flyover shows no bunker/pond labels; at 250 yd or closer the front/centre/back header returns and at most 3 hazard labels are drawn (hazards ahead within ±40 yd of the line, nearest first: the existing order, `rule.max` 3 for drawing only).
- The hazard table below the picture is unchanged (up to 4 rows). Simulation buttons sit behind one collapsible **SIMULATE** button (collapsed by default, Hole 2 only). Tap-to-measure and the "move me" toggle stay visible.
- Page code only (`prototype/play_src/index.html`); `app/*.js` (GPS, zoom, overlay, geometry), images, coordinates and hazard geometry unchanged; built /play/ differs from v5.2.0 in index.html only. Other holes and the /holeNN/ pages are unchanged.
- Tests: new tests/test_minimal.js 86/86 (300/251/250/200/100/60 yd, simulated and live; zoom box/transform identical to v5.2.0; Holes 1, 3, 9, 14 overlays identical to v5.2.0); test_play 38/38 (one line: opens SIMULATE before tapping a preset); test_zoom 202/202 with results and screenshots byte-identical to v5.2.0. Production V2.3.1 unchanged (e8b22e4).
- Noted, not changed: at 200 yd the automatic Approach view (camera ~110 yd out) has the golfer behind the camera, so no blue dot or "You" pill is drawn — same as v5.2.0.

## v5.2.0-zoom-all: GPS zoom on all 18 holes (test release, 17 Nov 2026; APPROVED by owner 17 Nov 2026)
- The approved Hole 2 zoom (nearest-green-edge distance) now runs on every flyover hole through the same shared code (`ZOOM_HOLES = COURSE.flyover_holes`); no per-hole logic, no artwork, camera, GPS, hazard, pin or scoring change.
- DEV (`?dev=1`): beyond button now 15 yd; a DEV distance button is hidden when the hole never reaches it (DEV 150 on par-3 Holes 12 and 15).
- tests/test_zoom.js covers all 18 holes (202 checks, all pass). Regression: test_play 38/38, test_prototype Holes 1–18, alignment, visual baseline v1.2, tools, scorecard: all pass.
- Flagged for review (no change made): Hole 6 at 150 yd (unzoomed tee picture, same as v5.0) shows the green within 5% of the top edge.
- Owner decision 17 Nov 2026: the short par 3s (Holes 6, 12, 15) stay as they are; Hole 6 framing flag closed, no change.

## v5.1.1-zoom-test: zoom by nearest green edge (owner, 17 Nov 2026)
- Zoom now follows the distance to the NEAREST EDGE of the green (0 on the green; back edge when beyond it), from the same green outline and metres as the GPS engine; front/centre/back unchanged. DEV buttons (`?dev=1`) are edge distances (150/75/50/25/10 short, 10 beyond). Hole 2 only; tests/test_zoom.js 19 checks.

## v5.1.0-zoom-test: GPS zoom, Phase 1 (Hole 2 only, 17 Nov 2026)
- /play/ flyover zooms toward the green as the distance to the green centre falls (1× at 150+ yd → 2.8× at 10 yd, smooth curve), centred between green and golfer and never cropping either; image and overlay share one visible box (`PFly.zoomBox`/`zoomFor`, overlay `box` option keeps marks on their ground points and labels at constant on-screen size). Smoothing: EMA on distance + 0.1× change threshold; animation only on change.
- Enabled for Hole 2 only (`ZOOM_HOLES`). Developer distances with `?dev=1` (150/75/50/25/10 yd + 15 yd beyond the green). Without a box the overlay output is byte-identical (1,440 overlays compared); GPS engine, hazards, pins, scoring, artwork unchanged. Test: tests/test_zoom.js (16 checks).

## v5.0.2: Hole 11 Green tee (owner information, 17 Nov 2026)
- New manual record `tee_positions.json` (owner-reported tee-set positions within/next to a mapped box): standardize/check/hole page/play support it (own id, label "owner-reported", own distance rows and tests). First use: Hole 11 Green tee at the front of the Gold/Blue box (F/C/B 355/369/382, matching the owner's screenshot).
- Off-line box re-filed from Hole 11 to Hole 14 (Bronze candidate). No images re-rendered (tee boxes are painted from the whole course map); all 18 hole pages re-tested, only Holes 11 and 14 pages changed.

## v5.0.1: Hole 9 tee-view framing (owner feedback, 16 Nov 2026)
- Hole 9 is a dogleg, so the standard tee → green aim left its fairway on the picture's edge. Tee view now aimed through the centre of Hole 9's own fairway (optional `aim_through_uv` camera field, Hole 9 only), closer and a little steeper. Camera only: no geography, GPS, hazard or green change; other holes byte-identical (Hole 2 fresh re-render). See docs/reviews/hole09.md.

## v5.0.0: back nine — Holes 10–18 flyovers, all 18 in /play/ (16 Nov 2026)
- **Holes 10–18 built and published one at a time** (v4.1.0–v4.9.0) with the approved v1.2 style and the same pipeline; each awaiting owner review.
- **Data:** new locked lidar + canopy area for Holes 11–14 (`*_back9_2m`); Hole 10 pond traced from lidar (owner report); 7 misfiled source tees re-assigned and 2 removed (source_corrections.json, all candidates/unverified).
- **Tools:** `terrain.py` per-hole multi-grid mosaic (opt-in `terrain_options.json`; Holes 10, 16–18); renderer world clipped to the hole + 450 m in mosaic mode; `build_site.py` homepage flyover range automatic.
- **Tests:** `test_play.js` now covers every flyover hole (A4, E1, K1) and the "no flyover yet" case only while one exists; `test_alignment.py` reads `tests/alignment_exceptions.json` (one entry: H18-BK-06 tee view).
- Cameras: Hole 11 tee view from the on-line Gold/Blue tee (Green tee 43 m off line); Hole 17 trial camera replaced by the standard scaled camera; Hole 18 +25 m beyond the green.

## v4.0.0: integrated round page /play/ — live GPS, hazards, green & today's pin, Green/Blue scorecard, scoring (16 Nov 2026)
- **New page `/play/`** (the nine `/holeNN/` pages stay unchanged): start a round and confirm the tee (Green default; Blue and the other four selectable, changeable mid-round, remembered) → hole → FLYOVER (live overlays + hazard front/carry) → GREEN (approved heat map, EZLocator pin entry, 18-pin sheet) → SCORE (strokes, putts, tee shot, pin + hole notes, totals, scorecard OUT/IN/TOT, CSV, finish round → V3 history).
- **Scorecard vs live GPS shown separately:** the header's SCORECARD line (fixed for the tee) is apart from the LIVE GPS / SIMULATED front-centre-back and flag numbers; GPS never uses the scorecard.
- **Central scorecard** `data/scorecard/pocasset_scorecard.json`: published card (all six tees, ratings/slopes, = V2.3.1) preserved; the owner's newer Green 5,986 / Blue 6,301 figures are **provisional** (no club-issued card found); 7 differences listed.
- **GPS = V2.3.1's engine** (`app/caddie.js`): same front/back method, flag yardage, 180 m away-from-course rule, automatic-hole thresholds, retry/watchdog/resume/wake-lock/permission messages. Tested identical to V2.3.1 at 749 positions and through a 413-fix walk of all 18 holes.
- **All 18 holes** get GPS, greens and scoring; flyovers/hazards Holes 1–9. Approved greens for Holes 10–18 ported byte-identical (checksums).
- **Storage isolation:** V3 writes only `pocasset_v3:*`; a test proves V2.3.1's saved round and pins stay byte-identical through a full V3 session. No service worker.
- Overlay drawing moved to `app/flyover.js` and shared; nine hole pages re-tested, screenshots pixel-identical.

## v3.9.0: Hole 1 tee correction; crown clearance (visual baseline v1.2) (15 Nov 2026)
- **Hole 1:** a source tee pointing ~97° off the line of play (26 m off it, 5 m below the tee platform) was removed from Hole 1; the app and camera now start at the real Green tee (475 yd). Owner-approved.
- **Crown clearance (baseline v1.2):** trees whose crowns would reach a tee, green, fairway, bunker or water are no longer drawn (Holes 1, 3, 6 most visibly; Hole 2 < 1%). Owner-approved.
- Hole 4 left as is (owner).

## v3.8.0-visual-v1.1: shorter illustrative trees on all holes; Hole 8 pond (15 Nov 2026)
- **Visual baseline v1.1 (owner-approved):** trees 8 m instead of 13 m so wooded holes show their ground; all nine holes re-rendered and re-tested. v1.0 preserved.
- **v3.7.0 Hole 8 pond:** owner-reported pond traced from the 2021 lidar into a locked lidar-derived source (OSM file untouched); hazard yardages from all three tees; Hole 9 tee view updated.
- **Terrain audit:** `tools/terrain_audit.py` and `audits/terrain_2026-11-15/`; previews in `previews/` (camera, exaggeration, lighting, woods, shading). Findings: flat-looking holes were real terrain plus woods, not missing lidar or settings.

## v3.2.0 → v3.6.1: rolling releases of Holes 1–9 to the test site (15 Nov 2026)
Full table of releases, commits and tests: docs/RELEASES.md. Problems found: docs/PROBLEM_REPORT.md.
- **Holes 1, 3–9 built with the approved Hole 2 process and published**, each awaiting owner review (Hole 2 look unchanged).
- **Data:** course-area 2021 lidar (Holes 1, 5–9) and NAIP 2023 canopy locked as second grids; approved greens + EZLocator pin models ported for Holes 1, 4–9 (checksums verified, images unchanged).
- **Tools:** per-hole grid selection (`terrain.py`); `make_camera.py` (approved camera scaled by hole length); `port_green.py`; `source_corrections.json` `remove_from_this_hole`; renderer writes a QA-only ray-distance file (pictures unchanged); `test_alignment.py` separates hidden-behind-woods from misaligned and scales its edge inset with pixel size; `test_prototype.js` runs for any hole (`HOLE=N`); homepage statuses from `data/release/status.json`.
- **App fix:** when no Green tee is mapped the app opens at the Blue tee, else the card tee closest to the Green yardage, never at a mapped tee that matches no card tee; footer explains.
- **Hole 3:** re-rendered with the length-scaled camera (earlier render kept for comparison).

## v3.1.0-visual-baseline: Hole 2 V2 approved as the V3 visual standard (15 Nov 2026)
- **Owner approval (visual only):** the Hole 2 V2 appearance is the standard for all V3 holes. Geography, bunkers, Green tee, GPS and iPhone checks remain separate.
- Approved style, renderer and terrain code frozen read-only in `style/approved/` with `VISUAL_BASELINE_v1.0.json` (checksums, camera approach, Hole 2 reference renders in `render/approved_visual_v1.0/`).
- Renderer guard: stops if the shared style differs from the approved one unless an owner-approved change is named. New `tests/test_visual_baseline.py` (quick checksum check; `--render` proves byte-identical re-render).
- RENDERING_STANDARD is now v1.0; PROJECT_STATUS and DECISIONS record the approval and the next steps.

## v3.0.2-hole02-proto-v2: Hole 2 visual prototype V2 (15 Nov 2026)

**Owner approvals this round:** download 2021 lidar into V3; investigate tree sources (approximate woods allowed if labelled illustrative).

### Data
- **Elevation added:** 2021 USGS 3DEP QL1 lidar, 1 m bare earth, stored at 2 m (`data/sources/elevation/`), checksum-locked with full provenance (DATA_SOURCES.md §2b). Fetched through the Mac's browser; transfer verified by SHA-256.
- **Woods added (illustrative):** canopy mask classified from USDA NAIP imagery of 22 Aug 2023 (0.3 m, infrared), stored at 2 m (`data/sources/canopy/`), locked; method in `tools/canopy_browser.js` (DATA_SOURCES.md §2c). OSM wood polygons found and used as a cross-check only.
- **Green tee candidate found:** two tees the source filed under Hole 4 are re-assigned to Hole 2 through the new `source_corrections.json`: H02-TE-03 Green/White (367 yd; card 368) and H02-TE-04 Bronze (344 yd; card 349). Both stay `unverified` and are labelled **candidate**. Supporting evidence: they sit on flat platforms raised about 0.35 m in the 2021 lidar. Only Silver remains unmapped.
- **Preliminary imagery/lidar check** of all Hole 2 outlines (DATA_SOURCES.md §2d). Recorded as evidence, not verification.
- `terrain.json` (2 m height grid in the hole frame) generated for Hole 2.

### Tools
- `tools/terrain.py` (new): transverse Mercator (Krüger series) for UTM 19N, locked-grid loading and sampling, hole-frame rasters, `check` (registration QA) and `grid` commands.
- `tools/pcv3.py`: `standardize` merges `source_corrections.json` (geometry from the locked source, unchanged).
- `tools/render_flyover.py` **v0.2** (rewritten): real terrain (1.5× exaggeration, stated), ray-marched 3D camera, illustrative woods from the canopy grid, sun shadows and ambient occlusion, mowing patterns, sand, water with sky reflection, sky and haze, detail + distance canvases, material-ID output, projection schema `flyover-projection@2` (3×4 camera matrix + height model). v0.1 kept in `tools/archive/`.
- `style/flyover_style.json` **v0.2** (v0.1 in `style/archive/`).
- `tools/build_prototype.py`: adds the terrain grid to the prototype data.

### App prototype (`prototype/hole02/`)
- Overlays projected in 3D on the terrain (`app/geo.js` `Terrain`, `View.project`); taps converted to ground points by ray-march (`View.unproject`).
- **Default tee = Green (candidate)**; tee chips ordered Green, Blue, Gold, then others.
- Lighter, smaller labels with anchor dots; same collision-free layout.
- Footer states the candidate tee, exaggeration, illustrative woods and data credits.
- v0.1 preserved in `prototype/hole02_v0.1/` and `prototype/screenshots_v0.1/`; its artifact stays published.

### Views (`camera.json`)
- **Tee:** from behind the Green tee, 95 m back and 105 m up, 1170 × 1440 (fits an iPhone screen); whole hole, pond and green visible.
- **Approach:** 100 m short of the green, 25 m back, 60 m up, 1170 × 1400; green, both greenside bunkers, pond and fairway end. v0.1 settings kept in `render/v0.1/camera_v0.1.json`.

### Tests
- `tests/test_alignment.py`: now projects with matrix + terrain and checks material IDs as well as colours; reports points hidden by woods.
- `tests/test_prototype.js`: green F/C/B compared with **V2.3.1 production** (baseline) and V2.2.1; browser projection vs Python renderer; tap round trip.

### Docs
RENDERING_STANDARD (draft 0.2), DATA_SOURCES (§2b–2d), HOLE_BUILD_STANDARD (terrain step, source corrections, §5a repeatable browser extraction), PROJECT_STATUS, DECISIONS, HOLE_PROGRESS, FILE_INVENTORY, this changelog.

## Preserve v0.1 (15 Nov 2026), commit 314e862
- Hole 2 renders, camera, style and prototype v0.1 copied to `render/v0.1/`, `style/archive/`, `prototype/hole02_v0.1/` before any v0.2 work.

## Elevation research (15 Nov 2026), commit 0fc6f4e
- DATA_SOURCES.md §2a: lidar options researched and reported for approval (nothing downloaded).

## v3.0.1-hole02-proto: Hole 2 prototype v0.1 (15 Nov 2026), commit 7aecf17
- First renderer (2.5D: painted outlines, flat ground, cosmetic bevels, homography projection) and the Tee/Approach/Green prototype with simulated GPS.
- Green F/C/B ported line-for-line from production (identical at 60 positions vs V2.2.1); hazard reach/carry; approved green shown unchanged (checksum-verified).
- Published as a private artifact (v0.1).

## v3.0.0-process-draft: documentation and tools (15 Nov 2026), commit 22d9ba0
- Docs: PROJECT_STATUS, ARCHITECTURE, HOLE_BUILD_STANDARD, DATA_SOURCES, HOLE_VALIDATION, GREEN_ASSET_PROTECTION, RENDERING_STANDARD (draft), DECISIONS, HOLE_PROGRESS, FILE_INVENTORY, V3 plan.
- `tools/pcv3.py` (standardize, check, inventory, verify-greens, promote, files); locked course source; 112-file approved-green manifest; Hole 2 standardized and checked.

## Scaffold (15 Nov 2026), commit 44affb8
- Separate V3 project created (local git, no remote). Storage isolation rules (`pocasset_v3:` keys, `pcv3-` caches).
