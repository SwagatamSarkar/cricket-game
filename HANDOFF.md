# Handoff: start here in a fresh context

The single current handoff. Keep it short and current: replace old state instead of stacking it. History is in `docs/archive/` and `CHANGELOG.md`. Then read `PROJECT_STATE.md` (architecture and roadmap) and `QUICKSTART.md` (commands).

**Live build (GitHub Pages, from `main`):** https://swagatamsarkar.github.io/prime-time-cricket/

Sego is a hobbyist who plays on a MacBook Air M2 and reports by hand-play. He works directly in this folder in VS Code. Repo `SwagatamSarkar/prime-time-cricket` (local folder `prime-time-cricket`). Read a file before you overwrite it, and do not delete anything he has not asked about.

## State (2026-12-15)
- **v8.26.0 (a bowler that learns you) is merged to `main` (deploy to Pages follows; check the Actions run, a failed one needs a fresh Run workflow, never Re-run jobs).** `src/learn.js` (pure): the AI bowler remembers which shot types scored (half-life 10 balls, reset each innings), bowls a counter ball when one stands out (`COUNTER`: yorkers to drives and pulls, back of a length to cover drives and punches, full and straight to cuts, outside off to flicks, glances and sweeps) and sets his field from recent shots only. Strength = the difficulty's `fieldAdapt` (0 / 0.35 / 0.8) times how sure he is, capped at 75%. A "Bowler has noticed" strip shows once per shot type. Switch `V8OFF=learn` restores v8.25 exactly. Fingerprints rewritten (9 of 14 differed, as intended); `drs-review` now uses seed 209. Checked: 591 tests, build, determinism Quick and Broadcast, the new fingerprints, balance on Hard (20 matches, seeds 3 and 11, learn on against off, your batting: boundaries 16.8% against 20.5% and 20.7% against 22.6%, RR 6.9 against 7.7 and 8.2 against 8.7). **Not checked:** Medium balance, any hand-play of v8.23 to v8.26. v8.25.0 (main.js split, no behaviour change) is merged with it.
- **A Broadcast determinism run failed once on the v8.25 key-handler build and once on a v8.26 first run ("browser closed"); both passed on rerun. Cause unknown; the second may have been two runs colliding.**
- **README trimmed and completed items moved** to `docs/archive/TRIMMED_2026-12-15.md` (2026-12-15).
- **v8.24.0 is merged and deployed** (2026-12-15; the Pages deploy succeeded, 12m48s).
- **v8.23.0 is merged and deployed.** Its first Pages deploy failed ("No artifacts named github-pages were found", a GitHub-side upload blip); a fresh Run workflow on main succeeded (2026-12-15). v8.23 is still not hand-played: lofted carry, harder poor releases, AI placement error, the four new shots and poses, short-ball menace, the shot guide. The leg-side fix is from node checks; if short-leg catches still happen, ask which batter and camera (D is the leg side for a left-hander). Balance may need a nudge up after his hand-play. v8.23 switches: `V8OFF=loftcarry,relcost,placement,newshots,menace`.
- The previous release, v8.22.0, is merged and deployed.
- The v8.22 deploy to GitHub Pages succeeded (2026-12-15). The README menu picture shows v8.22.0.
- v8.21.0 (PR #21) renamed the game to **Prime Time Cricket**. `localStorage` keys, the `-----BEGIN CRICKET LOG` marker and `window.__cricket` keep their old names on purpose.
- **Bowling check (roadmap item 2), Medium, 30 matches on seeds 3 and 11, AI batting:** tight line and length gives about 18% boundaries against 23% for the bot's own choice. A poor early release scored about the same as a perfect one; random releases were worse with the bot's line and length only (no-balls from late presses are a guess, not checked). Seeds differ by up to 1.1 RR. **Sego: make a poor release cost more, in v8.23.**
- v8.20 decisions: AI plays both sides in a sim (yours at your difficulty's AI level); a sim is started only by a logged input, and anything new that waits for the user in a match must also be answered while `simming` is set.
- Series decisions: Sego picks the ground for each match; overs and difficulty may change between matches, teams may not; it stops once decided; an unfinished match restarts from the toss; the code holds no settings; import replaces after showing both.
- **Balance target:** Sego's own boundary rate (not yet recorded) replaces 15 to 20%; Medium feels about right to him.
- One in about nine forced overthrows was not thrown back before the next ball (likely a far fielder).
- One local `tools/balance.cjs` run hung with the test browser idle; cause unknown. Run it with a time limit.
- **Not yet checked by Sego:** the overthrow; the save code; a series played through; byes; the keeper's wide step and dive; challenge targets; franchise leagues; newer grounds; commentary ticker and crowd audio (checklist given 2026-12-14).
- The replay fix (v8.17) covers the first ball of an innings. If a replay sticks on a later ball, ask which ball.
- **Known gap:** a swing that misses and hits the pad shows the LBW call only, with no timing.
- Saved in the browser (`localStorage` only): settings, record (`cricket-record-v5`), challenges (`cricket-challenges-v1`), series (`cricket-series-v1`), last match log, tutorial seen.

## In progress (2026-12-15, v8.27 venue upgrade; Sego scoped it, three separate branches, one by one, no version bump until he asks)
1. **`feature/v8.27`** (pushed): `tools/groundprof.cjs` only (roadmap item 6: draw calls and triangles per ground; `FRAMES=8 PORT=5199 node tools/groundprof.cjs out.json`; software GL is slow, about 2 minutes per ground when two runs overlap). Measured so far: about 950 draw calls on every ground, 580k to 770k triangles (Kolkata 962 and 772k, London 946 and 584k, Melbourne 947 and 773k, Sydney 948 and 626k). Full 72-ground table for item 6 is still to be run and written to `docs/`.
2. **`feature/derived-variation`** (local, uncommitted): `derivedProfile` in `src/groundprofile.js` now varies by a hash of the venue id (stands, gaps, tier split, overhang, concourse height, ribs, a small ring offset) and tints structure colours from the venue's bowl, roof (`roofTint`) and accent colours; 40 grounds (was 30; the 10 medium roofed grounds with a 5-row `low` bowl keep the single ring); signature pavilion at manchester, centurion, nottingham, cardiff, glasgow, portofspain and clock tower at birmingham (`sigColor`, `brickHex` on `buildPavilion`). `tools/venues.cjs` takes `PORT`, `TIME`, `CAM`, `VIEW`. 594 tests pass. **Still to do:** before and after budget (`before.json` from main on port 5199, `after.json` from a build in a scratch dir on 5200 with `vite preview --bypass-lock`; both full runs were still going), contact sheets (day, dusk, night, Classic and Broadcast: melbourne, mumbai, manchester, sydney, chennai, lahore, cardiff, hyderabad, birmingham, glasgow, plus a ring and a partial roof), geometry check, `?flat` and `?plain`, determinism Quick and Broadcast, smoke, then CHANGELOG, PROJECT_STATE "Hand-built detail" row, commit, push.
3. **`feature/skyline-landmarks`** (not started, from `main`): his prompt: every ground gets a recognisable landmark. Decided: his suggested list of existing ids (hobart bridge-arch, centurion tall-needle, canberra domed-hall, darwin sail-hotel, southampton spire, portelizabeth clock-tower, hongkong tall-needle, dhaka domed-hall, bloemfontein town-hall-tower, glasgow spired-cathedral, guyana church-spire, portofspain dome, kingston clock-tower, paarl church-spire, eastlondon town-hall-tower, hamilton spire, napier church-spire) plus new small builders `gopuram` (chennai), `windmill` (barbados, antigua), `minarets` (chittagong), `cable-car-mast` (wellington), `stupa` (galle); no second landmark for the 37 grounds that already have one. My count found 18 grounds with none by a stricter generic list (barbados galle centurion chennai darwin southampton portelizabeth hongkong antigua dhaka napier glasgow guyana chittagong portofspain eastlondon wellington hamilton), so re-run the count and tell him where it differs from his 23. New ids go in `LANDMARK_IDS` (`src/skyline.js`) and `BUILD` (`src/backdrop.js`); add a guard test; budget and contact sheets as in his prompt.
**After the venue work: player graphics next (Sego, 2026-12-15, his weakest visual area).** Ask scope questions first; start from PROJECT_STATE roadmap item 17 and its "Before spending on player meshes" note.
**Added to `feature/skyline-landmarks` (Sego, 2026-12-15):** moving life in the sky and water, besides the landmarks: birds, a distant aircraft or blimp, and boats on the sea and river strips, crossing at different depths (see `docs/reviews/2026-12-12-outside-reviews.md`, the birds paragraph). Visual only: `Math.random` and wall-clock-free animation, never the sim's `rand`; respect Reduced motion; no draw-call growth beyond a few instanced sprites or meshes; off with `?flat` and `?plain`; not at night for birds; keep clear of the sim and of the replay. Clouds already exist (`src/stadium.js`). Ask any scope questions (how many, which grounds have boats, aircraft or blimp) when the branch starts.
**Also added to `feature/skyline-landmarks` (Sego, 2026-12-15, TV feel; the game is positioned as a TV programme):** aviation lights (blinking red on the tallest towers at dusk and night), a tiny Broadcast camera sway (off under Reduced motion), a pavilion flag and bunting on the roof edge, ring-road traffic (a few instanced cars outside the stands), a **team line-up flash card** at the start of the game (the intro already shows the two team cards and the opening batters and bowler: check `fillIntro` and `src/gfx.js`, do not duplicate them), and a **venue flash card** with small details about the place (`src/venuecard.js` and `src/menuinfo.js` already hold ground facts for the menu: reuse them; fictional facts only; shown in the intro or at the first ball, dismisses itself, off with the Broadcast graphics setting). All visual only: no sim change, no `rand`.
**Later 'broadcast' release (roadmap, not scheduled; Sego picked all four, 2026-12-15):** delivery speed readout (km/h after each ball), replay package (branded wipes, alternate angles, ball tracking after bowled and lbw, slow-motion on wickets: items 7, 9, 10), between-overs graphics (worm and Manhattan charts, a 'next over' bumper, a channel bug: item 8 and the over-break card), cable-cam on sixes (Broadcast camera only; the camera is sim-affecting so check what is logged).
Run browser tools one at a time: overlapping runs crashed with "browser closed".

## Next: start here
**v8.23 left:** his hand-play notes (leg-side catches, short balls, AI placement) decide any retune. Still open from his list: none, all six notes are in the build.

**The `main.js` split is stopped (Sego, 2026-12-15).** Camera, replay, screen flows, delivery and fielding are not scheduled and the 500-line goal is dropped (`docs/plans/v8.24-split-main.md` section 8). Back to the cheap rule: move an area into `src/game/` only when a feature has to change it, inside that feature's release (same gates; the narrow `ctx` pattern in `hudscore.js` and `keys.js`: getters read at the moment of use, never copies, setters only where the code assigns). Do not offer a refactor release.

**Next: wait for his hand-play notes before building.** He plays v8.23 to v8.26 (the learning bowler on Medium and Hard: does it feel fair, is the "Bowler has noticed" strip right, are the counters too harsh or too rare). Then retune from his notes (`COUNTER` in `src/learn.js`, the `1.1` factor and 75% cap in `learnUse`, `HALF_LIFE`). Open from him: **he says he has never won a DRS appeal.** Ask which review (lbw or caught-behind, batting or bowling). In `src/drs.js` a review wins only if the umpire's call was wrong, `UMPIRE_LEAN` 0.1 favours "out" calls, umpire's call keeps the decision, and `offerReview` offers a review only for in-line pad balls within 0.45 m or a real nick; DRS was judged fine on 2026-12-11, so do not change `UMPIRE_LEAN` / `UMPIRE_SIGMA` without his word. If nothing is wrong, the likely answer is that the reviews on offer are mostly right.

**Roadmap order after that** (`PROJECT_STATE.md`, ask scope questions first): 3 record his boundary rate, 4 volume slider, 6 profile the 72 grounds, 7 to 10 replay wipes, worm and Manhattan charts, ball tracking after bowled and lbw, more replay angles; 11 richer crowd audio; 12 nets drills; 13 dress single-ring grounds; 15 highlights reel; 19 touch controls (before sharing with friends and family); 20 hard balance (needs 2, 3, 14).

Offered, not yet answered:
- Lighter checks per release (looks: tests, build, pictures; gameplay: tests, build, determinism, balance on two seeds with 20 matches). Sego asked to skip some; he has not confirmed this rule.
- A PR review agent on GitHub (advised: wait until friends send feedback).
- `pages.yml`: give the Pages artifact a per-attempt name so "Re-run jobs" works after a failed deploy.
- Replaying a bug report with `?replay=last` adds that match to the win/loss record again.

## Working rules (from Sego)
- **Ask scope questions before building**, and ask for his hand-play notes before retuning anything.
- One feature branch per release, handoff edits included. Commit and push it; he raises and merges the PR. Never push or merge `main` unless he asks.
- Version bump and docs pass when he asks: `src/version.js`, `package.json`, the first two `"version"` lines of `package-lock.json`, `CHANGELOG.md`, `README.md`, `QUICKSTART.md`, `PROJECT_STATE.md`, this file.
- Gates for code moves and sim changes: `node tools/fingerprints.cjs` (14 must match; `WRITE=1` only for an intended change; `V8OFF=x` runs them with a switch off to prove it restores the reference) and `node tools/balancecheck.cjs` (seeds 3 and 11), both after `npm run build && npx vite preview --port 5199`; never rebuild `dist` while they run.
- Per release: `npm test`, `npm run build`, determinism at Quick and Broadcast, `node tools/smoke.cjs` (through the intro, fails on console errors). Say plainly what was not verified.
- Sim changes run on sim time, keep replays matching, pass determinism, get a `V8OFF=` switch and are re-measured with `tools/balance.cjs` on two seeds. Visual randomness (`Math.random`) never uses the sim's `rand`.

## Decisions already made (do not re-ask)
- Code-generated assets only; no third-party file ships (`ASSET_MANIFEST.md`).
- 72 fictional grounds as data; leagues are International plus Indian, Australian, English (county names), Caribbean, South African and New Zealand T20 (the internal id of the Indian one is still `ipl`); all franchises and players fictional.
- Licence: all rights reserved, because he has other games in mind (Sego, 2026-12-13; replaces PolyForm Noncommercial, which v8.17.0 shipped with). He withdrew that v8.17.0 licence too (2026-12-13, in v8.20's `LICENSE`).
- Fielding and running stay AI-controlled. Keyboard only until touch controls (roadmap item 19).
- No effects on/off switches and no published hardware requirements (Sego, 2026-12-13: ignore both).
- Fatigue and workload are dropped. Pitch wear is off by default (Sego, 2026-12-13).
- Cut scenes show players only from far (Sego, 2026-12-13): the player graphics do not hold up close.
- The "Get ready" card dismisses itself (Sego, 2026-12-13).
- Camera mode is sim-affecting and logged in the event log.
- DRS plays fine (2026-12-11): leave `UMPIRE_LEAN` / `UMPIRE_SIGMA`.

## Hand-play status
- Fine: intro, helmet size, replay and timing readout, the ball in the hands, a leg bye (2026-12-13).
- Not yet played: a series through, the save code, byes, the challenges; the franchise leagues, the sixteen v8.12 grounds, the H-panel ball marker.
- Fine: v8.15 and v8.14 (2026-12-13), tutorial, DRS, v8.2 and v8.3, left-handers (v8.9), menu (v8.8), umpire and keeper fixes.
- Never confirmed: commentary ticker, crowd audio, HUD quick fixes, nets hints, intro cards, v8.10 and v8.11 looks.
- Open notes, ask for a repro: **intro glitch (2026-12-15, seen once, not reproducible):** during the intro, in the middle of the pitch, something like the bowler running with only the shoes visible; I looked at the code (bowler is held at `bowlerStart` in the intro, off stage at y=-60 only in menu/toss) and found nothing; ask for ground, camera, and which side bats if it shows again. Difficulty on the scoreboard (end of the Overs line, since v8.22) was noted as missing, then he saw it and said ignore.
- Open notes, ask for a repro: ground flicker (where, which ground; `?plain` turns off the `wearOut` texture); less marker time after a no-ball (free-hit ball? which pace?).
- Parked by him: the chasing AI not slogging. Hard AI boundary share was unparked 2026-12-12.

## Tools and hooks
- **Balance:** `npm run build && npx vite preview --port 5199`, then `PORT=5199 DIFFS=medium SEED=3 node tools/balance.cjs 30` (about 2 minutes; identical for the same build, about +-2 points of noise after a sim change; the test bot bowls and bats, so do not tune against its own batting, which hits about a third of balls for four or six). Never rebuild `dist` while a run uses it. Stop the preview server you started, by its process id.
- **Determinism:** `OVERS=2 PORT=5199 node tools/determinism.cjs` (`CAM=classic|broadcast|switch`, `PACE=quick|normal|relaxed|broadcast`). Run it at Quick and at Broadcast after changes to pacing or timing.
- **Contact sheets** (all need the preview server and `npx playwright install chromium`): `tools/batshots.cjs` (shots, footwork, moods, and the v8.2 mistimed shots: `driveEarly`, `driveLate`, `topEdge`, `toeEnd`, `missEarly` and so on; pass `front` as the camera), `tools/bowlshots.cjs` (actions, reactions; the first frame of each sheet is a tool glitch), `tools/poses.cjs` and `tools/fieldshots.cjs` (fielders), `tools/venues.cjs` (grounds), `tools/shots.cjs`.
- **Headless autoplay:** `dbg.noRender = true`, `dbg.fixedDt = 0.02`, `dbg.stepsPerTick = 80`, `dbg.autoplay = true`, `dbg.skipIntro = true`, `dbg.toss = { userWins: true, decision: 'bat' | 'bowl' }`, then `__cricket.start({...})`; Playwright flags `--use-gl=swiftshader --enable-unsafe-swiftshader --no-sandbox`. Rendered runs are slow (4 to 17 fps): use short matches and poll for state. When the user bowls, the test bot picks line, length, pace and ball itself; `dbg.bowlPlan = { line, length, pace, ball }` fixes them.
- **Hooks:** `__cricket.dbg` (`catchLog`, `spills`, `noGapAI`, `aiTune`, `v8off`, `hitT`, `skipIntro`, `autoplay`, `toss`, `bowlPlan`), `.aiFieldReason`, `.fieldNow`, `.aiProfile`, `.aiCaptain`, `.batters`, `.strikerRig`, `.bowlerAnim`, `.bowlerPose`, `.lastRating`, `.pitchReport`, `.condMul`, `.setupNow`, `.setupHist`. More in `QUICKSTART.md`.
- macOS: `sed -i` needs a suffix argument; use Python for multi-line edits.
- `V8OFF` switches (comma list for `tools/balance.cjs`; `dbg.v8off` in the page): `autoready,brace,breakscene,byerun,catchmove,charts,commentary,drs,elev,field,fit,gather,gfx,keeper,learn,lefty,loftcarry,menace,mishit,mistime,newshots,partnership,placement,post,powerplay,relcost,release,ritual,setup,sixcam,throw,timing,turnback,turnease,umpire,wear`.
- Balance noise is large for wicket counts (+-15 on 30 matches): compare two seeds before believing a difference.
- Do not use `sleep` in the shell here (it is blocked).

## Pitfalls
- Balance noise is bigger than it looks: runs of the same code differed by up to 0.7 RR and 3 boundary points on AI batting, so compare two seeds and ignore differences inside that. `tools/balance.cjs` now prints `risky` and `turned` (v8.3).
- Long runs: launch with `nohup bash -c '...' &` writing to a file in the scratchpad plus a `DONE` line, then a Monitor on that line; the task-complete notice only means the launcher shell exited. A fixed `?seed=` repeats matches in a loop, so use `tools/balance.cjs` for samples.
- `window.__cricket.camOverride` does not move the Broadcast camera, so close-up screenshots of the bowler failed; `tools/bowlshots.cjs` drives the rig directly and does not show the ball. A real-game close-up still needs a new hook.
- The ball mesh is drawn in the bowler's hand during the run-up (v8.2, `IN_HAND_SCALE`) and blends onto the sim path at release; the sim's release point is fixed at (0.2, 2.1, -9.5) and must not move.
- When replacing a block of PROJECT_STATE or any doc by `index()` ranges, check what sits inside the range: a v8.2 edit once deleted the v8.5 checklist.
- Short balls reach the bat at only about 0.75 m, so use the pitching point (`pitchLen`), not height at the bat, to tell lengths apart.
- The home camera is 7 m behind the stumps, so anything behind the batter is off-screen; `hitCameraTarget` in `src/framing.js` handles the hit camera.
- Effects (hit-stop, slow-mo, shake) are off in headless autoplay; `dbg.fx = true` forces them for screenshots. A rendered screenshot run needs `dbg.skipIntro = true`. Test the intro path of bowl-first matches with `skipIntro` off (v7.7.5 froze there).
- A landmark id must be in `LANDMARK_IDS` and the `BUILD` table in `backdrop.js` or it is silently skipped; surfaces closer than about 10 cm at 300 m z-fight.
- Wall-clock timers in play must use `simAfter` / `simNow()`.
- Run `node --check src/main.js` after every edit.
- Autoplay runs cannot be replayed (the bot's inputs are not logged): test replays with real key events, as `tools/determinism.cjs` does. In a fresh browser profile the how-to-play cards take every key: add `?notutorial`.
- Challenges are one innings with no toss; one with a target gets a made-up first innings, so code that reads `match.innings[].log` must allow for it.
- A new way to open, close or pause something during play must be logged (`logInput`), or bug-report replays drift. A new setting that survives from one match to the next and changes the sim goes in `env.carry` (`beginRun`).
- Change `state` only with `setState`; a new transition needs a line in `src/states.js`, or the smoke run fails.
- Never set `rotation.y` alone on a node a replay may have restored (use `squareUp`).
- `deliveriesBowled` is already 1 when `endIntro` runs: test "first ball" with `<= 1`.
- Check `git ls-files test/` before adding a test file, so none is overwritten.
- For ground screenshots use `tools/venues.cjs` (`IDS=a,b`, pass an existing output folder); it waits for the run-up. A screenshot taken right after `__cricket.start` is black.
- `tools/balance.cjs` counts a match as unfinished after 240 s of wall time: do not run other browser work beside it.
- A headless match passes the result cut scene in a few frames; catch it from `dbg.afterTick`, not by polling.
- A deploy waits for the browser checks (about 12 minutes); a newer push to `main` cancels the older run.
- A failed Pages deploy needs a fresh run (Run workflow on `main`), never "Re-run jobs".
- Use `?quality=standard` for screenshots; `?flat` is the look A/B switch.
