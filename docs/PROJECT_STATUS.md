# Project Status — Pocasset AI Caddie V3

*Last updated: 16 Nov 2026. This file is the place to resume from on any computer or in any Claude session. Read it first, then HOLE_BUILD_STANDARD.md.*

## 13 Dec 2026 — AI Caddie multi-course pilot v6.1.0-pilot.3

New folder `gh-pages` `ai-caddie/` (f03ee4c; rollback `rollback/pre-v6.1-multicourse-pages` c098f2d): home screen, shared onboarding/profile, Falmouth Osprey + Talon + Pocasset, history, statistics, explore, offline. Built by `tools/make_multicourse.py` from the published builds; source `multicourse/`. Tests: `tests/test_multicourse.js` 63/63; Pocasset suites on the integrated page 249/249. `/pilot/` and production unchanged. Full record: ai-caddie-platform `docs/POCASSET_V6_PLAN.md` §12.

## Pocasset v6 development (11 Dec 2026)
- **v6 work happens on branch `v6-dev`** (from v5.16.0 `9b0032a`); test app v6.0.0-alpha.1 at https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-v6-alpha/ (gh-pages 2e01e09), storage `pocasset_v6a:`. Production v5.16.0 (`play-advisor-test/`) is never touched by v6 work. Plan: ai-caddie-platform `docs/POCASSET_V6_PLAN.md`. Tests: `PLAY_DIR=<alpha folder> sh tests/run_v6_alpha_suite.sh`. Publish = new folder only (copy build + `icons/`, 5 `<head>` lines in index.html and welcome.html, manifest name, then `tools/make_sw.py`, rename cache prefix to `pcv6-<alpha>-`). **alpha.2 prototype** (simplified interface + onboarding): `/play-advisor-v6-alpha2/` and `/play-advisor-v6-alpha2/welcome.html` (gh-pages 03d87dd). Isolation: `SITE_DIR=<gh-pages checkout> node tests/test_v6_isolation.js`. **alpha.3** (private profile only, rules-only public advisor config, feature analytics): `/play-advisor-v6-alpha3/` (gh-pages 68b5e47); tests need `V6_PROFILE=<private profile JSON> V6_UI=1 V6_VER=6.0.0-alpha.3 V6_CACHE=alpha3`. Accounts (Supabase) designed, not provisioned. **12 Dec:** alpha.1, alpha.2 and v5.10–v5.16 test folders retired (gh-pages 2325713); alpha.3 is the only active v6 test app. **13 Dec:** v6.0.0-pilot.1 at `/pilot/` (gh-pages 4ef3671) is the designated pilot; alpha.3 retired. pilot.2 (owner feedback) published in place 13 Dec (gh-pages c098f2d).

