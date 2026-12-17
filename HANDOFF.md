# Handoff: start here in a fresh context

The single current handoff. Keep it short and current: replace old state instead of stacking it. History is in `docs/archive/` and `CHANGELOG.md`. Then read `PROJECT_STATE.md` (architecture and roadmap) and `QUICKSTART.md` (commands).

**Live build (GitHub Pages, from `main`):** https://swagatamsarkar.github.io/prime-time-cricket/

Sego is a hobbyist who plays on a MacBook Air M2 and reports by hand-play. He works directly in this folder in VS Code. Repo `SwagatamSarkar/prime-time-cricket` (local folder `prime-time-cricket`). Read a file before you overwrite it, and do not delete anything he has not asked about.

## State (2026-12-17)
- **v9.2.0 "Xbox pad"** is on `feature/v9.2` (see Next, item 2). **v9.1.0 "Touch polish"** (on top of v9.0.0 share links, daily match and phone follow-ups) is merged to `main` (Pages deploys in about 12 minutes; check the run succeeded). Keyboard sim unchanged (15 fingerprints identical), 718 tests. Built: **Daily match** card and **share links** (`src/modes/share.js`, glue in `src/menu/ui.js`: `enterShared`, `leaveShared`, `copyLink`, `openDaily`; a loaded setup replaces `cfg` only while the setup screen is open and is never saved); replay phone zoom (`replaycontrol.js`); `TAP_ASSIST` on (tap on a ball on the pads asks for the flick; `V8OFF=tapassist`); phone buttons from Sego's first Safari notes (Menu with a second tap to leave, Pause, Stance, Field, Full screen, Review in the DRS window, Defend as a one-ball latch); keyboard-or-phone hint wording (`dual()` in `src/core/hints.js`, CSS `.kb` and `.ph`); the between-overs worm and a thicker pressure bar now show on phones. README screenshots retaken; old `docs/archive/HANDOFF_*` files and the merged feature branches deleted.
- **Hand-played:** desktop only ("looking good", 2026-12-17). **Not checked on a real phone:** every phone item above, especially the new top-right button row (Menu, Pause, Full) against the scoreboard, the worm on the over card, the Defend latch, the tap-on-pads flick, the DRS Review button, Add to Home Screen fullscreen on iPhone (the page cannot go fullscreen in Safari itself). Also not checked by eye: the Daily and share-link screens on a phone.
- **Known intermittent:** `ONLY=touch node tools/mobile.cjs` sometimes logs "a plain pointer press was logged" (a `pd` after the bowling release) while the replay still matches; it passed on other runs. Cause still unexplained; the tool may be tapping the canvas right after Release. Run browser tools one at a time and give them long timeouts (the touch pass takes about 5 minutes; smoke about 6; a `timeout` that is too short shows up as "browser has been closed").
- **Share links and the daily match carry setup and seed only.** Pace, DRS and the other rules come from the player's own settings, so a seed repeats exactly only with the same settings and build. Daily match: international sides, 5 or 10 overs, medium difficulty.
- **Why:** the goal is friends and family, mostly on phones, then laptops; Xbox later. Friends' feedback is the scarcest input.
- **Sego's boundary rate** now records itself (home record panel, "Your boundaries"). It is early until about 120 balls. Read it from him before any balance retune; it replaces the 15 to 20% target. Medium AI batting is about 13 to 14% boundaries after the v8.33 tuning.
- **Layout leftovers at 390 px high (could not fix by CSS alone):** transient broadcast cards (the innings title card, "New batter") can still overlap the scoreboard while they show; the live wagon card can sit over the result card; the result card and nets panel scroll rather than fit.
- **Not yet checked by Sego:** v8.33 tournament flow end to end, a league played through, 20 teams in the Quick-match list, the new grounds on screen, sim 5 and 10, the three tuning changes; the overthrow, save code, a series, byes, keeper wide step, challenge targets, commentary ticker and crowd audio; the flyover on a real phone; landmarks and skylines at most grounds; M2 frame times with v8.30 scenery.
- **Open from him:** the keeper "crab walk" back from the outfield (could not reproduce: ask for the exact moment before changing `keeper.walk` in `src/game/view/frame.js`); he says he has never won a DRS appeal (ask which review; `UMPIRE_LEAN` / `UMPIRE_SIGMA` stay as they are without his word); the `?toon` outline (about 540 extra draw calls); player work, if any, is body only (faces do not show in Broadcast).
- **A Broadcast determinism run has failed once in a while and passed on rerun** (cause unknown). Run browser tools one at a time. It passed first time in v8.34.
- Known gaps: a swing that misses and hits the pad shows the LBW call only, with no timing; one in about nine forced overthrows is not thrown back before the next ball; a tied tournament knockout you play gets a winner from the seed unless the match plays its own super over; no tournament awards or player stats; `tools/balance.cjs` once hung (run it with a time limit); replaying a bug report with `?replay=last` adds that match to the record again (the boundary tally ignores replays).
- v8.20 decisions: AI plays both sides in a sim; a sim starts only by a logged input, and anything that waits for the user in a match must also be answered while `simming` is set.
- Series decisions: Sego picks the ground per match; overs and difficulty may change between matches, teams may not; it stops once decided; an unfinished match restarts from the toss; the code holds no settings; import replaces after showing both.
- Saved in the browser (`localStorage` only): settings, record (`cricket-record-v5`, now with `faced` and `bounds`), challenges, series, tournament, last match log, tutorial seen. The `-----BEGIN CRICKET LOG` marker and `window.__cricket` keep their old names on purpose.

