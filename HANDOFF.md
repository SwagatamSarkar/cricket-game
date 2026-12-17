# Handoff: start here in a fresh context

The single current handoff. Keep it short and current: replace old state instead of stacking it. History is in `docs/archive/` and `CHANGELOG.md`. Then read `PROJECT_STATE.md` (architecture and roadmap) and `QUICKSTART.md` (commands).

**Live build (GitHub Pages, from `main`):** https://swagatamsarkar.github.io/prime-time-cricket/

Sego is a hobbyist who plays on a MacBook Air M2 and reports by hand-play. He works directly in this folder in VS Code. Repo `SwagatamSarkar/prime-time-cricket` (local folder `prime-time-cricket`). Read a file before you overwrite it, and do not delete anything he has not asked about.

## State (2026-12-16)
- **v8.31.0 is merged to `main`** (PR #35, b642551, 2026-12-16): the opening flyover, the portrait title fix, a 2 s hold before the first run-up, and the v8.30 landmarks, rural grounds and city skylines. Detail in `CHANGELOG.md`. The Pages deploy succeeded.
- **Earlier:** v8.29.0 and the volume slider, card fix and ground profile (PR #34) are merged and deployed. The slider has not been heard by ear or hand-played.
- **Repo:** older merged branches `feature/players` and `feature/volume-and-card` are still on the remote.
- **iOS (Sego, 2026-12-15):** item 19 (playable in iPhone Safari) is enough for now.
- **Sego plays on local `npm run dev`.** 2026-12-15: players "look fine"; urban backdrops look good; natural ones look plain (lighthouse, trees, windmill, stupa, boats and ships). Leg-side catches, bowler eyes, flash cards and daytime birds are fine.
- **Open choices for Sego:** the `?toon` outline (about 540 extra draw calls as built); v8.30 was meant to fix the plain natural scenery (Sego, 2026-12-16), so check it by his eye; do not propose a separate scenery pass. Player work, if any, is body only: faces do not show in Broadcast (Sego, 2026-12-16).
- **Ball ring (Sego, 2026-12-16):** "less time to see the ball ring after the intro cards". The ring's timing in code is the same as on any ball (`MARKER_LEAD`); the run-up was starting under the fade, so v8.31 holds it 2 s. He then checked v8.31 locally and said the changes look good.
- **Not checked:** the flyover on a real phone or by hand, and a replay of a match with it skipped; landmarks, terrain and city skylines at most grounds; M2 frame times and draw calls with v8.30 scenery, moving life and new players; aircraft, aviation lights, camera sway, bunting, flag, road cars; follow-throughs, running and wristbands in close-up; most new landmarks.
- **Not yet checked by Sego:** the overthrow; the save code; a series played through; byes; the keeper's wide step and dive; challenge targets; franchise leagues; newer grounds; commentary ticker and crowd audio.
- *(Fixed in v8.32: the reference was re-recorded.)* **`tools/balancecheck.cjs` failed on both seeds, on `main` too (2026-12-16):** v8.31 gives the same output as the old `main` (003b2c8), so `tools/balance-reference.json` (from v8.24) is stale, probably since the v8.26 learning bowler (not confirmed). Ask Sego before rewriting the reference. Fingerprints are identical.
- **A Broadcast determinism run has failed once in a while and passed on rerun** (twice "browser closed"; once on the players work "the recorded match did not finish (state menu)", then three passes). Cause unknown. Run browser tools one at a time.
- **Balance target:** Sego's own boundary rate (not yet recorded) replaces 15 to 20%; Medium feels about right to him.
- Known gaps: a swing that misses and hits the pad shows the LBW call only, with no timing; one in about nine forced overthrows is not thrown back before the next ball; one local `tools/balance.cjs` run hung (run it with a time limit). The replay fix covers the first ball of an innings; if a later ball sticks, ask which.
- v8.20 decisions: AI plays both sides in a sim; a sim starts only by a logged input, and anything that waits for the user in a match must also be answered while `simming` is set.
- Series decisions: Sego picks the ground per match; overs and difficulty may change between matches, teams may not; it stops once decided; an unfinished match restarts from the toss; the code holds no settings; import replaces after showing both.
- Saved in the browser (`localStorage` only): settings, record (`cricket-record-v5`), challenges (`cricket-challenges-v1`), series (`cricket-series-v1`), last match log, tutorial seen. The `-----BEGIN CRICKET LOG` marker and `window.__cricket` keep their old names on purpose.
- **Next after v8.33.0: the 'broadcast' release** (see Next: start here, part 2).

## Next: start here
**Two things, in this order: (1) finish v8.33.0 on `feature/tournament`, (2) then the "broadcast" release.** Ask Sego's hand-play notes on v8.33.0 before starting (2).

### (1) v8.33.0, branch `feature/tournament` (not merged; Sego wants all docs bumped before it merges to `main`)
Sego's scope answers (2026-12-16): the international cup and franchise leagues from one format engine; the cup is a full World Cup (16 sides, 4 groups of 4, a Super stage of two groups of 4, semi-finals, final); other sides' matches are instant, from ratings; one tournament and one series saved side by side; overs fixed for the tournament, difficulty and time of day per match, grounds by fixture; awards and player stats are a later spike; competition names invented. A cup has a **host country** chosen at the start (India, England, Australia, South Africa, New Zealand, Pakistan, Bangladesh, USA or West Indies): matches spread over its grounds, semi-finals and final on the biggest. A league plays at each franchise's home ground. A **World Cup Qualifier** comes later: `cupLeftOut(user)` gives its field (the four lowest-rated sides). Reset: "Abandon tournament" on the tournament screen (two clicks; it clears only the tournament).

**Committed on the branch** (`git log`): ten new international sides (IRE, ZIM, NED, SCO, NAM, USA, CAN, UAE, KEN, ITA: 20 in all, each with a home ground and crowd bias) and eight new grounds (Amsterdam, Windhoek, Nairobi, Rome, Dallas, New Jersey, Charlotte, San Francisco: 80 in all); `src/modes/tournament.js` (pure, tested; only the setup, seed and the user's results are saved, the rest is rebuilt; key `cricket-tournament-v1`, also in the save code); glue `src/game/flow/tournament.js`; screen in `src/menu/ui.js` with HTML text from `src/menu/tournamentview.js`; `?seed=` fixes a tournament's draw; fingerprint scenario `tournament-match` (15 now).

**Done but NOT yet committed** (working tree; run `git status`):
- **Sim 5 or 10 overs** (Sego asked): keys **J** and **K**, buttons in `#simbar` shown only when more overs than that are left (`SIM_OVERS`, `simOversUseful` in `src/match/sim.js`; help panel updated). Logged like the other sim keys.
- **All six franchise leagues** in the tournament menu (menu choice "League", then a league select; the engine already took any league).
- **Hand-play notes from Sego (2026-12-16), changed but not balance-checked or seen:** (a) the Medium bowler adapts too little: `NOTICE_HEAT` 1.2 to 0.9, new `NOTICE_SPAN` 2.0 (was 2.8), Medium `fieldAdapt` 0.35 to 0.55 (`src/ai/learn.js`, `src/match/match.js`); (b) pace short balls punished too easily: `shortMenace` starts at 19 m/s (was 22) over 8 (was 9), edge 1.5, mishit 0.3, quality 0.25, speed 0.22 (`src/batting/batting.js`; `V8OFF=menace` still turns it off); (c) the venue name now lies on the outfield behind the bowler, in the middle (`splashPlacement`: 42 m beyond the pitch centre, 14 m wide), not to the right of the pitch: **look at it in the Broadcast intro**.

**Still to do before the PR:**
1. **Keeper crab walk (Sego: "while walking from the outfield back to his position before the next ball").** Not found yet. The walk is `keeper.walk` in `src/game/view/frame.js` (about line 112, mode `run`, heading set to the travel direction each frame, `snapTurn`), started in `resetFielders` (`src/game/flow/matchsetup.js`, only when he is more than 0.8 m off in z). He is snapped home when the bowler starts running in. Measure first: log his heading against his movement direction while `keeper.walk` is true (autoplay, `window.__cricket.keeper`), and check what `animation.js` reads for lateral speed (`latV`) and the side-step shuffle (line about 1064) before changing anything.
2. **Balance on two seeds** (`DIFFS=medium SEED=3` and `SEED=11`, 30 matches, with a time limit) for the learning and menace changes against `tools/balance-reference.json`; Sego's target is Medium boundary share about 15 to 20% (he finds Medium about right but too easy to hit sixes). The fingerprints will change from these two edits: if the balance is acceptable, `WRITE=1 node tools/fingerprints.cjs` once, say so in the changelog.
3. **Gates, one browser tool at a time** (a smoke run on a loaded machine timed out in `bat-classic` with state `result`: rerun it alone before believing it): `npm test` (658+ pass), `npm run build`, fingerprints, `tools/smoke.cjs`, determinism at Quick and Broadcast (Broadcast passed on the first tournament commit).
4. **Version bump to 8.33.0 and the docs pass** (Sego asked for every doc to be updated for the new features before merging): `src/core/version.js`, `package.json`, the first two `"version"` lines of `package-lock.json`, `CHANGELOG.md` (new entry: tournaments, host country, ten teams, eight grounds, sim 5/10, leagues, the three tuning changes, what was and was not checked), `README.md` (title and version; Modes: tournaments, 20 international sides, 80 grounds in 25+ countries, sim 5 and 10 overs; controls table: J and K), `QUICKSTART.md` (a Tournament section like the Series one, the new `tournament` hook on `window.__cricket`, `?seed=` for a tournament, the new fingerprint count), `PROJECT_STATE.md` (architecture rows for `src/modes/tournament.js`, `src/game/flow/tournament.js`, `src/menu/tournamentview.js`; "72 grounds" becomes 80; the roadmap), `src/README.md` (the `modes/` row), this file. Check numbers in the docs: "72 grounds", "ten teams", "14 fingerprints" and test counts.
5. Commit and push `feature/tournament`; Sego raises and merges the PR, then check the Pages deploy.

**Not checked by hand-play:** the tournament menu flow, the result card text, a cup and a league played through, abandon, the save code with a tournament, 20 teams in the Quick-match team list, the new grounds on screen, sim 5 and 10, and all three tuning changes. Known gaps: a tied knockout you play gets a winner from the seed unless the match plays its own super over; no awards or player stats.

### (2) Next release: "broadcast" (branch `feature/broadcast`, from `main` after the PR above is merged)
Sego picked all four (2026-12-13) and confirmed it is next (2026-12-16): **delivery speed readout, replay package (roadmap 7, 9, 10: wipes, worm and Manhattan charts, ball tracking after bowled and lbw, more replay angles), between-overs graphics (roadmap 8), cable-cam on sixes.** Nothing is built. **Ask the scope questions first** (suggested answers in brackets):
1. Order? [speed readout, between-overs graphics, replay package, cable-cam last because the camera is sim-affecting]
2. Speed readout: where, which balls, units? [every ball, beside the ball marker or on the delivery card, km/h (`displayKmh` exists), no mph]
3. Between-overs graphics: what to show? [an over summary card: runs and wickets in the over, run rate, required rate in a chase, partnership, next bowler; skippable; not while simming]
4. Replay package: which parts first, and which new angles? [wipes between the live ball and the replay, ball tracking after bowled and lbw, then two more angles; charts last]
5. Cable-cam: sixes only, Broadcast only, switchable in Settings? [yes to all three; log the camera mode as `env.cam` and any camera input in the event log (`INPUT_KINDS` in `src/core/eventlog.js`), keep it out of the sim's `rand`]
Look at `src/camera/` (`broadcast.js`, `framing.js`, `flyover.js`, `cutscene.js`), the replay code (`src/game/view/replaycontrol.js`, `ballReplay`), and `src/hud/` before answering. A replay or camera change that touches the sim needs the determinism run at Quick and Broadcast, the fingerprints (`V8OFF=` switch) and a balance check.

**Also open:** he has played up to v8.29 locally; still no feedback on the learning bowler beyond the 2026-12-16 note above. Open from him: **he says he has never won a DRS appeal** (ask which review: lbw or caught-behind, batting or bowling; `UMPIRE_LEAN` / `UMPIRE_SIGMA` stay as they are without his word).

**Roadmap order after tournaments and the broadcast release** (`PROJECT_STATE.md`, ask scope questions first): 3 record his boundary rate, 4 volume slider, 6 profile the 72 grounds, 7 to 10 replay wipes, worm and Manhattan charts, ball tracking after bowled and lbw, more replay angles; 11 richer crowd audio; 12 nets drills; 13 dress single-ring grounds; 15 highlights reel; 19 touch controls (before sharing with friends and family); 20 hard balance (needs 2, 3, 14).

Offered, not yet answered:
- Lighter checks per release (looks: tests, build, pictures; gameplay: tests, build, determinism, balance on two seeds with 20 matches). Sego asked to skip some; he has not confirmed this rule.
- A PR review agent on GitHub (advised: wait until friends send feedback).
- Replaying a bug report with `?replay=last` adds that match to the win/loss record again.

## Working rules (from Sego)
- **Ask scope questions before building**, and ask for his hand-play notes before retuning anything.
- One feature branch per release, handoff edits included. Commit and push it; he raises and merges the PR. Never push or merge `main` unless he asks.
- Version bump and docs pass when he asks: `src/core/version.js`, `package.json`, the first two `"version"` lines of `package-lock.json`, `CHANGELOG.md`, `README.md`, `QUICKSTART.md`, `PROJECT_STATE.md`, this file.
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
- `V8OFF` switches (comma list for `tools/balance.cjs`; `dbg.v8off` in the page): `autoready,brace,breakscene,byerun,catchmove,charts,commentary,drs,elev,field,fit,flyover,gather,gfx,introhold,keeper,learn,lefty,loftcarry,menace,mishit,mistime,newshots,partnership,placement,post,powerplay,relcost,release,ritual,setup,sixcam,throw,timing,turnback,turnease,umpire,wear`.
- Balance noise is large for wicket counts (+-15 on 30 matches): compare two seeds before believing a difference.
- Do not use `sleep` in the shell here (it is blocked).

## Pitfalls
- Balance noise is bigger than it looks: runs of the same code differed by up to 0.7 RR and 3 boundary points on AI batting, so compare two seeds and ignore differences inside that. `tools/balance.cjs` now prints `risky` and `turned` (v8.3).
- Long runs: launch with `nohup bash -c '...' &` writing to a file in the scratchpad plus a `DONE` line, then a Monitor on that line; the task-complete notice only means the launcher shell exited. A fixed `?seed=` repeats matches in a loop, so use `tools/balance.cjs` for samples.
- `window.__cricket.camOverride` does not move the Broadcast camera, so close-up screenshots of the bowler failed; `tools/bowlshots.cjs` drives the rig directly and does not show the ball. A real-game close-up still needs a new hook.
- The ball mesh is drawn in the bowler's hand during the run-up (v8.2, `IN_HAND_SCALE`) and blends onto the sim path at release; the sim's release point is fixed at (0.2, 2.1, -9.5) and must not move.
- When replacing a block of PROJECT_STATE or any doc by `index()` ranges, check what sits inside the range: a v8.2 edit once deleted the v8.5 checklist.
- Short balls reach the bat at only about 0.75 m, so use the pitching point (`pitchLen`), not height at the bat, to tell lengths apart.
- The home camera is 7 m behind the stumps, so anything behind the batter is off-screen; `hitCameraTarget` in `src/camera/framing.js` handles the hit camera.
- Effects (hit-stop, slow-mo, shake) are off in headless autoplay; `dbg.fx = true` forces them for screenshots. A rendered screenshot run needs `dbg.skipIntro = true`. Test the intro path of bowl-first matches with `skipIntro` off (v7.7.5 froze there).
- A landmark id must be in `LANDMARK_IDS` and the `BUILD` table in `backdrop.js` or it is silently skipped; surfaces closer than about 10 cm at 300 m z-fight.
- Wall-clock timers in play must use `simAfter` / `simNow()`.
- Run `node --check src/main.js` after every edit.
- Autoplay runs cannot be replayed (the bot's inputs are not logged): test replays with real key events, as `tools/determinism.cjs` does. In a fresh browser profile the how-to-play cards take every key and freeze the game: add `?notutorial`.
- During the flyover any key or tap is consumed (`press` only jumps to the play view), so a script needs two presses to skip the intro. A Playwright click on a toss button that is disappearing waits 30 s unless given a short timeout.
- Challenges are one innings with no toss; one with a target gets a made-up first innings, so code that reads `match.innings[].log` must allow for it.
- A new way to open, close or pause something during play must be logged (`logInput`), or bug-report replays drift. A new setting that survives from one match to the next and changes the sim goes in `env.carry` (`beginRun`).
- Change `state` only with `setState`; a new transition needs a line in `src/core/states.js`, or the smoke run fails.
- Never set `rotation.y` alone on a node a replay may have restored (use `squareUp`).
- `deliveriesBowled` is already 1 when `endIntro` runs: test "first ball" with `<= 1`.
- Check `git ls-files test/` before adding a test file, so none is overwritten.
- For ground screenshots use `tools/venues.cjs` (`IDS=a,b`, pass an existing output folder); it waits for the run-up. A screenshot taken right after `__cricket.start` is black.
- `tools/balance.cjs` counts a match as unfinished after 240 s of wall time: do not run other browser work beside it.
- A headless match passes the result cut scene in a few frames; catch it from `dbg.afterTick`, not by polling.
- A deploy waits for the browser checks (about 12 minutes); a newer push to `main` cancels the older run.
- A failed Pages deploy needs a fresh run (Run workflow on `main`), never "Re-run jobs".
- Use `?quality=standard` for screenshots; `?flat` is the look A/B switch.
