# Project State: Prime Time Cricket

**Current version:** v9.4.0 "Tuning" on `feat/v9.4-ai-tuning` (not merged; AI batting harder and more realistic, AI pace bowlers land more good-length balls; hand-play owed, `docs/HANDPLAY_v9.4.md`; see `CHANGELOG.md`). `main` is v9.3.0 (merged 2026-12-18: phone scoreboard strip, PR checks, new tools). The polish roadmap moved to v9.5 (Sego, 2026-12-18) and is below. Live build: https://swagatamsarkar.github.io/prime-time-cricket/
**Last updated:** 2026-12-17. Current state and working rules are in `HANDOFF.md`; this file holds the architecture and the roadmap. Shipped phases are in `docs/archive/` (`ROADMAP_shipped_phases.md`, `TRIMMED_2026-12-15.md`).
**Goal:** Stylized 3D arcade cricket for personal play, browser-based (Vite + Three.js), because Xbox store cricket games are poorly reviewed. PC first; touch controls for phones are on the roadmap (item 19), and the rest of the iOS track (v12, v13) comes later.
**Owner:** Sego. A hobby project, all rights reserved (`LICENSE`). All players are fictional; no real names, likenesses or logos.

## How to resume in a fresh context
1. Read `HANDOFF.md`, then this file, then `QUICKSTART.md` and the top of `CHANGELOG.md`; skip `docs/archive/` unless you need history.
2. `npm install && npm test` (all pass).
3. Read `src/README.md` (folder map), skim `src/main.js` (loop and wiring) and `src/game/`, `src/match/match.js` (pure match logic) and the module you will change.
4. Ask Sego scope questions, then take the next item from "Next items" below. Keep pure logic separate from rendering and add unit tests for it.