## v9.1.0 shipped (merged to `main` 2026-12-17; layout only, sim untouched)
Built, checked by emulated phone pass (`tools/mobile.cjs`, passes) and screenshots, **not on a real phone**: result card in two tabs (Summary | Details) on phones; batting nets in three pages (More n/3); innings card, over card and Get ready card moved clear of the scoreboard and one at a time (CSS `:has`); live wagon card hidden while the result card shows; coach line wrapped to the centre gap; "New batter" strip clear of the Stance button; menu header Full pill (`#btn-full`); version, Day and Sound pills hidden during phone play; Next challenge hint reads "Tap Next challenge to go on."; note that desktop is the best way to play (title screen and `docs/PLAYTEST.md`). Not built (left for later, they touch the sim): Advance for spin, left-handed layout, Easy window, back-dating, `PHONE_ZOOM` tuning.
**Sego's decisions (2026-12-17):** Xbox support (gamepad plus controller-navigable menus) is **v9.2**; the playtest wave moves to v9.3. Xbox has no touchpad; it is the Gamepad API in Edge. He has not yet played v9.0 on a phone.

## Next: start here
1. **Sego's phone notes so far (2026-12-17, iPhone):** overall much better; one complaint, the ambient crowd noise sounded like static (desktop too). v9.2 softened the bed (darker, quieter, slow swell); **he has not heard it yet**: ask. Default Crowd is already Low; Settings, Crowd, Off removes it. Still ask for the rest of the phone checklist: the "Not checked on a real phone" list in State, the v9.1 items, tap and swipe feel, the bowling strip, `?pzoom=`, frame rate (write into `PROJECT_STATE.md`), Broadcast mirror, the notch. Anything he finds comes before new work.
2. **v9.2.0 Xbox pad is built on `feature/v9.2` (not merged).** Pad map to key events (`src/core/pad.js`, `src/game/input/padlayer.js`), D-pad focus ring (`padnav.js`), `body.pad-on` TV layout and A/B/X/Y hints (`padlabels.js`, CSS at the end of `index.html`), clipboard features hidden on pad. `node tools/padcheck.cjs` drives a fake pad (menu, pause, help). **Needs his Xbox:** a real pad's layout, WebGL speed on Low, and audio unlock (a gamepad press may not count as a user gesture for Web Audio, so sound could stay silent; fix would be a Press-A-for-sound card). **Not built:** the toss card is in the focus ring but never seen in a browser check (`padcheck` does not reach it); focus ring is untested in the nets pages and result tabs; key names in prose and canvas text are not rewritten; the in-play HUD is not scaled; no pad-on until the first press; rumble; bug report on Xbox (hidden).
3. **Then:** v9.3 playtest wave; the leftover touch items (Advance for spin, left-handed layout, Easy window on phones, back-dating the swing to touch-down, `PHONE_ZOOM` tuning) need the fingerprint and balance gates, so pick them after his phone notes (phones first, then laptops; `docs/PLAYTEST.md`). High quality (22), Career (23), signature buildings (16), richer crowd audio (11) are "later". Full list: `PROJECT_STATE.md`, "Next items".
4. **Where the touch code is:** pure `src/batting/touchshot.js` (`touchFlags`, `TAP_ASSIST`), `src/batting/gesture.js`, `src/core/touch.js`; game side `src/game/input/touchact.js` (`applyTouch`, shared by live touch and replay in `src/game/flow/results.js` `deliverReplay`) and `touchlayer.js` (pointer layer, the button row, the `sync` loop that sets `t-bat`, `t-aim`, `t-play`, `t-review`); `src/game/view/layout.js` (`touch-only`, `ios-browser`, `can-full`); CSS at the end of `index.html` scoped to `body.touch-only`; `?touch` forces touch mode on a desktop. Menu, Pause, Stance, Field and Review work by dispatching the real keys (Esc, P, Q/E, F, R), so they are logged as `kd`/`ku` and replay like keys. Gates: `npm test` (718), `node tools/fingerprints.cjs` (15), `node tools/smoke.cjs`, `ONLY=touch node tools/mobile.cjs` (needs `npm run build && npx vite preview --port 5199`; `main.js` has a line ceiling in `test/split.test.js`, so new game code goes in `src/game/`).

