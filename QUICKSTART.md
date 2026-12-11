# Quick Start

Live build (GitHub Pages, from `main`): https://swagatamsarkar.github.io/cricket-game/
Venue upgrade pilots: London and Kolkata (`PROFILES` in `src/groundprofile.js`); shots with `VENUE=kolkata TIMES=day,night node tools/lookshots.cjs <outdir>` (needs `npx vite preview --port 5199`).

Requires Node 20+ (tested on Node 22) and a modern browser (Chrome/Edge recommended).

```
cd cricket-game
npm install
npm run dev          # http://localhost:5173
```

Other commands:

| Command | Purpose |
| --- | --- |
| `npm test` | Unit tests (`node --test "test/*.test.js"`), 397 tests, no browser needed |
| `npm run build` | Static production build in `dist/` |
| `npm run preview` | Serve the production build locally |

## Playing
1. Pick your team (flag card), an opponent, overs (2/5/10), difficulty (Easy/Medium/Hard) and time of day. Your record is shown on this screen.
   **Landing marker** (Auto/On/Off; Auto = Easy only) shows where the ball will bounce when you bat, and how far your delivery may stray when you bowl. **Motion: Reduced** halves camera shake and flashes.
2. Press **Play match** or Space. **Toss:** call heads (**1**) or tails (**2**). If you win, choose bat (**1**) or bowl (**2**); if the AI wins it chooses.
3. **Batting** (first or second): swing with **Space** or click when the ball arrives. Hold **W** to loft, hold **A/D** to aim leg/off. Early timing goes leg side, late goes off side. Hold **S** to defend, hold **Shift** to step down the pitch (power, but you can be stumped).
4. **Bowling** (the AI bats): before each ball pick a line with **A/D** (Leg, Middle, Off) and a length with **S/W** (Yorker, Full, Good, Short), or click the buttons; a ring on the pitch shows the target. Press **Space** to bowl. Your bowler's BWL rating and the difficulty decide how far the ball strays.
   **v8.1:** pace bowlers also choose the ball with **Z** (stock, away, in, cutter, slower) and how much it does with **X**; spinners choose stock, arm ball or wrong'un and the amount of spin the same way. A bigger swing or a slower ball strays further from your line and only works at the right length. After each ball a verdict and the landing spot against your aim appear, and a hint about the batter shows under the meter. **F** sets your field (Auto, Attack, Balanced, Defend, Death). **v8.1.1:** a line under the meter shows the ground's conditions for your bowler (for example `Overcast · Swing +14%`) and a **Set-up** indicator (three pips) names the next ball that would gain most (`pitch it up now`, `switch from outside off`, `the slower ball`); the verdict says when a set-up or the conditions helped. The Weather option in the setup footer is limited to what the ground allows.
5. After innings 1 the break card shows the target; press **Space** to start innings 2. The chase ends as soon as the target is reached. The result card shows the margin; **Space** is a rematch (back to the toss).
6. **M** mute, **T** cycle day/dusk/night, **C** camera, **R** replay the last ball, **L** frame-time overlay, **P** pause, **H** (or **?**) controls panel, **Esc** back to the menu. See `README.md` for the full key table.