## Architecture
| File | Responsibility |
| --- | --- |
| `src/core/input.js` | **v8.24, pure.** `DEFAULT_KEYS` (key to action), `actionOf`, `slotOf`, `heldKeyOf` (Broadcast swaps left and right), `lineStep`. The key handlers (`src/game/input/keys.js`) ask for actions, not letters. Menu, tutorial and the review prompt keep their own key tables. |
| `src/game/hud/hud.js` | **v8.24.** The element table `hud`, `$`, colour helpers, and `createHudControl`: banner, timing line, lower-third strips, commentary ticker. Score, cards and the chase line moved to `hudscore.js` in v8.25. |
| `src/game/hud/hudscore.js` | **v8.25.** `createHudScore(ctx)`: `renderScore`, `renderCards`, `chaseLine`, `renderDrsInfo` and the score bump (`resetScoreBump`). Reads 19 shared variables through getters at the moment of use. |
| `src/game/view/pitchmap.js` | **v8.25.** `createPitchMap(scene)`: the target ring, landing dot and line shown after your delivery. Needs only the scene. |
| `src/game/input/keys.js` | **v8.25.** `createKeys(ctx)`: the `keydown` and `keyup` handlers (they ask `src/core/input.js` for actions). `ctx` is read live, and assigns back only `liveCharts`, `stance` and `radarOn`. `ignoreKu` lives here. |
| `src/main.js` | **v8.32.** The game loop (`tick`, `frame`), start-up, pointer and button wiring, and the debug hook `window.__cricket`. About 300 lines; `test/split.test.js` stops it growing. Nothing imports it. |
| `src/game/context.js`, `src/game/view/ground.js` | **v8.32.** Everything that runs at load, in order: renderer, lights, players, ball, page wiring, starting values. `ground.js` (scene, ground, pitch, rope) depends only on libraries. |
| `src/game/state.js` | **v8.32.** `S`, the changeable state shared by the files under `src/game/`, including the game state (`menu`, `toss`, `intro`, `aim`, `runup`, `bowling`, `pass`, `hit`, `run`, `result`, `review`, `pick`, `outro`, `finished`). Find where a field starts by searching for `S.name =`. |
| `src/game/flow/` | **v8.32.** `matchflow` (menu, toss, intro, over break), `matchsetup`, `session` (`setState`, run log, input log), `results`, `practice` (nets, challenges), `panels` (tutorial, help, report, pause), `controls`. |
| `src/game/play/` | **v8.32.** `delivery` (bowler pick, aim, release), `batting` (AI batter, swing), `ballplay` (physics, finishing a delivery), `fieldingstep` (the hit, fielding, running), `review` (DRS), `sim`. |
| `src/game/view/` | **v8.32.** `camera`, `frame` (per-frame steps), `environment` (quality, light, crowd), `replaycontrol`. These feature files hold functions only: nothing may run at load. |
| `src/ai/learn.js` | **v8.26, pure.** The AI bowler learns your scoring shots: `ShotMemory` (scoring shots by type, half-life 10 balls, reset each innings), `COUNTER` (the line and length that answers each shot), `learnUse` (chance of the counter ball: `fieldAdapt` of the difficulty times how sure he is, capped at 75%), `recentShots` (the field follows only recent shots). Glue in `src/game/` (`shotMem`, `learnOn`, `prepareDelivery`, `applySetting`); `V8OFF=learn` restores v8.25 exactly. |
| `src/match/match.js` | **v5, pure.** Toss (`resolveToss`, `aiTossDecision`), `Match` (innings order, target, `inningsOver`, `result`), `chaseStatus`/`chaseText`, `resultText`, difficulty table, AI batting (`aiIntent`, `aiShotPlan`, `aiRunRisk`), user bowling (`userDelivery`, line/length tables), `adaptField`, win/loss record (`applyResult`, `loadRecord`, `saveRecord`) |
| `src/modes/series.js` | **v8.19, pure.** Series mode: `newSeries`, `addMatch`, `seriesState` (ends once one side cannot be caught), `scoreLine`, saved as `cricket-series-v1`. `startSeriesMatch` and the recording of a finished match are in `src/game/flow/results.js`; the screen is in `src/menu/ui.js`. |
| `src/modes/share.js`, `src/core/hints.js` | **v9.0, pure.** `dailyMatch(date, build)` (same date and build, same sides, ground, overs, time and seed), `cleanSetup`, `makeShareHash`, `readShare` (never throws; unknown values fall back), `shareNote` (warns when the build differs). Glue in `src/menu/ui.js` (`enterShared`, `leaveShared`, `copyLink`, `openDaily`): a loaded setup replaces `cfg` only while the setup screen is open and nothing of it is saved. `hints.js`: `dual(keyboard, phone)` markup (CSS `.kb` / `.ph`), `pick`, `KEY_WORDS`. |
| `src/modes/savecode.js` | **v8.19, pure.** `makeSaveCode`, `readSaveCode` (checksum, never throws), `saveSummary`: series, record and challenge progress as text. **v8.33:** also the tournament (setup, seed and the user's results, read back through `normalizeTournament`); an older code reads without one. |
| `src/modes/tournament.js` | **v8.33, pure.** A 16-side World Cup (`cupField`, `drawGroups`: four pots, four groups; a Super stage of two groups; semi-finals; final) in a host country (`CUP_HOSTS`, matches spread over its grounds, knockouts on the biggest) and single-table leagues for all six franchise leagues. `resolveFixture` decides other sides' matches from ratings (`SKILL` 0.55, a small home edge) on `forkRng(seed, 'fx:' + fixtureId)`, never the match's `rand`; `table` (2 points a win, 1 a tie, net run rate); `settle`, `recordUser`, `simUser`, `simToEnd`; `userStatus`. **Only the setup, seed and the user's results are saved** (`toSaved`, `cricket-tournament-v1`); `normalizeTournament` rebuilds the rest and never throws. |
| `src/game/flow/tournament.js`, `src/menu/tournamentview.js` | **v8.33.** Glue (`createTournament`, `startTournamentMatch`, `recordTournamentMatch`; a tournament match is an ordinary match with `cfg.tournament` and `cfg.fixture`; `?seed=` fixes the draw) and the screen as pure HTML text (tables, next match, results). The screen itself is in `src/menu/ui.js` (`renderTournament`). Functions only: nothing runs at load. |
| `src/match/sim.js`, `src/fielding/cover.js` | **v8.20, pure.** `sim.js`: when a sim of the over or innings may start and when it stops; the AI takes both sides in `src/game/play/sim.js` (`simming`, `requestSim`, `stepSim`), started only by a logged input so replays follow. `cover.js`: who takes a throw at the stumps (visual only; `startCover`, `stepCover`). |
| `src/modes/challenges.js` | **v8.17, pure.** The ten one-over challenges, `challengeState` (pass, fail, HUD line), saved progress (`cricket-challenges-v1`). `startChallenge` and `finishChallenge` are in `src/game/flow/practice.js`. |
| `src/match/rules.js` | `Innings` (balls, overs, wickets, extras, dismissal `how`) and `BattingOrder` (strike rotation, replacement batters). Pure. |
| `src/ball/physics.js` | (v8.23: `LOFT_CARRY` caps lofted drives and slogs; `placeSd` is the AI's placement error.) Ball flight with swing/turn, `makeDelivery`, `computeShot` (timing, aim, loft, defend, step-out, edges), `predictLanding`, `runsForFielding`. Pure. |
| `src/bowling/bowling.js` | Bowler style and arm (v7.7) from the name hash; `pickVariation` (the AI bowler's mix, tilted by his specialty); `userSpinVariation` (v7.7: your Stock / Arm ball / Wrong'un, spin amount and flight); **v8.1:** `userPaceVariation` (Stock / Away / In / Cutter / Slower and an amount), `paceRisk` (line error and length fit), `bowlerGifts` (one specialty and a steadiness per bowler); left-arm orthodox and chinaman; `displayKmh`. Pure. |
| `src/bowling/bowlfeedback.js` | **v8.1, pure.** `deliveryRating` (the verdict and reasons after each ball you bowl), `ratingOf`, `batterHint` (the weakness or strength shown under the meter). |
| `src/batting/batting.js` | **v8.0, pure.** Length bands, `footOf`, `battingFit` (footwork against the ball's length), `strengthsFor` (front foot, back foot, pace, spin, power, defence, consistency), `timingEffect`, `mishitShape`, `explainShot`. v8.23: `shortMenace` (a short, quick, rising ball is harder to middle), and flick, glance and on drive to a back-of-a-length ball are back-foot shots. |
| `src/ai/ai.js` | **v7.9, pure.** Gap reading (`gapValues`, `chooseAim`), batter styles and `batterProfile` (v8.0.1 spreads them by difficulty), `matchIntentAdjust`, `runRisk`, `runChoice`, `AiCaptain`. |
| `src/ball/conditions.js` | **v8.1.1, pure.** `conditionMuls` (venue `conditions` and weather `effects` as multipliers capped at 20%), `bounceFactors`, `applyConditions`, `conditionTags`, `conditionNote`, `conditionLine`. |
| `src/ai/setup.js` | **v8.1.1, pure.** `SetupHistory` (the last six balls one batter faced), `setupScore` (length, line, pace and kind changes, probing a weakness, repetition), `setupFit`, `setupMeter`, `aiSetupPlan`. |
| `src/match/pressure.js` | **v7.8, pure.** `ballQuality`, `PressureTracker`, `winProbability`, `momentumText`. |
| `src/bowling/bowlstyle.js` | **v7.12, pure.** Bowling actions from the name (`actionFor`), `roundTheWicket`, `reactionFor`. |
| `src/players/reactions.js` | **v8.0.3, pure, visual only.** Who reacts how after a dismissal: `batterMood`, `walkStyle`, `fielderWicketMode`, `bowlerWicketStyle`, `groanCrew`. |
| `src/core/states.js` | **v8.12, pure.** The allowed state changes (`TRANSITIONS`, `canChange`), including which side is bowling; code changes `S.state` only through `setState` (`src/game/flow/session.js`). |
| `src/core/bugreport.js` | **v8.13, pure.** The "Copy bug report" text: readable lines plus the gzipped event log (`formatReport`, `parseReport`). **v8.34:** `deviceLines` adds frame time (average and p99), quality tier and whether it changed, pixel ratio, screen and window size, touch and gamepad; the user agent was already there. Old reports still read. `tools/replay-report.cjs` plays one back. |
| `src/core/esc.js`, `src/core/layout.js`, `src/game/view/layout.js` | **v8.34.** `esc` is the one HTML escape (all five characters; every page-writing file uses it). `layout.js` (pure): `rotateNeeded` (touch, upright, in play), `touchOnly`. The view file reads the window and pointer, shows the rotate card, and `tick` waits while it shows. |
| `src/batting/touchshot.js`, `src/batting/gesture.js`, `src/core/touch.js`, `src/game/input/touchact.js`, `src/game/input/touchlayer.js` | **v8.36.** Casual touch. Pure: `touchFlags` (a gesture to aim, loft, defend; never picks the shot), the `Recogniser` (24 px dead zone, 70 ms hold, swipe direction and upward loft), the `tch` entry layout, strip cell and pace cycle. Game side: `applyTouch` (shared by live touch and replay, goes through `press()`, `aimStep()` and the held keys with the Broadcast mirror) and the DOM layer (pitch swipe surface, Defend, Pace or Spin, strip, Release, coach). `PHONE_ZOOM` and `phoneZoom()` are in `src/camera/framing.js` (draw-time only). |
| `src/hud/overchart.js` | **v8.37, pure, display only.** `overTotals` (runs and wickets per over from `Innings.history`), `wormPoints`, `manhattanSVG`, `wormSVG`, `wormLegend`, `overChartSummary`. Used by the Overs tab in `chartpanel.js` and the over card (`overWorm` in `matchflow.js`); the pressure bar is in `hudscore.js` (`strikerPressure`). |
| `src/match/boundaryrate.js` | **v8.34, pure.** Sego's boundary rate: `countBall` (legal balls he batted in real matches, leaving out sims, nets, challenges and replays), `boundaryRate`, `rateText`. The record keeps `faced` and `bounds`; the home record panel shows the rate. |
| `src/render/glguard.js` | **v8.12.** No-WebGL message; pause, input block and recovery on a lost WebGL context. |
| `src/batting/suited.js` | **v8.16, pure, display only.** `suitedShots` and `suitedText`: which shots suited a ball, shown after a poor hit or miss. |
| `src/batting/shots.js` | `classifyShot` (drive/cover/flick/cut/pull/sweep/lofted/slog/defence; v8.23: glance, squareDrive, punch, scoop, late cut from timing 0.22; `legacy` restores the old choices). Pure. |
| `src/batting/shotguide.js` | **v8.23, pure, display only.** `SHOT_GUIDE`: keys, footwork, ball and tip for each shot, shown in Settings under "How to play each shot"; a test checks that every labelled shot has an entry. |
| `src/umpiring/umpire.js` | `hitsPad`, `lbwDecision`, `stumpingDecision`. Pure. |
| `src/fielding/fielding.js` | `catchChance`, `resolveRunning` (run times, run-out), `fieldSetting(kind, preset)` and `autoPreset` (v7.7 field presets Attack/Balanced/Defend/Death/Auto); v8.2: `throwAccuracy`, `overthrowChance` and the overthrow rule in `resolveRunning`; v8.3: `turnBackChance` and the `turnBack` option. Pure. |
| `src/camera/replay.js` | **v7.7, pure.** Last-ball replay recorder: `FrameRing` (pooled ring buffer), `BallRecorder` (current and last ball), playback clock (`replayStart`, `rateAt`, `advance`), `bracket`/`blend` interpolation, `worthReplaying`. Visual only. `src/camera/replayrig.js` captures and applies node transforms (three.js). |
| `src/players/teams.js` | Ten international sides and six franchise leagues (Indian, Australian, English, Caribbean, South African, New Zealand), flags and crests, sponsors, seeded fictional rosters, `bowlerProfile`, `kitFor`. Pure. |
| `src/batting/timing.js` | **v5.1, pure.** Batting assist per difficulty (`ASSIST`), `contactTiming`, `gradeTiming`, `missCall`, `heldRecently` (key buffering), `cueLayout` (timing bar) |
| `src/bowling/bowlmeter.js` | **v6, pure.** (v8.23: ok and poor releases cost more error, no-balls and wides; `wideAdd`, `legacy`.) Pace table, release meter (`meterPos`, `releaseGrade`, `meterLayout`), `resolveRelease` (error multiplier, speed multiplier, no-ball roll), `aiNoBallChance` |
| `src/match/bowlers.js` | **v6, pure.** `bowlerOptions` (over limit ceil(overs/5), no consecutive overs, relaxes if stuck), `aiPickBowler` |
| `src/match/extras.js` | **v6, pure.** `settleDelivery` (no-ball and free-hit rules), `byeOutcome`, `legByeOutcome`, `isFreeHit`, `extraText` |
| `src/camera/framing.js` | **v5.2, pure.** `fovForAspect` (fixed 72 degree horizontal FOV), `homePosition` (play camera home, also the intro end point), `projectedHeightPx`. **v6.1:** `AIM_LOOK` (camera look point while you aim, so the target ring clears the bowling panel), `screenY` (ground point to screen fraction) |
| `src/ball/landing.js` | **v6.1, pure.** Aids: `predictBounce` (bounce point and time using the game's own stepper), `markerFade`, `timeToBounce`, `markerEnabled` (on unless switched off), `bowlSpread` (how far your delivery may stray), `aimPoint`, `pitchReport` (where it pitched against the aim) |
| `src/render/connect.js` | **v6.1, pure.** Effect strengths: `connectTier`/`connectProfile` (edge, good, great, perfect), `releaseProfile` (poor, ok, good, perfect), `bounceProfile`, `wicketProfile`, `scaleProfile` (reduce motion, slow frames), `FxClock` (hit-stop, slow-mo, shake, punch, flash decay). All tunable tables are here |
| `src/menu/screens.js` | **v6.4, pure.** Menu screen flow (`nextScreen`, `menuKeyAction`; v8.22: the `leagues` screen, which goes back to home or setup), the splash timeline (`splashModel`), the pause rule (`canPause`, `togglePause`), home card data. `src/menu/ui.js` renders the screens |
| `src/ball/edges.js` | **v6.3, pure.** `edgeChance` (late timing, outside off, moving ball), `edgeVelocity` (late = off side toward the slips at catchable height, early = leg glance) |
| `src/modes/practice.js` | **v6.2, pure.** The nets: `MACHINE_OPTIONS`, `normalizeMachine`, `resolveMachine(m, rnd)` (Random to a concrete ball), `machineSpeed`, `machineVariation`, `MACHINE_ERR`, `ballsLabel`. `rnd` is injectable so v7.0 seeded matches can repeat the sequence |
| `src/render/fxrender.js` | **v6.1.** Pooled rendering for those effects: sparks, dust and flash sprites, shockwave and bounce rings, ball trail ribbon and streak, `EllipseRing` (the spread ring). No game logic |
| `src/core/safe.js` | **v5.1, pure.** `finite`, `headLookAngles`, `stepHead`, `approach`: guards that keep NaN out of the rig |
| `src/audio/audio.js` | `SoundFX`: synthesized SFX and crowd bed |
| `src/stadium/stadium.js` | Stadium, GPU-animated crowd, floodlights, big screen (score, ticker, chase line), effects, time presets |
| `src/players/humanoid.js` | Two-bone IK rig (`setKit`, gloves, umpire hat, smoothed head look) |
| `src/players/animation.js` | `createBatter` (a pose per shot; modes stance, run, rest, salute, milestone, out; front, back and out footwork; dismissal moods), `createBowler` (five actions, left-arm, reactions), `createFielder` (ready, run, pick, dive, throw, crouch, keeperTake, bails, appeal, cheer, pump, clap, groan, dejected, umpire signals) |
| `src/fielding/keeping.js` | **v8.2, pure.** `keeperStance` (up for spin and pace at or under 24 m/s, back for quicks and the death and defensive fields), `keeperZ`, `pullInSlip`, `stumpFactor`, `byeFactor`. |
| `src/fielding/gather.js` | **v8.2, pure.** Stop, collect or catch: dive, scoop or two hands set; stop reach and misfield odds from the fielding rating; small catch adjustment. |
| `src/batting/mistime.js` | **v8.2, pure, visual only.** `flawFor`: early, late, leading edge, inside edge, top edge, toe end, outside edge or beaten, each with its own body language (`setFlaw` on the batter). |
| `src/match/pacing.js` | **v8.2, pure.** `ritualTime` (pre-ball ritual), `momentExtra` (longer holds after a wicket, milestone, four or six), `jitterOf`; Broadcast pace. Deterministic by ball number. |
| `src/menu/menuinfo.js` | **v8.2, pure.** Ground report, squad report ("Who to watch"), option help text and tips for the three-tab match setup. |
| `src/fielding/fieldplan.js` | **v8.2, pure.** `tuneField`: the AI captain moves up to two fielders to a batter's weakness (leg slip, short cover, silly point) in the balanced and attacking presets. |
| `src/umpiring/drs.js`, `src/umpiring/drsview.js` | **v8.5, DRS.** `drs.js` (pure): `trackLbw`, `umpireLbw` (the fallible on-field call), `trackEdge`, `umpireEdge`, `reviewResult`, `offerReview`, `aiReviews`, `edgeTrace`. `drsview.js`: the canvas panel (call, prompt, tracking or edge trace, verdict). The review flow (`beginReview`, `stepReview`, the `review` state) is in `src/game/play/review.js`. |
| `src/menu/worldmap.js`, `src/menu/mapzoom.js` | **v8.5.** Map outlines and the zoom camera (pure), and the canvas overlay that flies from the country to the city when a ground is picked. |
| `src/match/powerplay.js` | **v8.3, pure.** `powerplayOvers` (30% of the overs, min 1, none for one over), `inPowerplay`, `powerplayLeft`, `enforceCircle` (at most two fielders outside the 27.4 m circle; the rest come in to 26 m). |
| `src/match/partnership.js` | **v8.3, pure.** `Partnership` (runs and legal balls between wickets, best stand, milestones at 50/100/150/200), `settleWindow` (0.96 to 1.04 on the hitting window), `partnershipLine`. |
| `src/match/stats.js` | `MatchStats` (per-batter/bowler figures), `dismissalText`. Pure. |
| `src/camera/cutscene.js` | `outroCamera(t, kind)` for the innings break, a win, a loss and a tie (v8.0.3); `introStage`, `INTRO_DURATION` (the cards' timing). `introCamera` (the old intro sweep) is no longer used by the game. Pure. |
| `src/camera/flyover.js` | **v8.31, pure.** `flyoverCamera` (4.5 s past the landmark into the play view, always well inside the rope), `playView`, `landmarkTarget`, `INTRO_HOLD`, `SPLASH_START`. Glue in `src/game/` (`beginIntro`, `stepCamera`, `press`) and `src/game/input/keys.js` (any key skips). |
| `src/stadium/venuesplash.js` | The venue name painted on the outfield during the intro. |
| `src/scenery/landmarks.js`, `src/scenery/terrain.js`, `src/scenery/rural.js`, `src/scenery/cities.js` | **v8.30, visual only.** A signature landmark per ground, height-field scenery, country grounds, and five kinds of city skyline; used by `src/scenery/backdrop.js` and `src/stadium/stadium.js`. |
| `src/game/hud/introfill.js` | **v8.31.** `fillIntroCards`: writes the intro's title, weather, openers, line-ups and venue card. |
| `src/menu/ui.js` | Team-select menu (teams, opponent, overs, difficulty, time, record panel), localStorage config, the challenge list |
| `src/core/rng.js`, `src/core/eventlog.js` | v7.0, pure. The one seeded `rand` for everything that decides a match; the event log that replays read. |
| `src/render/quality.js`, `src/render/perf.js`, `src/render/framepace.js` | Pure. Graphics tiers and the automatic pick (v8.34: phones, tablets and Xbox start Low; a phone's Low renders up to 1.5 pixel ratio); frame-time and latency numbers for the `L` overlay; snaps frame time to the fixed step. |
| `src/stadium/venues.js`, `src/weather/weather.js` | Pure registries: the 80 grounds and the weather types. |
| `src/stadium/stadiumshape.js`, `src/stadium/groundprofile.js`, `src/stadium/grounddress.js` | Venue entry to stadium numbers (pure); the upgraded-ground `PROFILES` (pure; London and Kolkata) and their meshes. **Derived profiles (v8.15, varied in v8.27):** `derivedProfile` gives 40 roofed medium, large and huge grounds a two-tier bowl; stands (medium 6 to 8, large 8 to 10, huge 11 to 12), gap width, tier split, overhang, concourse height, ring offset and roof ribs come from a hash of the venue id inside the ranges in `DERIVED_RANGES`; trim, wall, step and sight-frame colours are tinted from the venue's bowl, roof (`roofTint`) and accent colours; a pavilion (brick tinted from the bowl, `sigColor`) at manchester, centurion, nottingham, cardiff, glasgow and portofspain, a clock tower at birmingham. The 10 `low`-bowl medium grounds (5 rows) keep the single ring. `tools/groundprof.cjs` measures draw calls and triangles per ground  |
| `src/scenery/skyline.js`, `src/scenery/backdrop.js` | City skyline plan (pure) and its meshes. A landmark id needs an entry in both. |
| `src/render/depth.js` | **v8.14, pure.** City layers by tower kind, haze bands, tower rim light, stand shadow, roof tints and the shade under a roof. Look only. |
| `src/stadium/turf.js`, `src/stadium/stripes.js`, `src/weather/daynight.js`, `src/render/post.js` | Grass and pitch textures, mowing patterns, the changing light in 20-over matches, bloom and grade. Look only. |
| `src/camera/broadcast.js`, `src/fielding/fieldmap.js`, `src/batting/intent.js` | Pure. Camera modes; the field radar; batting stance (Q/E). |
| `src/players/hand.js`, `src/players/looks.js`, `src/players/traits.js` | Pure. Batting hand and mirroring; a player's look (build, sleeves, wristbands) and movement habits (stance, follow-through, gait, arm pump) from the name. |
| `src/scenery/lifeplan.js`, `src/scenery/skylife.js` | Birds, aircraft or blimp, boats, ring-road cars and aviation lights: the plan (pure) and its meshes. Visual only. |
| `src/hud/introcards.js`, `src/game/hud/introview.js`, `src/game/view/sway.js` | The venue flash card (pure), the intro line-ups and the small Broadcast camera sway. |
| `src/hud/charts.js`, `src/hud/chartpanel.js`, `src/hud/gfx.js`, `src/audio/commentary.js`, `src/hud/overbreak.js` | Wagon wheel and pitch map (and their panel), broadcast cards, the text ticker, the over-break card. |
| `src/stadium/crowd.js`, `src/audio/crowdaudio.js` | Pure models of how the crowd looks and sounds at a moment. |
| `src/ball/wear.js`, `src/weather/weatherreport.js`, `src/modes/nethints.js`, `src/modes/tutorial.js` | Pure. Pitch wear; the intro weather report; the nets coach; first-run cards. |
| `src/menu/venuecard.js`, `src/menu/venuefilter.js`, `src/menu/matchday.js` | Pure. Ground picker cards and filters; home banner, recent matches, menu orbit. |
| `test/*.test.js` | `node:test`, no browser needed |

Key design decisions:
- Rosters are generated from a seeded hash per team, so squads are stable between runs.
- Ratings: BAT scales the timing window, PWR scales shot speed, BWL feeds `bowlerProfile`.
- `makeDelivery` takes `line` as where the ball arrives at the stumps; swing/turn bend the path but keep that arrival, so wide/bowled logic is unchanged and spin visibly pitches off line then turns.
- The batter has a middle-stump guard at x = -0.4. The LBW pad zone is x in [-0.7, -0.1], y < 0.7; balls on the leg-stump line hit the pad (LBW if pitched in line), those just outside off/middle are bowled.
- Run model: run n completes at `runTime(n)`; batters set off once the ball is clear of fielders; `resolveRunning` decides runs and run-outs from fielding time and throw distance. Runners animate on a shared clock (`runners.tau`).
- Camera stays behind the batter; it pulls back on hits, edges and stumpings. The keeper and slips stand behind the camera on the delivery.
- Everything is procedural; no third-party file ships (Xbot.glb was removed in v8.6). Persistence is localStorage only.

v5 design decisions:
- **`Match` owns the match, `main.js` only renders it.** `main.js` asks `match.battingSide`/`userBatting` for who bats, `match.inningsOver(live)` for when to stop (all out, overs up, or the chase reaching `target = first innings + 1`), and `match.result()` at the end. `setupSides()` re-dresses rosters, kits, crowd and HUD for each innings.
- **AI batting uses the same physics and fielding as the human.** At release `aiShotPlan` picks leave/defend/attack, loft, aim, step-out and a planned timing `t` (same units as a human hit: 0 = middle of the window, negative early, positive late). The swing animation starts ~0.12 s before the ball reaches that point, and `physicsStep` registers the hit when the ball crosses the planned z. This makes AI timing independent of frame rate (human contact is checked per frame). `swing.ai` disables the human window test for that swing.
- **AI intent** rises with the required rate, late overs and difficulty, and falls with wickets lost. It also sets how bravely the AI runs (`aiRunRisk`).
- **User bowling (v5 simple control).** Before each ball choose line (Leg/Middle/Off = x -0.2/0/0.45 at the stumps) and length (Yorker/Full/Good/Short ranges). `userDelivery` adds error from the bowler's `lineSpread`/`wideChance` and `difficulty.bowlError`; the random variation only supplies the movement. **v6.0:** you also pick pace (Q/E) and release on a sweeping meter; `resolveRelease` turns the press into an error multiplier (and a no-ball roll) that is passed to `userDelivery` as `errMul`, and pace scales ball speed. Each over starts in state `pick` (choose bowler), then `aim`.
- **Difficulty** (`DIFFICULTIES` in `match.js`): `aiTimingSigma`, `aiAggression`, `bowlError`, `userWindow`, `fieldSkill`, `fieldAdapt`. `adaptField` moves up to three outfielders toward where you keep scoring (boundaries and twos or more) when you bat.
- **Record** is one JSON object under `cricket-record-v5` (played/won/lost/tied, streak, best score per match length, results by difficulty, last 10 matches). `normalizeRecord` accepts corrupt storage; pre-v5 `cricket-best-N` keys seed a fresh record only.

## Known gaps
- Hard AI boundary share about 23 to 26% (measured 2026-12-12, two seeds), to be compared with Sego's own rate (v8.34 records it) in item 20.
- The chasing AI does not visibly slog at the end.
- Balance, feel and most looks are only approved by Sego's hand-play; bots cannot do it. Audio mix is untuned.
- Frame rate: one short M2 reading (Kolkata, Standard, 60 fps).
- Awards and player stats do not exist for tournaments; a tied knockout you play is given a winner from the tournament seed unless the match plays its own super over. Keyboard on laptops and Casual touch controls on phones (v8.36, landscape; not yet hand-played on a real phone); no gamepad until v9.2. Weather is drawn but there is no wet pitch, rain sound, rain delay or DLS.
- New batters pop in (no walk-on). Partnership length is not modelled.
- The Cricsheet data licence was not verified: do not ship real-player data without checking.

## Phased roadmap
| Phase | Theme | Status |
| --- | --- | --- |
| v1 to v8.33 | Prototype through match depth, venues, players, look pass, the shot audit, the `main.js` split, landmarks, moving life, player styles, and v8.33 tournaments (shipped phases: `docs/archive/`) | Shipped (hand-play still owed for parts) |
| v9 | Presentation: highlights, replay extensions, venue graphics | Planned |
| v9.4 | Tuning: AI batting harder and more realistic on Medium, Hard a real step up (three levels kept) | Built, hand-play and fingerprint regeneration owed |
| v9.5 | Polish: presentation and feel (the roadmap below), plus the older gameplay-feel leftovers | Planned |
| v9.9 | High quality tier | Planned |
| v10 | Modes and input | Partly in "Next items" |
| v11 to v13 | Touch, iOS web app, native iOS | Minimal touch pulled forward (item 19); the rest later |

**Balance targets Sego approved:** boundaries at Sego's own rate per legal ball, for both sides (Medium feels about right to him; 2026-12-14, replaces 15 to 20%; v8.34 records it on the home record panel: read it after he has played about 120 balls, item 3); bowling second is not a guaranteed win, but good bowling must visibly change momentum.

#### Where the plan comes from
The order below was built from several outside reviews on 2026-12-12 and confirmed by Sego. Every suggestion, what was checked in the code, and where each one went: `docs/reviews/2026-12-12-outside-reviews.md`. Read the matching part when you start an item.

#### Untangling after the v8.32 split (not scheduled)
Each phase can ride along with a feature. Check with `tools/fingerprints.cjs`.
1. Make variables that only one file uses (about 35 of 183) private to it.
2. Group related fields by area (`S.replay`, `S.intro`, `S.camera`), one area at a time.
3. Give each two-file variable one owner and a function for the other.
4. Core match state (`state`, `match`, `cfg`) and the import cycles between files: only when a feature needs it.

#### Next items (reordered by Sego, 2026-12-17)
**iOS scope (Sego, 2026-12-15):** playable in iPhone Safari is enough for now; the Home Screen web app (v12) and native app (v13) are not wanted yet.

**Why this order:** the goal is friends and family, mostly on phones, then laptops; Xbox later. Their feedback is the scarcest input, so the game is made ready to hand out first, and touch comes before anything that only Sego's own play needs.

1. **v8.34 "playtest-ready" (this release; sim-neutral, all 15 fingerprints identical):** richer bug report, phone and Xbox start tier, one `esc()`, phone basics (viewport, gestures, safe areas, rotate card, short-screen layout, one Nets card on the home screen), Sego's boundary rate (item 3), and `docs/PLAYTEST.md` (item 24).
2. **v8.35 touch design spike:** a short design doc and a layout at 844x390 and 390x844; no sim changes. The only phone mode for the rollout is **Casual**: tap to swing, swipe direction to aim, the game picks the shot from the ball and the swipe, timing still sets quality; phone bowling is simplified (tap line and length, one pace choice, one release tap). Full controls on phones come later.
3. **v8.36 Casual touch controls (item 19; built, awaiting Sego's phone hand-play):** batting by tap and swipe, bowling by strip, pace and Release, every touch input logged (`tch`), a tighter phone camera. Open for the next release from his notes: the three 390 px layout fixes, Advance, left-handed layout, Easy window, back-dating, the tap-on-pads assist, the phone zoom value.
4. **v8.37 broadcast cosmetics (this release; display only, sim-neutral; the last v8.x):** Manhattan and worm charts (an "Overs" tab beside the wagon wheel in the result card and pause panel; a small worm on the between-overs card), a pressure bar on the striker's card, reduced-motion handling for the over card. The km/h readout already existed (top pill at release and bounce) and is unchanged.
5. **v9.0 "share" (built 2026-12-17; desktop hand-played, phone not):** share links and the daily match (`src/modes/share.js`), the replay phone zoom, `TAP_ASSIST` on, and the first phone-note fixes (Menu, Pause, Stance, Field, Full screen, Defend latch, Review button, device-specific hints).
6. **v9.1 touch polish (built 2026-12-17, layout parts only; phone not hand-played),** from his phone notes: the three 390 px layout fixes, Advance, left-handed layout, Easy window, back-dating, `PHONE_ZOOM`, a Next challenge button on the touch result card, a Full button in the menus, and whatever his phone play of v9.0 finds.
7. **v9.2 gamepad and controller-navigable menus (Xbox; Sego, 2026-12-17),** TV layout and button prompts.
8. **v9.2.1 phone fixes (BUILT 2026-12-17 on branch `chore/priorities-v9.2.1`, emulated phone only, not on a real phone; also the Menu-button reach fix and the Xbox WebGL retry and error detail; display only, sim and all 15 fingerprints untouched; from the outside review of 2026-12-17, not yet confirmed by Sego).** (a) While batting on a phone, `#score` (min-width 268px, about 275x108 at 844x390) covers the bowler: show a one-line strip about 36px tall (flag, score, overs, target or run rate), fade it to about 30% from run-up to contact like `body.aiming #cards`, move Review dots, difficulty and PP label to Pause. Open: keep the chase target visible while batting second. (b) `#tDefend` and `#tStance` sit on `#cards` (`#bat1`, `#bat2`) and the new-bowler card: under `body.touch-only` move those cards right of the buttons (left about 100px plus safe-area inset). (c) Add a bounding-box overlap assertion to `tools/mobile.cjs` at 844x390, 932x430 and 667x375, batting and bowling views. (d) Delete the stale "There is no gamepad support yet." in `README.md`. (e) Loop `tools/determinism.cjs` at Quick and Broadcast to reproduce the intermittent failure; treat it and the touch-pass flake as bugs. Then ask Sego to recheck on his iPhone 17 in Safari (notch, bottom bar and feel are real-device only).
9. **PR gate (BUILT 2026-12-18 in v9.3 work):** `fingerprints` and `phone` jobs run on every PR (not on the deploy gate). `tools/padcheck.cjs` is **not** in CI yet.
10. **Naming clean-up (pulled forward from "Selling: parked"; Sego has not yet confirmed):** only the renames, not the lawyer review. English franchises use real county names (Middlesex, Lancashire, Yorkshire and others); "Kolkata Night Hawks" in purple and gold echoes the real Kolkata side (change name stem and colours together); one search pass over the 80 grounds ("Lone Star Park" is also a Texas racetrack); check generated squads against real players. Settle naming rules now so new teams and grounds stop adding to the bill.
11. **v9.3 playtest wave,** on phones first, then laptops; fixes from it; then the "broadcast" release, decided by the feedback. Before sending it out, hand-play one full tournament on a laptop. Later items stay parked.
    Player and presentation work is the roadmap in **"v9.5 polish roadmap"** below (scheduled for v9.5 on 2026-12-18) (outside review of 2026-12-17 merged with Sego's own list, 2026-12-18). Phone notes of 2026-12-18: a card with team names and the venue shows for a few seconds at each over start while batting (the code shows the innings splash only on ball 1 and the intro only at match start: ask him for a screenshot or the ball it follows, then use `tools/overstart.cjs`); the bowling scoreboard blocked the pitch (one-line strip built, not seen on a phone); pace felt easier to hit than spin (parked, see HANDOFF).

**Watch list from the review (needs Sego's hand-play before any retune):** Hard difficulty may not reward bowling yet. The AI edges 0.5 to 0.7% of balls on Hard (the test bot 9 to 11%), and perfect bowling moved Hard wickets by only +24 and +10 on seeds 3 and 11, inside the noise of about +-15. Hard chases lose 14 to 21 wickets per 20 matches against 41 to 44 on Medium. AI boundary share is 8 to 14% against the 15 to 20% target (his own record replaces the target). Also check whether the umpire hides the release point in Broadcast on a phone.

**Code health (as files are touched, no scheduled release):** the 19 files in `src/game/` form one import cycle around the shared `S` object; break it one seam at a time, starting with `context.js`, and add unit tests for match flow transitions as it breaks. Trim `HANDOFF.md` to current state and rules and drop hand-typed test counts (726, 718 are stale).

**Cheap polish ideas, in order (each on its own branch, compared by screenshot at Broadcast size; after the playtest wave):** contact sheet at real Broadcast size; secondary motion; contact and release moments; `?toon` compare; keeper crab walk (needs his exact moment); skyline depth; ball seam and dusk cue; sound feel; replay wipes and a post-match highlight. Laptop extras: key remapping, "Copy result" button, a short "How was that match?" prompt.

**Later (parked, not scheduled):** High quality tier (item 22), Career (item 23), signature buildings (item 16), richer crowd audio (item 11), more scenery.

**Stage 1: enjoyable for Sego, then playable on phones**

| # | Item | Cost | Needs | Done when |
|---|---|---|---|---|
| 1 | Hand-play catch-up (Sego's time, plus small fixes) | 0.25 | | Series, save code, byes, challenges, overthrow, franchise leagues, newer grounds, commentary ticker and crowd audio each marked fine or noted |
| 2 | Bowling check: fix `tools/balance.cjs`, then vary release apart from line and length. Its "tight" plan sends meter position 0.0, which grades as a poor release (the sweet spot is 0.72) | 0.25 | | Two seeds show what each contributes; Sego decides whether to retune |
| 3 | Record Sego's boundary rate (**built v8.34**; read the number after about 120 balls) | 0.25 | | His boundaries per legal ball are saved, leaving out simmed balls; it replaces the 15 to 20% target |
| 4 | Volume slider (**built** after v8.29, hand-play owed) | 0.25 | | Level is saved; mute still works |
| 6 | Profile all the grounds (**done for the first 72**: `docs/venue-profile-v8.29.md`, `tools/groundprof.cjs`; the eight v8.33 grounds are not profiled yet) | 0.25 | | Draw calls and triangles listed for each |
| 7 | Wipes around replays | 0.5 | | No input lost; Reduced motion skips them |
| 8 | Worm and Manhattan charts (**built v8.37**) | 0.5 | | Totals match the scorecard |
| 9 | Ball tracking after bowled and lbw | 0.5 | | Path ends where the ball did; fingerprints unchanged |
| 10 | More replay angles | 0.5 | | Fingerprints unchanged |
| 11 | Richer crowd audio (**later**) | 0.75 | | Sego prefers it |
| 12 | Nets drills with targets | 0.75 | | Pass or fail is saved |
| 13 | Dress the 40 single-ring grounds (to be revised if Sego sends stadium prompts) | 1 | 6 | Each looks distinct; frame rate holds on the M2 |
| 14 | A bowler that learns you (**built v8.26**, hand-play owed) | 1.25 | | Repeating one scoring shot gets harder; replays match |
| 15 | Highlights reel | 1.25 | 10 | Plays the key balls after a match |
| 16 | Signature buildings for about 10 grounds (**later**) | 1.25 | 13 | Sego recognises them |
| 17 | Player movement and animation | 1.5 | | Sego prefers it at Broadcast size |
| 19 | Casual touch controls for phones (**built v8.36**, awaiting phone hand-play; the 390 px layout fixes are still open; the minimal part of v11) | 1.75 | | A full match, bowling, menus, toss, tournaments and nets on a real phone in landscape; every touch input logged; HUD and menus fit at 844 by 390 |
| 20 | Hard balance | 2 | 2, 3, 14 | Better timing and bowling clearly pay |
| 21 | Tournament (championship mode, below) (**built v8.33**: World Cup and all six franchise leagues, standings, saved; awards, player stats and a World Cup Qualifier are not built) | 2 | | A season finishes and is saved |
| 22 | High quality tier (**later**) | 3 | | Looks different from Standard and holds 60 fps |
| 23 | Career with unlocks (**later**) | 3 | 21 | Progress survives a reload |

**Stage 2: share with friends and family**

| # | Item | Cost | Needs | Done when |
|---|---|---|---|---|
| 24 | A short "how to play and send feedback" note (**built v8.34**: `docs/PLAYTEST.md`) | 0.25 | | A friend can play and send a note without help |
| 25 | Colour-blind cues | 0.5 | | Charts and release meter readable without colour |
| 26 | Daily seed (**built v9.0**, desktop hand-played) | 0.5 | | Same date and version give the same setup |
| 27 | Share links (**built v9.0**, desktop hand-played) | 0.5 | 26 | A link opens the same teams, ground and seed |

**When wanted:** gamepad and controller-navigable menus for Xbox (1, after item 19's input layer; step 6 above); key remapping (0.75, after item 19; the help panel shows the chosen keys); bottom score strip (0.75; reopens "keep the current HUD"); online play (6 or more; needs a server).

**Dropped or merged:** pause on phones (done: the game pauses when the tab is hidden); crash reporting (the bug report covers it, and sending automatically would break "nothing is sent"); recorded commentary (no third-party file ships, and it needs recordings and licences); Quaternius models (Sego, 2026-12-14: found they added little).

**Selling: parked** (Sego, 2026-12-14; come back to it later; renames proposed forward as item 10, store notes: App Store guideline 4.2 wants more than a web wrapper, so plan offline play, haptics and durable saves, plus a manifest and offline cache; Steam has a $100 fee, a 30-day wait and an AI-content disclosure; recheck policies before acting; the review is not legal advice). Legal review of team names, flags, franchise names that echo real ones and the game's own name; asset and library licences; making the repo private (on GitHub Free that takes the Pages site down; with Pro the site stays public); privacy page; Electron for Steam; Capacitor and the App Store.

**Championship mode** (item 21; Sego, 2026-12-13): a league's teams in a round robin and final, with a points table, net run rate and progress saved between matches; matches you do not play are worked out from team strength. Career stats, records and trophies are item 23.

**Before spending on player meshes:** make a contact sheet of players at their real on-screen size in Broadcast, then try a `?toon` outline A/B next to `?flat`. Animation (follow-through, anticipation) and kit fabric normal maps are the likely next gains.

**Players and scenery (2026-12-15).** v8.29 did the real-size comparison (`docs/player-compare/`): in Broadcast play a figure is about 60 to 110 px tall, so face detail does not show and traits must read in shape, colour and movement. Undecided: the `?toon` outline (it would need to be much cheaper to ship). v8.30 was meant to fix the plain natural scenery, awaiting his eye; further player work is body only (Sego, 2026-12-16).

**Tidy-up, alongside other work:** drop `V8OFF` switches that are no longer used for comparison.

**TV-programme feel (Sego, 2026-12-15: the game is positioned as a TV programme).** In the v8.27 skyline branch: birds, a distant aircraft or blimp, boats, aviation lights, Broadcast camera sway, pavilion flag and bunting, ring-road traffic, a team line-up flash card and a venue flash card. A later broadcast release (unscheduled): delivery speed readout, replay package (items 7, 9, 10), between-overs graphics (item 8), cable-cam on sixes. Player graphics come after the venue work.

#### Idea backlog from the outside reviews (unscheduled; Sego picks)
- **Best value:** share links and a daily seed (a seed is only comparable within one version); gamepad, then a minimal tap-and-swipe touch mode (would come before v11)
- **Modes:** nets drills with targets; four-team mini-tournament; a "Realistic" difficulty without marker or radar; `?quick` one-over start; save and resume from the event log (breaks across sim changes)
- **Weather:** rain delay with a simplified DLS target; pitch footmarks and dust
- **Looks:** scorebug restyle (reopens "keep the current HUD"); ball seam that shows swing and turn, brighter ball at dusk and night; night multi-shadows; night window and stairway glow; aviation lights; pavilion flag and bunting; ring road and car park; thinner, shaded upper-tier crowd; darkening under the stands; a glow over the city at night; dark terrain ring outside the stands; slight Broadcast camera sway; shirt flutter; a "batter under pressure" meter on the batter card
- **Tech:** a `?poses` viewer

#### v9 Presentation, medium (planned)
- [ ] Highlights and replay extensions (about 2): last wicket or boundary, DRS on the replay, an end-of-match reel.
- The venue graphics upgrade is items 4 to 6 above (London and Kolkata are the pilots).

#### v9.5 Polish and gameplay feel (planned; Sego moved the polish roadmap here on 2026-12-18)
- [ ] The "v9.5 polish roadmap" section below (items 0 to 12 and the laptop extras).
- [ ] Scope for gameplay feel comes from Sego's hand-play of v8.5 and v8.6 (DRS, charts, cards, players, nets hints, intro cards, franchise leagues, grounds); leftovers: turn-back that shows, best stand on the result card, Hard balance.

#### v9.9 High quality tier (planned; the heavy item, last)
- [ ] `src/render/quality.js` still has High identical to Standard. Bloom, grade and sky reflections already ship at Standard (v8.10.0). Planned: ambient occlusion, fuller image-based lighting, higher-resolution textures and models, an automatic pick between Standard and High. About 2 to 4 sessions, paced by M2 frame-rate readings. The players are stylised code-made figures: no code-only work makes them look like a licensed TV game.

#### Leftovers from shipped phases and the 2026-12-11 outside review (unscheduled)
- [ ] Hand tuning of Easy, Medium and Hard (`DIFFICULTIES` in `src/match/match.js`)
- [ ] Bowler animation checked from the Broadcast bowling camera (hand-play)
- [ ] Turn-back running that shows (batters misjudge the set-off; re-measure); best stand on the result card
- [ ] AI field tweaks made the batter slightly better off (not retuned)
- [ ] Scoops, switch hits, extra bowling actions; walk-on for new batters; bowler end changes
- [ ] Highlights reel, celebration and umpire camera shots, toss ceremony
- [ ] Music, richer chants, appeal and umpire sounds, commentary voice, mix tuning
- [ ] Match narrative and momentum, form
- [ ] Scoring realism: fewer wickets, more ones and twos
- [ ] Sixes camera keeps the rope and crowd in frame (Classic is still low)
- [ ] Heavy look: one bending body with smaller heads and real helmets; crowd with heads, shoulders and empty seats
- [ ] Stadiums: stairways, columns, roof trusses, a landmark per ground, haze, lit windows
- [ ] Menu: favourites, map pins, ground profile with live conditions; pitch map length bands

#### Deferred on purpose
Selling (parked), the iOS web and native apps (v12, v13), large animation asset replacement.

#### Rules for every release (adapted from the outside review)
1. Read `HANDOFF.md`, this file, the CHANGELOG and the module you will change first. Do not assume a feature is missing; improve what exists. No rewrites of working systems.
2. Before building: present scope, affected files, expected gameplay impact and regression risk, and ask Sego scope questions (his saved habit).
3. Preserve determinism, seeded randomness, event-log compatibility and the split between pure logic and rendering. Animation never changes the sim.
4. Prefer outcomes that come from physics, ratings and pressure over flat probability tweaks. Tuning numbers are allowed in an arcade game where nothing else will do; say so when used.
5. Bots can measure and compare but cannot approve balance: hand-play by Sego is the gate. Do not mark a feature done because tests pass.
6. After each release: `npm test`, `npm run build`, determinism in Classic and Broadcast, headless screenshots or contact sheets, `tools/smoke.cjs` (it goes through the intro; runs that skip it hid the v7.7.4 freeze), update PROJECT_STATE, CHANGELOG, README, QUICKSTART and the handoff, on one feature branch per release; version numbers and the docs pass when Sego asks; no zips unless he asks.
7. Keep 60 fps on the M2 at Standard; check the `L` overlay by hand.
8. Do not combine unrelated gameplay and animation changes in one release.

### v9.5 polish roadmap (outside review of 2026-12-17 on v9.2.0, adopted by Sego 2026-12-18 and scheduled for v9.5 the same day, after v9.4 became the tuning release; nothing below is built unless marked)
Selling is out of scope (Sego), so presentation is the biggest score gap (6 of 10). Desktop browser is the main target, phones second. Impact is the reviewer's judgement from tools and screenshots; the game was never hand-played in the review. **Sego chose one branch for the whole release** (not the review's branch per item): one commit series, but still a Broadcast-size before and after screenshot pair for every item, and he merges.

**Hard rules for every item:** (1) display-only: nothing the 15 fingerprints cover changes; if a change touches sim state, stop and ask. (2) Replays and share links keep working; input logging stays intact; effects derive from sim events and never feed back. (3) No clock or random in view effects that could leak into the sim; use the existing view-side timing and seeded helpers. (4) Every new effect is gated by the existing quality tier; heavy ones (bloom, depth of field, outline) are off on the phone tier and on by default on desktop High; extend the tiers, never a parallel switch. (5) Camera shake, FOV punch, slow motion and wipes respect Reduced motion. (6) Code-made art only; sound stays WebAudio. (7) Draw calls matter (`?toon` is about 540 extra): prefer instancing and post effects.

**Checks for every item:** `npm test`, `npm run build`, `node tools/smoke.cjs`, `node tools/determinism.cjs` at Quick and Broadcast, `node tools/fingerprints.cjs` (unchanged); browser tools one at a time with long timeouts; screenshots at Broadcast size on the Classic and Broadcast cameras; say plainly what was not verified (phone feel, frame rate, Xbox). Report per item: what changed, files, before and after, check results, frame time or draw calls, not verified. iPhone Safari has tight memory and GPU limits; stay on WebGL2; no haptics on iOS; audio needs a tap.

**Items, in order:**
0. **Contact sheet at real Broadcast size.** `tools/playersheet.cjs` is built (day pass worked; the night pass and the HTML sheet need a re-run). Use it to decide which later items are worth doing. At 1440x900 the near figures are about 110 to 170 px tall and the striker and fielders about 50 to 60 px.
1. **Impact feel:** a short view-side hit-stop on bat contact; a small FOV punch or shake on fours and sixes; a slow-motion beat on a wicket; a brighter, quick contact flash. Includes his "short hold on contact and a camera nudge on a boundary".
2. **Secondary motion:** follow-through, overshoot, anticipation, body lean, shirt flutter; the best animation on the batter's contact pose and the bowler's release. **Keeper "crab walk":** ask him for the exact moment before touching `keeper.walk` in `src/game/view/frame.js`.
3. **Screen finish (desktop High only):** gentle bloom, colour grade or LUT, vignette; light depth of field in Broadcast only. Measure draw calls and frame time before and after.
4. **Particles:** dust where the ball pitches, grass bits on a shot, a faint ball trail; one points system or instancing.
5. **Ball readability:** rotate the seam to show swing and spin; a brighter ball cue at dusk and night.
6. **Skyline and ground depth:** fade tower bases toward the haze, three haze bands for distant buildings, a stand shadow band, warmer night window glow; bake cheap ambient occlusion into vertex colours; real shadows for players and ball only.
7. **Sound feel (code-made):** a stronger bat crack by timing tier, a crowd swell on a six, a glove thump; keep the audio unlock behaviour.
8. **`?toon` outline: a decision, not a build.** Compare against `?flat` by eye at Broadcast size and report whether the look justifies about 540 draw calls. Never default without his say. (`tools/playercompare.cjs` already makes the pair.)
9. **Replay wipes and a post-match highlight** (items 7 and 15 of the older list); do together with cutscene upgrade 6 below. Keep input logging; respect Reduced motion.
10. **Conditional: licensed motion clips retargeted onto the existing rig.** Only if code-made motion stalls after items 1 and 2 and the sheet shows motion is the problem. Recorded joint animation on the existing rig, not new meshes (the Quaternius and Rocketbox spikes were body packs and added little). Before any purchase confirm the pack has cricket clips and read the licence (a browser game ships its clips to every visitor and the repo is public; many licences forbid redistributing raw clips). Time-boxed spike on one batting stroke, compared on the sheet. Ask him before spending money.
11. **Whites kit option (his request, 2026-12-18).** Decided: a **Whites setting on match setup that works with any match** (not tied to a new Test mode), **white with team-colour trim** so the sides stay readable; saved with the other setup choices, default off. Code (confirm before editing): `src/players/teams.js` (`kitFor`, `patternFor`, `KIT_PATTERNS`), `src/players/humanoid.js` (`setKit`, shirt, pants and trim colours; collar, sleeve band, trouser stripe, cream thigh guard), `src/game/flow/matchsetup.js`. Shirt and trousers go cream-white; primary and secondary colours move to collar, sleeve band, trouser stripe and cap or helmet; keep sash or pinstripe only if readable on white. **Readability is the risk:** extend `kitFor` so trim and headwear of the two sides stay clearly different; test every pair with similar colours; check pads, gloves, the keeper's kit and the thigh guard (it may vanish on white); shirt-back name and number legible on white (use the primary colour); intro cards and the scoreboard flag still read. Verify kit choice is in no fingerprint or replay (if it is, stop and ask); if the setting must travel with share links or save codes, check `src/modes/savecode.js` and keep old codes valid. Screenshots at Broadcast size, both cameras, day and night, for at least three team pairs including two that look alike. A red ball for whites is optional: ask him first.
12. **Cutscene upgrades (he asked for ideas).** Pieces (confirm before editing): `src/camera/cutscene.js`, `flyover.js`, `replay.js`, `replayrig.js`, `src/hud/introcards.js`, `src/game/flow/matchflow.js`, `results.js`, `src/players/reactions.js`. Cutscenes stay at the Broadcast camera's distance (v8.15: players do not hold up close); lean on camera moves, light, cards, crowd and sound; camera paths stay pure functions of time. Order: (1) match-end presentation: handshake line, a player-of-the-match card from the match stats, confetti, a trophy lift for a tournament or series win (today "Your trophy." is only text); (2) wicket beat: a celebration shot, then the batter walking off and a crowd reaction; (3) milestones: fifty, hundred, five-wicket haul; (4) walk-out after the line-up cards; (5) toss on the pitch with a low camera (`flipFor` and `resolveToss` unchanged); (6) replay upgrades: a wipe, a second angle for wickets and sixes, a highlights reel (with item 9); (7) TV grammar: cutaways, lower-third name bars, cross-dissolves; (8) light: floodlights coming on at dusk, golden hour for the walk-out. Every cutscene is skippable, shorter after the first time, respects Reduced motion; view-only; must not change input timing (check `INTRO_HOLD` and the over-break flow); each beat a few seconds and no longer intros (cut from 16 s to 10 s at his request); heavy extras gated by tier.
**Laptop extras (his list):** key remapping (parked today), a "Copy result" button with seed and score, a short "How was that match?" prompt after the first match.

### v10: Modes and input
**Goal:** reasons to keep playing, and more ways to play. **Done when:** you can finish a tournament season and play on a gamepad.
- [x] Tournament or league with bracket, standings, saved progress (v8.33; hand-play owed. Still open: awards and player stats across matches, a World Cup Qualifier from the four sides left out of the cup)
- [ ] Career mode and player stats screens
- [ ] Rivalries and storylines: a recurring rival in a tournament run, revenge matches against teams that beat you, milestones that carry over (career hundreds, best figures)
- [ ] Records and achievements: ground records, head-to-head tables, a trophy cabinet, unlockables (kits, stadium times of day), built on the v7.0 event log and stats
- [ ] Gamepad support (Xbox controller via the Gamepad API), built on the input layer from v11 step 1 if that has landed; otherwise add it here as the first user of an action map
- [ ] Local two-player mode
- [ ] Optional: ratings derived from public stats (verify licence first), still with fictional names

### iOS track (v11 to v13)
**Why separate phases:** iPhone and iPad are a different platform in three ways that each need their own work: touch input and small landscape screens (v11), Safari's rules for web apps and WebGL (v12), and packaging, signing and the App Store (v13). Do them in order; each ends with something you can run.

**Limits of working here:** no iOS device is available to the build tools. Everything marked "real device" or "Xcode" below can only be checked on your hardware, and the first unchecked item of each phase should be to do that check.

**iOS readiness rules (apply from now on, in every phase, so v11 to v13 stay small):**
1. New gameplay input is an *action* (`swing`, `loft`, `aimLeg`, `aimOff`, `defend`, `stepOut`, `bowl`, `lineLeft`...), not a key code scattered through `main.js`. Keys, gamepad and touch will all feed the same actions.
2. Every control has a visible on-screen button with a hit area of at least 44 by 44 CSS pixels; no feature may need a keyboard, a mouse hover or a right click.
3. Use pointer events, not mouse events.
4. All `localStorage` access goes through try/catch (already true) and the game must still run when it is empty or blocked.
5. No new assets or per-frame allocations without checking memory; Safari kills tabs that use too much.
6. Layouts are tested at 844 by 390 (landscape phone) as well as desktop.

#### v11: Touch and mobile foundations
**Goal:** the whole game is playable by touch in any mobile browser, with a sensible frame rate. **Done when:** on a real phone you can start a match, win the toss, bat, bowl and see the result without a keyboard, at 30 fps or better on a mid-range phone.
- [ ] Input layer (`src/core/input.js`): maps keyboard, pointer/touch and later gamepad to actions; the mapping and gesture logic are pure and unit-tested (e.g. drag direction to aim, drag distance to loft)
- [ ] Touch batting: tap to swing; hold buttons or drag for loft, aim leg/off, defend and step out
- [ ] Touch bowling and toss: the existing buttons already work; add swipe on the pitch to move the target marker
- [ ] Responsive HUD and menus for short landscape screens (the v5 bowling panel and result card need compact layouts), `viewport-fit=cover` and safe-area insets so nothing hides under the notch or home bar
- [ ] Landscape-first; show a "rotate your device" prompt in portrait
- [ ] Stop browser gestures from interfering: no double-tap zoom, no pinch zoom, no pull-to-refresh or rubber-banding (`touch-action`, `overscroll-behavior`)
- [ ] Quality tiers from the v7 setting with an automatic pick (cap pixel ratio, shadow map size, crowd count, fewer lights); auto-lower when frame rate drops
- [ ] Pause on `visibilitychange` and when the device sleeps; resume audio after the first touch
- [ ] Real device: measure frame rate and memory on one phone and one tablet, and record them in this file

#### v12: iOS web app (Safari and Home Screen)
**Goal:** it runs well in Safari on iPhone and iPad and can be added to the Home Screen like an app. **Done when:** after "Add to Home Screen" the game opens full screen, works with airplane mode on, and keeps your record between launches.
- [ ] Real device: test on at least one iPhone and one iPad, and on the oldest iOS version you want to support; keep a short test matrix in this file
- [ ] WebGL: confirm WebGL2 works, handle `webglcontextlost` / `webglcontextrestored` without a reload, and keep texture and geometry memory low enough to avoid Safari reloading the tab
- [ ] Web audio on iOS: unlock on the first touch, resume after interruptions (calls, backgrounding), and check how the ring/silent switch affects sound; document what players should expect
- [ ] Web app manifest, `apple-touch-icon` and splash images, `apple-mobile-web-app-capable` and status-bar meta tags, so it opens full screen from the Home Screen (iPhone Safari has no fullscreen button, so Home Screen is the way)
- [ ] Offline: service worker that caches the build; test an update flow so a new version is picked up
- [ ] Storage: check that the record and settings survive Safari's storage clean-up rules; add record export and import (a JSON text box) as a backup
- [ ] iPad: larger layouts, keyboard and trackpad still work, Split View and Stage Manager window resizing do not break the canvas
- [ ] Add hosting notes (HTTPS is required for service workers and Home Screen features; a local network address over plain HTTP will not give you those)

#### v13: Native iOS app
**Goal:** an installable iOS app built from the same code. **Done when:** a TestFlight (or cable-installed) build runs on your iPhone with native haptics and no browser chrome. Optional last item: App Store submission.
- [ ] Decide the wrapper: Capacitor (WKWebView around the Vite build) is the default plan because the game is already a static web build; the alternative is a native Swift rewrite, which this project does not plan
- [ ] Capacitor project (`@capacitor/ios`), bundled `dist/`, app icon set and launch screen
- [ ] Native touches: haptics on bat contact, wickets and boundaries; status bar and home indicator hidden; audio session set so sound plays alongside or over other audio as you prefer
- [ ] Performance in WKWebView on a real device: compare with Safari, check ProMotion (120 Hz) frame pacing and thermal throttling over a 10-over match
- [ ] Build and signing on a Mac with Xcode: a free Apple ID can install on your own device (builds expire after about a week); TestFlight needs a paid Apple Developer Program membership
- [ ] Add an iOS build, install and update section to `QUICKSTART.md`
- [ ] Optional App Store release: privacy answers (the game collects no data), age rating, screenshots, and a fresh look at the "all players are fictional" and no-real-logos rules for review

### Cross-cutting tracks (any phase)
- **Quality:** keep `npm test` green; add a unit test for every new pure rule; pull requests run tests, build, the smoke run, determinism and balance warnings.
- **Balance:** after each gameplay phase, play a few matches on each difficulty and adjust the constants; record what you changed in the CHANGELOG.
- **Accessibility:** colour-blind-safe team colours and result colours, text that stays readable on the big screen, an option to reduce motion (camera shake, flashes) and to enlarge HUD text.
- **Docs:** README, QUICKSTART and this file stay accurate each phase (see Conventions).

## Conventions
- Content that will grow (venues, cities, skylines, weather) lives in pure registries with a validation test; add entries, not code branches.
- Keep pure logic in `rules.js`/`physics.js`/`teams.js`/`match.js`-style modules with tests; keep rendering out of them.
- Name new test files by feature. Remove a `V8OFF` switch once Sego has confirmed the feature by hand. Do not type test counts into docs.
- At a version bump (when Sego asks): update `src/core/version.js`, `package.json` and `package-lock.json` versions, `CHANGELOG.md`, `HANDOFF.md`, this file, `QUICKSTART.md` and the README, and tick the roadmap boxes that shipped.
- No zips unless Sego asks. If he does: `zip -r prime-time-cricket-vN.zip prime-time-cricket -x "prime-time-cricket/node_modules/*" "prime-time-cricket/dist/*"`.