Offered, not yet answered:
- Lighter checks per release (looks: tests, build, pictures; gameplay: tests, build, determinism, balance on two seeds with 20 matches). Sego asked to skip some; he has not confirmed this rule.
- A PR review agent on GitHub (advised: wait until friends send feedback).

## Working rules (from Sego)
- **Ask scope questions before building**, and ask for his hand-play notes before retuning anything.
- One feature branch per release, handoff edits included. Commit and push it; he raises and merges the PR. Never push or merge `main` unless he asks.
- Version bump and docs pass when he asks: `src/core/version.js`, `package.json`, the first two `"version"` lines of `package-lock.json`, `CHANGELOG.md`, `README.md`, `QUICKSTART.md`, `PROJECT_STATE.md`, this file. (For v8.34 he chose only HANDOFF, CHANGELOG, version files and PROJECT_STATE, plus the README link to `docs/PLAYTEST.md`.)
- Gates for code moves and sim changes: `node tools/fingerprints.cjs` (15 must match; `WRITE=1` only for an intended change; `V8OFF=x` runs them with a switch off to prove it restores the reference) and `node tools/balancecheck.cjs` (seeds 3 and 11), both after `npm run build && npx vite preview --port 5199`; never rebuild `dist` while they run.
- Per release: `npm test`, `npm run build`, determinism at Quick and Broadcast, `node tools/smoke.cjs` (through the intro, fails on console errors). Say plainly what was not verified.
- Sim changes run on sim time, keep replays matching, pass determinism, get a `V8OFF=` switch and are re-measured with `tools/balance.cjs` on two seeds. Visual randomness (`Math.random`) never uses the sim's `rand`.

## Decisions already made (do not re-ask)
- Code-generated assets only; no third-party file ships (`ASSET_MANIFEST.md`).
- 72 fictional grounds as data; leagues are International plus Indian, Australian, English (county names), Caribbean, South African and New Zealand T20 (the internal id of the Indian one is still `ipl`); all franchises and players fictional.
- Licence: all rights reserved, because he has other games in mind (Sego, 2026-12-13; replaces PolyForm Noncommercial, which v8.17.0 shipped with). He withdrew that v8.17.0 licence too (2026-12-13, in v8.20's `LICENSE`).
- Fielding and running stay AI-controlled. Keyboard on laptops, Casual touch controls on phones (v8.36; v9.0 added Menu, Pause, Stance, Field, Full and Review buttons). The only phone mode for the rollout is Casual; full controls on phones come later. Phone play is landscape only (a rotate card in portrait).
- Xbox and phones start on Low (Sego, 2026-12-17); a phone's Low renders up to 1.5 pixel ratio. The bug report includes the full user agent (it stays local).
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
- **Phone pass (v8.34):** `OUT=dir node tools/mobile.cjs` (`ONLY=landscape|portrait`): an emulated touch iPhone at 844x390 and 390x844 walks the menu screens, the toss, bowling, the result card and the nets, checks the rotate card, touch-scroll, panel fit and errors, and writes a screenshot per step. Needs the preview server. Emulated: it says nothing about touch feel, frame rate or memory.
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