## Owner-approved baseline and current test (8 Dec 2026) — READ FIRST, do not rediscover
**Baseline = "V3 TEST V5.9.0 · PLAY THE ROUND", the Pocasset app the owner uses and approves. Never overwrite it.**
- **Repository:** `scottamcintire/pocasset-caddie-v3` (public). Not `pocasset_caddie` (production V2.3.1), not Falmouth, not the shared platform.
- **Source:** branch `advisor-osprey-test`, commit **244e2ce** ("v5.9.0 test …"). Frozen copy: branch `baseline/v5.9.0-approved-src` (244e2ce). Parent releases: `main` 6748924 = v5.7.0 (golden baseline); v5.8.0 = c83dc68.
- **Deployed:** `gh-pages` folder `play-advisor-test/`, commit **338d0f9** (adds Home Screen icon, manifest, app name to the page; these lines exist only on gh-pages, not in the source branch). Frozen copy: branch `baseline/v5.9.0-approved-pages` (338d0f9).
- **Live URL (v5.9.0):** https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-test/ . Production-like /play/ (v5.7.0, golden-baseline-v5.7.0) is separate and untouched.
- **Current test (v5.10.0):** source branch `v5.10-test` (code commit 3293650, docs follow), deployed folder `play-advisor-test-v5.10/` at gh-pages **dbba1fb**; URL https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-test-v5.10/ . Changes: CHANGELOG.md.
- **Current test (v5.11.0, 9 Dec 2026, NOT approved):** source branch `v5.11-test` (from `v5.10-test` b2f4c6d), code commit 8a25652, deployed folder `play-advisor-test-v5.11/` at gh-pages **a2795e5** (Pages deployment succeeded); URL https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-test-v5.11/ . Owner's iPhone feedback: tee/yardage header, Mid-Hole framing (Falmouth method), collapsed hazard table, fewer Simulation messages. Changes, tests and commits: CHANGELOG.md, RELEASES.md. v5.10.0 kept unchanged; frozen as branches `rollback/v5.10.0-src` (b2f4c6d) and `rollback/v5.10.0-pages` (dbba1fb). Superseded as newest by v5.12.0.
- **Current test (v5.12.0, 9 Dec 2026, NOT approved):** source branch `v5.12-test` (from `v5.11-test` fd396ba), code commit 12ce168, deployed folder `play-advisor-test-v5.12/` at gh-pages **efc82f0** (Pages deployment succeeded); URL https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-test-v5.12/ . Owner's startup default on every load/reload (GPS OFF, Simulation at the Green tee box, Green tee, Move Me, Tee View; GPS OFF tap starts live GPS). Tests: `node tests/test_v512.js` plus the suites below. v5.11.0 frozen as `rollback/v5.11.0-src` (fd396ba) / `rollback/v5.11.0-pages` (a2795e5). Next step: owner iPhone/field test of v5.12.0.
- **v5.12.1 (9 Dec 2026, analytics only, same URL as v5.12.0):** GoatCounter visitor analytics (CHANGELOG v5.12.1). Account `ai-caddie` (dashboard https://ai-caddie.goatcounter.com). Source `v5.12-test` 32127ef; **published** in place at gh-pages e254d4e (only `index.html` changed and `analytics.js` added in `play-advisor-test-v5.12/`). Next: owner checks a live visit and sets the exclusion on iPhone. Rollback checkpoint before editing: `rollback/v5.12.0-src` (860e0a1) / `rollback/v5.12.0-pages` (efc82f0). Tests: `node tests/test_v5121.js`.
- **Current test (v5.13.0, 9 Dec 2026, NOT approved):** source branch `v5.13-test` (from v5.12.1 d60aa86), commit e1d3e4c, deployed folder `play-advisor-test-v5.13/` at gh-pages **532cb10**; URL https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-test-v5.13/ . Green tab Slope/Elevation toggle with the experimental slope maps (Slope default), legends, offline service worker for this folder. Tests: `node tests/test_v513.js` plus the suites below. v5.12.1 frozen as `rollback/v5.12.1-src` (d60aa86) / `rollback/v5.12.1-pages` (e254d4e). Next: owner iPhone/on-course review; promotion only with explicit approval.
- **PRODUCTION / APPROVED BASELINE (v5.16.0, 10 Dec 2026):** owner-approved; live at https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-test/ (gh-pages 03963b9), app name "Pocasset Caddie". Frozen as `baseline/v5.16.0-approved-src` / `-pages`. Replaces v5.9.0 (frozen `baseline/v5.9.0-approved-*`; pre-promotion site `rollback/pre-v5.16.0-production-pages` 5ff1227). Never overwrite without owner approval.
- **Test copy (v5.16.0, 10 Dec 2026, NOT approved):** source branch `v5.16-test` (from v5.15.0 36343f3), code dd42e03, published folder `play-advisor-test-v5.16/` at gh-pages **5ff1227**; URL https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-test-v5.16/ . Button names the next view (Fairway / Approach / Green / Tee); Mid-Hole renamed Fairway; Green only by tapping (CHANGELOG v5.16.0). Tests: `node tests/test_v516.js` plus the suites below. v5.15.0 frozen as `rollback/v5.15.0-src` / `-pages`.
- **Previous test (v5.15.0, 10 Dec 2026, NOT approved):** source branch `v5.15-test` (from v5.14.0 1eba63d), code de24d79, published folder `play-advisor-test-v5.15/` at gh-pages **2dc6934**; URL https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-test-v5.15/ . Automatic Mid-Hole: >300 yd Tee View, 200–300 Mid-Hole, <200 Approach, par 3 Tee View, 10 yd live-GPS hold (CHANGELOG v5.15.0). Tests: `node tests/test_v515.js` plus the suites below. v5.14.0 frozen as `rollback/v5.14.0-src` / `-pages`. Open: Mid-Hole frame does not include the golfer beyond about 250 yd on 9 par 4/5 holes (framing change needs owner approval).
- **Previous test (v5.14.0, 10 Dec 2026, NOT approved):** source branch `v5.14-test` (from v5.13.0 88f8acb). View button sync fix: the button now always names the view on screen; root cause was the label being set before the automatic Tee/Approach choice (CHANGELOG v5.14.0). **Published** (owner approval 10 Dec) at gh-pages dcd1960 (Pages deployment succeeded); URL https://scottamcintire.github.io/pocasset-caddie-v3/play-advisor-test-v5.14/ . Next: owner iPhone check. Tests: `node tests/test_v514.js` plus the suites below. v5.13.0 frozen as `rollback/v5.13.0-src` (88f8acb) / `rollback/v5.13.0-pages` (532cb10). Open owner question: an automatic Mid-Hole band (today Mid-Hole is manual only; automatic = Tee View over 200 yd, Approach at 200 or less) would need a new threshold.
- **Build procedure:** edit `prototype/play_src/index.html` (the page; engine in `app/advisor*.js`); build `python3 -I tools/build_play.py --flyover-holes 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18` → `prototype/play/` (tests run against it); tests: `node tests/test_v512.js`, `test_v511.js`, `test_v510.js`, `test_v59.js`, `test_advisor.js`, `test_zoom.js` (Playwright; they rewrite screenshot files — `git checkout` those). Publish = copy the deployed gh-pages test folder to a NEW folder, replace only `index.html` with the page plus the five icon/manifest `<head>` lines of the deployed page (and manifest name), keep `caddie.js` (storage prefix `pocasset_v3_advtest:`), commit to `gh-pages`, never touch `play/` or `play-advisor-test/`. `tools/publish_advisor_test.py` builds from the v5.7.0 baseline and does not carry the icon lines.
- **Rollback:** any later release → this baseline: re-point to `baseline/v5.9.0-approved-pages`/`-src` (or just keep using the unchanged /play-advisor-test/ URL). To remove v5.10.0, v5.11.0 or v5.12.0: delete its folder (`play-advisor-test-v5.10/`, `play-advisor-test-v5.11/`, `play-advisor-test-v5.12/`) from gh-pages; each is a separate folder, nothing else changes. Git tags `baseline-v5.9.0-approved-src` / `-pages` exist locally in the cloud clone; push them from a computer if tags are wanted (the cloud session cannot push tags).
- **Sessions need the repo attached** (add `scottamcintire/pocasset-caddie-v3` with push access) or pushes return 403.

## Resume checkpoint (16 Nov 2026, afternoon) — v5.0.0: all 18 holes
- **All 18 flyovers live** in /play/ and on /hole01/–/hole18/, each "Published — awaiting your review". Back-nine notes, tee corrections and the one alignment exception: RELEASES.md ("Back nine"), DATA_SOURCES §2h, reviews/hole10–18.md.
- **Next:** owner review on the course (tees marked candidate, Hole 10 pond outline, Hole 11 Green tee, Hole 15 Green tee position, rebuilt bunkers); confirm the club's current card; possible later: offline mode, V2.3.1 round import.

## Earlier checkpoint (16 Nov 2026, morning) — v4.0.0 integrated round page
- **/play/** is live: https://scottamcintire.github.io/pocasset-caddie-v3/play/ — start round → confirm tee (Green default) → hole → FLYOVER (live GPS + hazards) → GREEN (approved heat map + EZLocator pin) → SCORE. All 18 holes for GPS/green/scoring; flyovers + hazards Holes 1–9. Plan and as-built notes: **docs/INTEGRATION_PLAN.md**; tests and rollback: **docs/RELEASES.md** (v4.0.0).
- Scorecard: **data/scorecard/pocasset_scorecard.json** — published card preserved; owner's newer Green 5,986 / Blue 6,301 are **provisional** until the club's card confirms them (DATA_SOURCES §2g; H13 Blue 295 < Green 308 worth checking).
- **Next:** owner tries /play/ on the course; confirm the club-issued card; owner review of Holes 1–9; Holes 10–18 flyovers/tees/hazards need the third lidar + canopy download when approved; possible later: offline mode (pcv3- caches), controlled import of V2.3.1 rounds.

## Earlier checkpoint (15 Nov 2026, evening)
- **Holes 1–9 are on the V3 test site**, each "Published — awaiting your review": https://scottamcintire.github.io/pocasset-caddie-v3/ . Releases, commits, tests and data concerns: **docs/RELEASES.md** (central table, Holes 1–18). Owner feedback: **docs/reviews/holeNN.md**. Problems found while repeating the process: **docs/PROBLEM_REPORT.md**.
- Source: `main` of `scottamcintire/pocasset-caddie-v3` (latest source commit is in RELEASES.md); site: `gh-pages`. Local working copies: `/home/claude/Pocasset_Caddie_V3` (source) and `/home/claude/pocasset-caddie-v3` (site).
- Data locked: course GeoJSON; 2021 lidar for Hole 2's area **and** for Holes 1, 5–9's area; NAIP 2023 canopy for both areas; V2.3.1 green build data. Each hole uses the first locked grid that covers it (Holes 2–4 keep the Hole 2 grid).
- **Latest (15 Nov, night):** release v3.8.0 = visual baseline **v1.1** (owner-approved: illustrative trees 8 m instead of 13 m) on all nine holes; v3.7.0 added the owner-reported **Hole 8 pond** (traced from lidar, unverified). Terrain audit + previews: audits/ and previews/ (strong shading, thinner woods and camera moves previewed, not adopted).
- **Next:** owner review of Holes 1–9 (record in docs/reviews, set status in data/release/status.json); owner decision on problem-report item 1 (tree crowns over play); on-course checks of the flagged tees/bunkers; Holes 10–18 need a third lidar + canopy download (Mac browser, awake) when that scope is approved.
- Production V2.3.1 untouched throughout (no change to its repo, site, GPS, scoring or saved data).

## Where things stand

| Area | Status |
|---|---|
| Stage | Holes 1–9 published for owner review (rolling releases v3.2.0 → v3.8.0). Visual baseline v1.1 (owner-approved 15 Nov: shorter trees); v1.0 kept on file |
| Production app | **V2.3.1 is the protected production baseline**; V3 never modifies it. Only the established daily pin-sheet update is authorized there |
| V3 location | GitHub `scottamcintire/pocasset-caddie-v3` (`main` = source, `gh-pages` = test site) plus Claude's workspace copy. Mac folder still not created (decision 6) |
| GitHub / website | Live: https://scottamcintire.github.io/pocasset-caddie-v3/ (homepage shows each hole's review status) |
| Holes 1–9 | Published — awaiting review (none approved). Hole 2: visual style approved; Green tee still a candidate |
| Holes 10–18 | Flyovers, terrain, woods, hazards published 16 Nov (v4.1.0–v4.9.0); awaiting owner review |
| Integrated app | /play/ v4.0.0 published 16 Nov (38/38 tests); awaiting owner trial |

## Done (15 Nov 2026)
- [x] Read-only inventory of the production app, approved greens and course data (V3_PLAN_2026-11-15.md).
- [x] Data research: OSM-derived course GeoJSON (no trees or elevation; all unverified; bunkers/tees possibly pre-restoration); lidar and land-cover sources identified.
- [x] Isolation design: storage prefix, cache-name hazard found, service-worker scope.
- [x] Documentation set: this file, ARCHITECTURE, HOLE_BUILD_STANDARD, DATA_SOURCES, HOLE_VALIDATION, GREEN_ASSET_PROTECTION, CHANGELOG, DECISIONS, HOLE_PROGRESS, FILE_INVENTORY.
- [x] Standard data format (`pocasset-v3/hole@1`) and stable feature IDs.
- [x] Build tool `tools/pcv3.py` (standard library only): standardize, check, inventory, verify-greens, promote, files.
- [x] Tool tests (`tests/test_tools.py`): reproducible output, stable IDs, source tamper stop, manual files untouched, append-only promotion. All pass.
- [x] Hole 2 standardized:
  - 13 features. Tees match Gold (462 vs 463) and Blue (422 vs 424).
  - Pond crosses the line 386–413 yd from the back tee.
  - Auto-check: 9 pass, 4 flags, 0 stops.
- [x] Approved green manifest: 112 files with SHA-256 from the Mac master. Confirmed that Hole 2's approved page is byte-identical to production `hold2-test/index.html`.
- [x] 18-hole progress inventory generated.

## Which parts of the Hole 2 process are already repeatable
- **Automatic for any hole now:** source integrity check, extraction, standardization, stable IDs, tee-to-scorecard matching, hazard position labels, geometry QA, reach/carry reference table, KML + top-down check drawing, 18-hole inventory, green-file verification, promotion/freezing.
- **Still manual:**
  - imagery/field verification of outlines (checkpoint B)
  - fetching lidar and canopy for a new area (a browser step on the Mac, HOLE_BUILD_STANDARD.md §5a; then automatic)
  - capturing missing features (forward tees, any bunker not in OSM)
  - camera fine-tuning
  - visual approval (C)
  - on-course GPS checks (D)
  - iPhone testing (F)
- **Built since (15 Nov):** terrain tool, illustrative woods, renderer v0.2, overlay-alignment test, prototype viewer with 3D overlays.
- **Not built yet (designed):** the full V3 app (live GPS port of V2.3.1, all-hole navigation, scoring port, storage isolation test, service worker).

## Visual approval (15 Nov 2026)
The owner approved the Hole 2 V2 visual appearance as the standard for Pocasset AI Caddie V3 ("I particularly like the terrain elevations, wooded areas, fairway appearance, and the improved three-dimensional perspective").
- **Preserved:** style, renderer and terrain code copied read-only to `style/approved/`; Hole 2 reference renders in `data/holes/hole02/render/approved_visual_v1.0/`; checksums in `style/approved/VISUAL_BASELINE_v1.0.json`; git tag `v3.1.0-visual-baseline`.
- **Enforced:** the renderer stops on any unapproved change to the shared style; `tests/test_visual_baseline.py --render` proves Hole 2 still renders byte-identical.
- **Rule:** no significant visual changes without discussing them with the owner.
- **Visual approval only:** outlines, rebuilt bunkers, Green tee coordinates, GPS calculations and iPhone function still need their own checks. Approved green heat maps and EZLocator pins unchanged.

## Hole 2 visual prototype V2 (15 Nov, later)
- **Review page:** new private claude.ai page "Pocasset V3 Hole 2 · V2"; v0.1 page unchanged for comparison.
- **Elevation:** 2021 USGS 3DEP QL1 lidar for Hole 2's area, locked in `data/sources/elevation/` (DATA_SOURCES.md §2b). Ground drawn at 1.5× height (stated); distances stay flat GPS distances.
- **Woods:** canopy from NAIP imagery of 22 Aug 2023, locked in `data/sources/canopy/` (§2c). Drawn only where canopy was seen, never on playing surfaces; trees themselves are illustrative.
- **Green tee:** H02-TE-03 re-assigned from the source's Hole 4 (`source_corrections.json`): 367 yd vs card 368, on a built platform in the 2021 lidar. **Candidate** until confirmed (imagery after the rebuild or on-course). Bronze candidate likewise. Silver still unmapped.
- **Views:** Tee view from behind the Green tee; Approach view ~110 yd out with pond, bunkers and green. Overlays projected in 3D on the terrain.
- **Tests:** alignment (material IDs + colours) and prototype tests (F/C/B vs V2.3.1 and V2.2.1, projection vs renderer, tap round trip). See CHANGELOG.

## Hole 2 prototype v0.1 (15 Nov)
- **Review page:** private claude.ai page "Pocasset V3 Hole 2".
- **Views:** Tee view and Approach view with live labels; GREEN tab shows the approved green unchanged.
- **Simulated positions:** Gold and Blue tees, plus 250/200/150/100/60 yd on the line. Tap the picture to measure a spot.
- **Process doc:** rendering process in docs/RENDERING_STANDARD.md (draft until the owner approves Hole 2).

## Waiting on the owner
- ~~Visual review of Hole 2 V2 (checkpoint C)~~ approved 15 Nov.
- Confirm the Green tee position on the course (or point to post-rebuild imagery), and whether the woods near Hole 2 still look like 2023.
- ~~Approval to use the 2021 QL1 lidar~~ (approved and done 15 Nov).
- Folder access to `Documents/Pocasset_Caddie_V3` (create the empty folder, then add it in the desktop app). Then Claude transfers the project, verifies every file, and checks all 112 approved green checksums on the Mac.
- Hole 2 outline check (checkpoint B) with `checks/hole02_check.kml`.

## Next steps (in order, owner 15 Nov)
1. ~~Owner review of Hole 2 V2 (C)~~ approved; preserved and versioned as visual baseline v1.0.
1a. Trial the approved style on two more holes with different layouts; document problems before the remaining holes.
2. Hole 2 verification (B) with post-rebuild imagery or an on-course walk → `verification.json`; Green tee candidate → confirmed.
3. ~~Lidar for Hole 2~~ (done) · ~~terrain + woods~~ (done; woods illustrative) · ~~renderer + alignment test~~ (v0.2 done).
4. V3 app shell: storage isolation, GPS (V2.3.1 logic), green view port, simulated GPS → tests (D, E).
5. With approval: create the `pocasset-caddie-v3` repository + Pages → iPhone test (F) → promote Hole 2 v1.
6. Freeze HOLE_BUILD_STANDARD v1.0 from what Hole 2 taught us → then other holes.

## Owner decisions (15 Nov 2026, answered)
1 V2.3.1 protected; V2.2.1 archived · 2 pin-sheet updates continue · 3 style reference received (`reference/`) · 4 still images + live overlays approved · 5 no invented trees · 6 Documents/Pocasset_Caddie_V3 (owner grants that folder) · 7 Claude may research elevation via browser, report before use · 8 all tee sets eventually, Green and Blue primary, no invented tee coordinates. Still open: 9 hazard display rules, 11 when to create the GitHub repository.

## Decisions as originally asked
| # | Decision | Recommendation |
|---|---|---|
| 1 | Production baseline: protect the **live V2.3.1** (what you play with), with V2.2.1 kept at /v2.2.1/? Your documents still say V2.2.1 | Yes, V2.3.1 |
| 2 | Pin sheets: may Claude still push daily pin-sheet loads to the live app, or stop (pins typed on the phone still work)? | Your call. V3 will have its own pin loading |
| 3 | Style reference image (not received yet) | Send it |
| 4 | Flyover v1 as **still images + live overlays** (light on battery, exactly what you approve), or live 3D from the start | Still images first |
| 5 | Holes where reliable tree data is missing: leave trees out (with a "trees not shown" note), or wait until lidar is in | Wait for lidar; never invent |
| 6 | Mac folder: create an empty `Documents/Pocasset_Caddie_V3` and add it to this chat, or allow Claude access to `Documents` to create it | Create the empty folder (narrower access) |
| 7 | Lidar download: you download one tile with guided steps, or let Claude try with the browser built into the desktop app (needs your OK for each download) | Either |
| 8 | Layout verification (B): who signs off, and is a Google Earth imagery check enough, or do you also want an on-course GPS check of bunkers? | Imagery for all; on-course spot check for Hole 2 |
| 9 | Hazards shown: ahead of you, within ±40 yd of your line, nearest 4; optional "+5 for GPS" margin on carries | As proposed, margin off by default |
| 10 | Which tee set to use for Hole 2 markers and the camera, given that only Gold and Blue tees are mapped (Green/White/Bronze/Silver need capturing) | Tell me which tees you play |
| 11 | When to create the GitHub repository and test site | After the Hole 2 prototype review |