## Debugging in the browser console
`window.__cricket` exposes `innings`, `ball`, `stadium`, `sound`, `fielders`, `menu`, `state`, `cfg`,
`start(cfg)` (skip the menu and go to the toss, e.g. `__cricket.start({user:'IND',opp:'AUS',overs:2,time:'night',difficulty:'hard'})`),
and `stadium.celebrate('six'|'four'|'wicket'|'innings', {x,z})`.
v5 additions: `match` (the `Match`), `record`, `userBatting`, `ai` (the AI batter's plan for the current ball), `chase` (the chase line text),
`userShots`, `aimSel` and `launch()` (the user's line/length choice and bowling).

## Headless checks (optional)
Playwright with system Chrome works for smoke tests and screenshots. Launch with
`--use-gl=swiftshader --enable-unsafe-swiftshader --no-sandbox`. Software GL runs at ~17 fps,
so allow generous timeouts.

Test aids: `__cricket.dbg.noRender=true; __cricket.dbg.fixedDt=0.02; __cricket.dbg.autoplay=true` runs matches
fast with no rendering (outcomes collect in `__cricket.dbg.log`; `dbg.pDefend` sets how often autoplay defends).
Add `dbg.stepsPerTick=80` to run many simulation steps per timer tick: a full 5-over match then takes about 4 s.
In autoplay the bot also bowls for you (random pace, line, length and ball; `dbg.bowlPlan = { line, length, pace, ball }` fixes them) and starts innings 2 by itself; set `dbg.holdBreak=true` to stop at the
innings break (for screenshots). `dbg.toss={userWins:true, decision:'bat'|'bowl'}` skips the toss screen; `dbg.tossRnd=()=>0.1` forces
the coin (below 0.5 = heads). `dbg.aiRnd` and `dbg.bowlRnd` replace the random source for the AI batter and your bowling error.
A match for a script: `__cricket.start({...})`, then wait until `__cricket.match.isOver && __cricket.state==='finished'` and read
`__cricket.match.innings`, `__cricket.match.result()` and `__cricket.record`.
`dbg.skipIntro`/`dbg.skipOutro` bypass the cutscenes in rendered runs (`noRender` always does).
`__cricket.dbg.paused=true` freezes the loop so you can pose rigs and call `__cricket.render()`.

v7.1: `src/looks.js` (`lookFor`, `validateLook`, `HEADGEAR`), face/hair/headgear in `src/humanoid.js`, `setCharacterDetail` (driven by `QUALITY[tier].detail`).
v7.0: `src/rng.js` (shared seeded `rand`), `src/eventlog.js` (log, `parseLog`, `Replayer`), `src/quality.js`, `src/perf.js`, `src/venues.js`, `src/weather.js`. URL flags `?seed=N`, `?quality=low|standard|high|auto`, `?replay=last`. Key `L` toggles the overlay. Headless: `node tools/determinism.cjs <seed>` (record with simulated human input, replay in a fresh page, compare fingerprints; `RENDER=1 OVERS=1` records rendered), `node tools/shots.cjs <prefix> '&quality=standard'`. Run `npm run build && npx vite preview --port 5199` first. Hooks: `__cricket.startReplay(log)`, `.replayDone`, `.lastLog`, `.simTick`, `.setQuality(v)`, `.setPerf(on)`. Headless tests that set `dbg.fixedDt` still work; the simulation step is `dbg.fixedDt || 1/60`.
v6.6.2: `ASSIST.grade`/`power` (src/timing.js) grade quality and scale Easy; `catchChance`, `MIN_CATCH_CHANCE`, air-first `chooseInterceptor` (src/fielding.js); `src/pacing.js`, `src/intent.js`, `src/fieldmap.js`; headless `dbg.catchLog`.
v6.6: shot family comes from `aim` (A/D) in `classifyShot`; timing only sets quality and ~14 degrees of angle; `computeShot({ force })` forces a type (nets picker); `chooseInterceptor` picks the chasing fielder.
v6.5: contact is judged once at `SWING_CONTACT` (src/timing.js); headless runs expose `dbg.stallTimeouts` (safety-timeout count, should be 0) and `dbg.pickTimes`; the test bot's swing trigger is `SWING_CONTACT` +/- 0.05 s.
v6.4: the menu opens on a splash (add `?nosplash`, or call `__cricket.menu.go('home')`); `__cricket.menu.screen` is splash, home, setup or settings. Scripts that call `__cricket.start()` are unaffected. P pauses.
v6.3: `__cricket.dbg.hits` lists each shot's `type` and `edge` (cut, lateCut, upperCut, pull, hook, sweep, reverseSweep, edge ...).
v6.2 nets: `__cricket.startPractice({team:'IND', opp:'AUS', ...}, 'bat'|'bowl')`, `__cricket.practice` (state), `__cricket.setMachine({pace,line,length,type})` (values or 'random').
v6.1 effects: hit-stop, slow-mo, shake, particles and trails are off whenever `dbg.noRender` or `dbg.autoplay` is set, so test and balance runs are unchanged. `dbg.fx = true` forces them on (rendered screenshots),
`dbg.fx = false` forces them off. `__cricket.fxTest('edge'|'good'|'great'|'perfect')` plays the batting effects at the ball (pause with `dbg.paused`, set `dbg.fixedDt = 1/60`, call
`__cricket.render()` after a few ticks for a contact sheet). `__cricket.bounceInfo` (predicted bounce), `__cricket.pitchReport` (last ball you bowled), `__cricket.frameMs` (smoothed frame time).

v7.2: `src/stadiumshape.js` (`shapeFor`) turns a venue's `stadium` entry into generator numbers; `createStadium(scene, { shape })` builds it and `dispose()` removes it; `loadVenue(id)` in `main.js` swaps grounds between matches. `tools/venues.cjs` screenshots every ground (`IDS=gwadar,dubai node tools/venues.cjs <outdir>` for a few).

v7.3: `src/overbreak.js` (break card logic), `src/traits.js` (`traitsFor(name)`), `makeBlender` in `src/animation.js`; `setTraits` on batter, bowler and fielder rigs.

v7.4: `src/broadcast.js` (camera modes, home positions, `wideShot`, mirrored keys, window multiplier); camera block in `main.js` keeps `shadowCam` (Classic) running for the sim; `tools/determinism.cjs` takes `CAM=classic|broadcast|switch`.

## What's new in v7.11 (batter animation)
Each shot has its own pose, dismissed batters react and walk off, and a 50 or 100 gets a salute. `node tools/batshots.cjs <outdir> [shots]` makes contact sheets (needs `npm run build && npx vite preview --port 5199` and `npx playwright install chromium`).

## What's new in v7.9 (AI)
`src/ai.js` (pure): `batterStyle`/`batterProfile`, `gapValues`/`chooseAim`, `matchIntentAdjust`, `runRisk`, `runChoice`, `AiCaptain`, `AWARENESS`, `GAP_K`. `aiShotPlan` takes optional `profile`, `field`, `faced`; `planAI` in `main.js` passes them (`dbg.noGapAI = true` turns the field reading off); `presetNow` uses `aiCaptain` when the AI bowls; `resolveRunning` takes `decide(safe)`. Hooks: `__cricket.aiFieldReason`, `.fieldNow`, `.aiProfile`. Tools honour `PORT=5198 node tools/balance.cjs`. Compare builds by serving two copies on two ports (do not rebuild `dist` while a balance run is using it: dynamic chunks vanish and matches stall).

## What's new in v7.7 (replay, presets, spin, 24 grounds)
`src/replay.js` (pure ring buffer, recorder, playback clock, blend; tested) and `src/replayrig.js` (capture and apply node transforms). Playback lives in `tick()` in `main.js` as `ballReplay`; it returns before the simulation steps, so the sim is frozen and its keys are not logged. Hooks: `__cricket.ballReplay`, `.startBallReplay()`, `.endBallReplay()`, `.recorder`. Field presets: `fieldSetting(kind, preset)` and `autoPreset` in `src/fielding.js`, `fieldChoice` in `main.js` (key `F` when bowling). Spin: `userSpinVariation` in `src/bowling.js` (`Z`, `X`, `Q`/`E` when bowling a spinner). New grounds are `venues.js` entries plus feature looks in `stadiumshape.js` and landmark builders registered in the `BUILD` table in `backdrop.js` (a landmark id missing from `BUILD` is silently skipped, which is what hid the first v7.7 screenshots). `tools/determinism.cjs` now finds the project relative to itself.

## v7.8 to v8.1 additions (newest last)
- **Balance and tools:** `npm run build && npx vite preview --port 5199`, then `PORT=5199 DIFFS=medium SEED=3 node tools/balance.cjs 30` (about 2 minutes; noise about +-2 points; `V8OFF=fit,timing,mishit,elev,setup,throw,keeper,gather,catchmove,ritual,mistime,release,field,powerplay,partnership,turnback,charts,gfx,brace,turnease,wear,breakscene,commentary,sixcam,umpire,lefty` switches v8 effects off for A/B (comma list; wicket counts are noisy, compare two seeds); `NOSPREAD=1` switches the per-batter spread off). `OVERS=2 PORT=5199 node tools/determinism.cjs` checks a replay matches. Do not rebuild `dist` while either is running.
- **Contact sheets** (need the preview server and `npx playwright install chromium`): `node tools/batshots.cjs <outdir> [shots] [side|front|top]` (every shot, footwork `driveFront`, `driveOut`, `defBack`, `pullBack`, `cutBack`, dismissals and moods `outBowled`, `outDejected`, `outAngry`, `outStunned`, `outSporting`, `walkBat`, `milestone`), `node tools/bowlshots.cjs <outdir> [sheets] [side|front]` (bowling actions and reactions), `tools/poses.cjs` and `tools/fieldshots.cjs` (fielders). The first frame of each sheet is a tool glitch.
- **v7.8 to v7.9:** `src/pressure.js` (`ballQuality`, `PressureTracker`, `winProbability`), `src/ai.js`. Hooks: `__cricket.aiFieldReason`, `.fieldNow`, `.aiProfile`, `.aiCaptain`; `dbg.noGapAI`, `dbg.aiTune`.
- **v7.10 to v7.12:** `createFielder`, `createBatter` (modes stance, run, rest, salute, milestone, out) and `createBowler` in `src/animation.js`; `src/bowlstyle.js`. Hooks: `.batters`, `.strikerRig`, `.bowlerAnim`, `.bowlerPose` (freeze the bowler at `{ state, p, tAfter }`).
- **v8.0:** `src/batting.js`; `dbg.v8off`, `dbg.hitT` (force the next hits' timing).
- **v8.0.3:** `src/reactions.js` (dismissal moods, who reacts how); `outroCamera(t, kind)` in `src/cutscene.js` (kinds break, won, lost, tied).
- **v8.1:** `src/bowling.js` (`userPaceVariation`, `paceRisk`, `bowlerGifts`) and `src/bowlfeedback.js` (`deliveryRating`, `batterHint`). Hooks: `__cricket.lastRating` (the last verdict), `.pitchReport`.
- **v8.1.1:** `src/conditions.js` (`conditionMuls`, `bounceFactors`, `applyConditions`, `conditionTags`), `src/setup.js` (`SetupHistory`, `setupScore`, `setupMeter`, `aiSetupPlan`). Hooks: `__cricket.condMul`, `.setupNow`, `.setupHist`; `dbg.v8off = { setup: true }` (or `V8OFF=setup` in `tools/balance.cjs`) switches the set-up effect off.
- **v8.1.2:** `weatherLook`, `rainField` in `src/weather.js` (the stadium's `setWeather(id)` draws the weather); `tools/hitprof.cjs` (frame time and resources created around each hit; set `dbg.prof = []` to record). `FxClock` slow-mo now eases in (`SLOW_RAMP`).
- **v8.1.3:** `paceWall` in `src/framepace.js` (a frame near one sim step counts as one; fixes the beat against a 60 Hz display).
- **v8.2:** `src/keeping.js` (`keeperStance`, `keeperZ`, `stumpFactor`, `byeFactor`), `src/gather.js` (stop, collect or catch and misfields), `src/mistime.js` (`flawFor`; `setFlaw` on the batter), `src/pacing.js` (`ritualTime`, `momentExtra`, `jitterOf`), `src/menuinfo.js` (match setup tabs and tips), `src/fieldplan.js` (`tuneField`: the AI captain's per-batter tweaks), `throwAccuracy`, `overthrowChance` and `resolveRunning` in `src/fielding.js`, `setDive` and `handWorld` in `src/animation.js`. Hooks: `__cricket.dbg.catchLog`, `.spills`, `.aiFieldReason` (now also names the per-batter tweak). `PACE=quick|normal|relaxed|broadcast` works with `tools/determinism.cjs`; run it at Quick and Broadcast after changing pacing. `tools/batshots.cjs` also draws the mistimed shots (`driveEarly`, `topEdge`, `toeEnd`, `missEarly`, and so on). Replays recorded before v8.2 on Normal or slower pace do not line up.
- **v8.9 left-handers:** `src/hand.js` (`assignHands`, `handOf`, `isLeft`, `sideSign`, `mirrorField`, `shotName`), `hand` on rostered players, `setMirror` (`src/humanoid.js`) and `setHand` / `snapTurn` (`src/animation.js`), `batSgn()` / `lefty()` / `matchupNow` in `src/main.js`, `handOfBalls` in `src/charts.js`. `V8OFF=lefty` turns hands, the mirror and the matchup off. Debug: `dbg.hits` entries carry `vx` and `left`. Tests: `test/hand.test.js`.
- **v8.8 menu:** `src/venuefilter.js` (`filterVenues`, pitch / time chips), `src/matchday.js` (`bannerModel`, `recentRows`, `menuOrbit`), picker chips and `#m-banner` in `src/ui.js` / `index.html`, `menuOrbit` and `menuReduced` in `src/main.js`; `recent` match records now carry `venue`. UI only, no `V8OFF` switch. Tests: `test/v88.test.js`.
- **v8.7 commentary:** `src/commentary.js` (pure: `ballLine`, `overLine`, `normalizeCommentary`), `say` / `commentaryOn` in `src/main.js`, `#ticker` in `index.html`, `cfg.commentary` (Rules tab), `V8OFF=commentary`.
- **v8.6:** `src/nethints.js` (`NetCoach`: `bat`, `bowl`, per-topic streaks; `coach` and the nets panel Hints row in `src/main.js`, `localStorage` `cricket-nethints`), `src/tutorial.js` (`?notutorial`), `src/weatherreport.js`, `src/wear.js`, the intro `batters` stage in `src/cutscene.js` (`introStage`, `#bcards`). Tools (need the preview server; shoot with `?quality=standard`): `tools/playershots.cjs`, `tools/headshots.cjs`, `tools/exprshots.cjs`, `tools/facedist.cjs`, `tools/bowlshots.cjs`, `tools/jitter.cjs`.
- **v8.5 broadcast cards:** `src/gfx.js` (pure), `showCard` in `src/main.js`, `cfg.gfx` (Rules tab), `V8OFF=gfx`, `#lower` classes `wicket`, `milestone`, `bat`, `bowl` in `index.html`.
- **v8.5 charts:** `src/charts.js` (pure), `src/chartpanel.js` (`mountCharts`, `renderLive`), `chartBalls` in `src/main.js`; each innings log carries `charts`, `batNames`, `bowlNames`; `V8OFF=charts`; **G** toggles the live card (`cricket-livecharts` in localStorage).
- **v8.5 DRS:** `src/drs.js` (pure: `trackLbw`, `umpireLbw`, `trackEdge`, `umpireEdge`, `reviewResult`, `offerReview`, `aiReviews`, `edgeTrace`), `src/drsview.js` (panel; `window.__drsview`), `beginReview` / `stepReview` in `src/main.js`, `cfg.drs`, `V8OFF=drs`, `dbg.drsLog` (begin, review, accept events), `tools/drs.cjs` (`PORT=5199 SEED=3 USER_R=1 node tools/drs.cjs 30`), `tools/drsshots.cjs`. R in the review window asks for the review; Space accepts.
- **v8.5:** `src/venues.js` (`geo`, `continentOf`, `groupVenues`), `src/worldmap.js` (outlines and `mapView`, pure), `src/mapzoom.js` (`playMapZoom`, `window.__mapzoom`), `tools/mapshots.cjs` (picker and map stills), `tools/chase.cjs` (AI chase buckets: `PORT=5199 DIFFS=medium SEED=3 node tools/chase.cjs 40`), `tune.slog` in `aiShotPlan`; the debug log's `ctx` holds the AI's chase context.
- **v8.3:** `src/powerplay.js` (`powerplayOvers`, `inPowerplay`, `powerplayLeft`, `enforceCircle`: a restriction of two fielders outside the 27.4 m circle for the first ~30% of overs, 6 of 20, 3 of 10, 2 of 5, 1 of 2; `V8OFF=powerplay`), `src/partnership.js` (`Partnership`, `settleWindow`: the stand under the scoreboard, a 50 / 100 strip, a window effect of at most +-4%; `V8OFF=partnership`), `turnBackChance` and the `turnBack` option of `resolveRunning` in `src/fielding.js` (batters set off for a risky run and turn back when the fielder is clearly going to win; `V8OFF=turnback`). `tools/balance.cjs` now prints `risky` (extra runs attempted that were not safe) and `turned` per side.
