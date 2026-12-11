# Project State: Arcade Cricket

**Current version:** v8.11.0 (Kolkata skyline pilot: cantilever bridge and marble memorial landmarks; London and Kolkata are the venue-upgrade pilots, rollout to the other 53 grounds planned; live build https://swagatamsarkar.github.io/cricket-game/; on top of v8.10.0 (look pass: bloom and grade, soft shadows that follow the camera, a sky reflection map, grass and pitch textures with normal maps; on top of v8.9.0 (left-handed batters: three per squad, mirrored look, shots, fields and AI, a small matchup, hand shown on cards and charts; on top of v8.8.0 (menu: ground filters, match-day banner, recent matches, slower menu orbit; on top of v8.7.1 (HUD quick fixes: honest delivery-length label, back-foot defence label, less HUD overlap; on top of v8.7.0: commentary ticker, reactive crowd audio, lighting pass, cheap look polish, GitHub Pages; before that v8.6.0: code-made players with faces, hair and turbans; Xbot removed; pitch wear; IPL mode with fictional franchises; 55 grounds; first-run tutorial; weather report and opening cards in the intro; nets hints; fatigue dropped) on top of v8.5.0 (forty grounds, continent menu, map fly-down, chase slog, DRS, wagon wheel and pitch map, broadcast cards; named v8.4 in the plan until 2026-12-10, when Sego renumbered it v8.5 and moved Players and pitch to v8.6) on top of v8.3.0 (match depth: powerplay scaled to the match with a two-outside-the-circle rule, the current partnership and its small effect, turn-back running; v8.2.0: fielding depth: dive catch, throws and run-outs, keeper stance, stop/collect/catch with ratings; varied reactions, pacing, mistimed shots, a three-tab match setup, the ball in the bowler's hand, AI field tweaks per batter; v8.1.2: weather drawn, softer hit effects; v8.1.1: venue and weather conditions on the ball, setting a batter up; v8.1.0: batting depth, bowling depth: choose your pace delivery, risk and reward, bowler specialties, delivery feedback; varied dismissal reactions and cutscenes; 24 grounds). Built on v7.0 Foundations (seeded matches, event log, quality tiers, L overlay, registries). The next release is v8.2 (fielding and match depth).
**Last updated:** 2026-12-11 (v8.11.0). Current state, rules and next steps are in `HANDOFF.md`; this file holds the architecture and the roadmap.
**Goal:** Stylized 3D arcade cricket for personal play, browser-based (Vite + Three.js), because Xbox store cricket games are poorly reviewed. PC first; iPhone and iPad are planned (phases v11 to v13).
**Owner:** Sego. Personal use only. All players are fictional; no real names, likenesses or logos.

## How to resume in a fresh context
1. Read `HANDOFF.md`, then this file, then `QUICKSTART.md` and the top of `CHANGELOG.md`.
2. `npm install && npm test` (expect 499 passing at v8.11.0).
3. Skim `src/main.js` (state machine and match flow), `src/match.js` (pure match logic) and the module you will change.
4. Ask Sego scope questions, then pick the next unchecked item in the roadmap below. Keep pure logic separate from rendering and add unit tests for it.

## Architecture
| File | Responsibility |
| --- | --- |
| `src/main.js` | Game loop, state machine (`menu`, `toss`, `intro`, `aim`, `runup`, `bowling`, `pass`, `hit`, `run`, `result`, `outro`, `finished`), match and innings flow, toss UI, user bowling panel, AI batter trigger, two-batter running, fielding AI, input, HUD, result card, debug hook `window.__cricket` |
| `src/match.js` | **v5, pure.** Toss (`resolveToss`, `aiTossDecision`), `Match` (innings order, target, `inningsOver`, `result`), `chaseStatus`/`chaseText`, `resultText`, difficulty table, AI batting (`aiIntent`, `aiShotPlan`, `aiRunRisk`), user bowling (`userDelivery`, line/length tables), `adaptField`, win/loss record (`applyResult`, `loadRecord`, `saveRecord`) |
| `src/rules.js` | `Innings` (balls, overs, wickets, extras, dismissal `how`) and `BattingOrder` (strike rotation, replacement batters). Pure. |
| `src/physics.js` | Ball flight with swing/turn, `makeDelivery`, `computeShot` (timing, aim, loft, defend, step-out, edges), `predictLanding`, `runsForFielding`. Pure. |
| `src/bowling.js` | Bowler style and arm (v7.7) from the name hash; `pickVariation` (the AI bowler's mix, tilted by his specialty); `userSpinVariation` (v7.7: your Stock / Arm ball / Wrong'un, spin amount and flight); **v8.1:** `userPaceVariation` (Stock / Away / In / Cutter / Slower and an amount), `paceRisk` (line error and length fit), `bowlerGifts` (one specialty and a steadiness per bowler); left-arm orthodox and chinaman; `displayKmh`. Pure. |
| `src/bowlfeedback.js` | **v8.1, pure.** `deliveryRating` (the verdict and reasons after each ball you bowl), `ratingOf`, `batterHint` (the weakness or strength shown under the meter). |
| `src/batting.js` | **v8.0, pure.** Length bands, `footOf`, `battingFit` (footwork against the ball's length), `strengthsFor` (front foot, back foot, pace, spin, power, defence, consistency), `timingEffect`, `mishitShape`, `explainShot`. |
| `src/ai.js` | **v7.9, pure.** Gap reading (`gapValues`, `chooseAim`), batter styles and `batterProfile` (v8.0.1 spreads them by difficulty), `matchIntentAdjust`, `runRisk`, `runChoice`, `AiCaptain`. |
| `src/conditions.js` | **v8.1.1, pure.** `conditionMuls` (venue `conditions` and weather `effects` as multipliers capped at 20%), `bounceFactors`, `applyConditions`, `conditionTags`, `conditionNote`, `conditionLine`. |
| `src/setup.js` | **v8.1.1, pure.** `SetupHistory` (the last six balls one batter faced), `setupScore` (length, line, pace and kind changes, probing a weakness, repetition), `setupFit`, `setupMeter`, `aiSetupPlan`. |
| `src/pressure.js` | **v7.8, pure.** `ballQuality`, `PressureTracker`, `winProbability`, `momentumText`. |
| `src/bowlstyle.js` | **v7.12, pure.** Bowling actions from the name (`actionFor`), `roundTheWicket`, `reactionFor`. |
| `src/reactions.js` | **v8.0.3, pure, visual only.** Who reacts how after a dismissal: `batterMood`, `walkStyle`, `fielderWicketMode`, `bowlerWicketStyle`, `groanCrew`. |
| `src/shots.js` | `classifyShot` (drive/cover/flick/cut/pull/sweep/lofted/slog/defence). Pure. |
| `src/umpire.js` | `hitsPad`, `lbwDecision`, `stumpingDecision`. Pure. |
| `src/fielding.js` | `catchChance`, `resolveRunning` (run times, run-out), `fieldSetting(kind, preset)` and `autoPreset` (v7.7 field presets Attack/Balanced/Defend/Death/Auto); v8.2: `throwAccuracy`, `overthrowChance` and the overthrow rule in `resolveRunning`; v8.3: `turnBackChance` and the `turnBack` option. Pure. |
| `src/replay.js` | **v7.7, pure.** Last-ball replay recorder: `FrameRing` (pooled ring buffer), `BallRecorder` (current and last ball), playback clock (`replayStart`, `rateAt`, `advance`), `bracket`/`blend` interpolation, `worthReplaying`. Visual only. `src/replayrig.js` captures and applies node transforms (three.js). |
| `src/teams.js` | 10 teams, SVG flags, seeded fictional rosters, `bowlerProfile`, `kitFor`. Pure. |
| `src/timing.js` | **v5.1, pure.** Batting assist per difficulty (`ASSIST`), `contactTiming`, `gradeTiming`, `missCall`, `heldRecently` (key buffering), `cueLayout` (timing bar) |
| `src/bowlmeter.js` | **v6, pure.** Pace table, release meter (`meterPos`, `releaseGrade`, `meterLayout`), `resolveRelease` (error multiplier, speed multiplier, no-ball roll), `aiNoBallChance` |
| `src/bowlers.js` | **v6, pure.** `bowlerOptions` (over limit ceil(overs/5), no consecutive overs, relaxes if stuck), `aiPickBowler` |
| `src/extras.js` | **v6, pure.** `settleDelivery` (no-ball and free-hit rules), `byeOutcome`, `legByeOutcome`, `isFreeHit`, `extraText` |
| `src/framing.js` | **v5.2, pure.** `fovForAspect` (fixed 72 degree horizontal FOV), `homePosition` (play camera home, also the intro end point), `projectedHeightPx`. **v6.1:** `AIM_LOOK` (camera look point while you aim, so the target ring clears the bowling panel), `screenY` (ground point to screen fraction) |
| `src/landing.js` | **v6.1, pure.** Aids: `predictBounce` (bounce point and time using the game's own stepper), `markerFade`, `timeToBounce`, `markerEnabled` (Auto = Easy only), `bowlSpread` (how far your delivery may stray), `aimPoint`, `pitchReport` (where it pitched against the aim) |
| `src/connect.js` | **v6.1, pure.** Effect strengths: `connectTier`/`connectProfile` (edge, good, great, perfect), `releaseProfile` (poor, ok, good, perfect), `bounceProfile`, `wicketProfile`, `scaleProfile` (reduce motion, slow frames), `FxClock` (hit-stop, slow-mo, shake, punch, flash decay). All tunable tables are here |
| `src/screens.js` | **v6.4, pure.** Menu screen flow (`nextScreen`, `menuKeyAction`), the splash timeline (`splashModel`), the pause rule (`canPause`, `togglePause`), home card data. `src/ui.js` renders the screens |
| `src/edges.js` | **v6.3, pure.** `edgeChance` (late timing, outside off, moving ball), `edgeVelocity` (late = off side toward the slips at catchable height, early = leg glance) |
| `src/practice.js` | **v6.2, pure.** The nets: `MACHINE_OPTIONS`, `normalizeMachine`, `resolveMachine(m, rnd)` (Random to a concrete ball), `machineSpeed`, `machineVariation`, `MACHINE_ERR`, `ballsLabel`. `rnd` is injectable so v7.0 seeded matches can repeat the sequence |
| `src/fxrender.js` | **v6.1.** Pooled rendering for those effects: sparks, dust and flash sprites, shockwave and bounce rings, ball trail ribbon and streak, `EllipseRing` (the spread ring). No game logic |
| `src/safe.js` | **v5.1, pure.** `finite`, `headLookAngles`, `stepHead`, `approach`: guards that keep NaN out of the rig |
| `src/skinned.js` | **v5.1.** Loads the glTF character and retargets it each frame from the IK rig's joints (bone directions); paints kit regions by bone; falls back silently to the low-poly rig |
| `src/audio.js` | `SoundFX`: synthesized SFX and crowd bed |
| `src/stadium.js` | Stadium, GPU-animated crowd, floodlights, big screen (score, ticker, chase line), effects, time presets |
| `src/humanoid.js` | Two-bone IK rig (`setKit`, gloves, umpire hat, smoothed head look) |
| `src/animation.js` | `createBatter` (a pose per shot; modes stance, run, rest, salute, milestone, out; front, back and out footwork; dismissal moods), `createBowler` (five actions, left-arm, reactions), `createFielder` (ready, run, pick, dive, throw, crouch, keeperTake, bails, appeal, cheer, pump, clap, groan, dejected, umpire signals) |
| `src/keeping.js` | **v8.2, pure.** `keeperStance` (up for spin and pace at or under 24 m/s, back for quicks and the death and defensive fields), `keeperZ`, `pullInSlip`, `stumpFactor`, `byeFactor`. |
| `src/gather.js` | **v8.2, pure.** Stop, collect or catch: dive, scoop or two hands set; stop reach and misfield odds from the fielding rating; small catch adjustment. |
| `src/mistime.js` | **v8.2, pure, visual only.** `flawFor`: early, late, leading edge, inside edge, top edge, toe end, outside edge or beaten, each with its own body language (`setFlaw` on the batter). |
| `src/pacing.js` | **v8.2, pure.** `ritualTime` (pre-ball ritual), `momentExtra` (longer holds after a wicket, milestone, four or six), `jitterOf`; Broadcast pace. Deterministic by ball number. |
| `src/menuinfo.js` | **v8.2, pure.** Ground report, squad report ("Who to watch"), option help text and tips for the three-tab match setup. |
| `src/fieldplan.js` | **v8.2, pure.** `tuneField`: the AI captain moves up to two fielders to a batter's weakness (leg slip, short cover, silly point) in the balanced and attacking presets. |
| `src/drs.js`, `src/drsview.js` | **v8.5, DRS.** `drs.js` (pure): `trackLbw`, `umpireLbw` (the fallible on-field call), `trackEdge`, `umpireEdge`, `reviewResult`, `offerReview`, `aiReviews`, `edgeTrace`. `drsview.js`: the canvas panel (call, prompt, tracking or edge trace, verdict). The review flow (`beginReview`, `stepReview`, the `review` state) is in `src/main.js`. |
| `src/worldmap.js`, `src/mapzoom.js` | **v8.5.** Map outlines and the zoom camera (pure), and the canvas overlay that flies from the country to the city when a ground is picked. |
| `src/powerplay.js` | **v8.3, pure.** `powerplayOvers` (30% of the overs, min 1, none for one over), `inPowerplay`, `powerplayLeft`, `enforceCircle` (at most two fielders outside the 27.4 m circle; the rest come in to 26 m). |
| `src/partnership.js` | **v8.3, pure.** `Partnership` (runs and legal balls between wickets, best stand, milestones at 50/100/150/200), `settleWindow` (0.96 to 1.04 on the hitting window), `partnershipLine`. |
| `src/stats.js` | `MatchStats` (per-batter/bowler figures), `dismissalText`. Pure. |
| `src/cutscene.js` | Intro flyover; `outroCamera(t, kind)` for the innings break, a win, a loss and a tie (v8.0.3); `introStage`. Pure. |
| `src/ui.js` | Team-select menu (teams, opponent, overs, difficulty, time, record panel), localStorage config |
| `test/*.test.js` | 499 tests at v8.11.0 (one `vNN.test.js` per release since v6, plus the older module files). Older breakdown: `teams`, `rules`, `physics`, `realism`, `match` (190 total at v6.6.2; `v662` 7 (Easy grading, catching, pacing, intent, radar); `v66` 7 (direction-key shots, interceptor fielding, nets picker); `v65` 4 (contact timing); `v64` 6 (screens, splash, pause); `v63` 15 (shot choice, edges, slips, hit camera); `v62` 9 (practice machine); `match` is 31; `v6` 26 (meter, bowlers, extras, super over); `v61` 26 (aids, effects, aim camera); `framing` 5; `timing`, `safe`, `cutscene_stats` also present) |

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

## Built so far
- **v1:** Playable batting prototype: bowled deliveries, timing-based swing, loft and aim, scoring, overs and wickets.
- **v2:** Better batter animation (IK rig, swing path from real contact point), bowler windmill action.
- **v3:** 10 international teams with fictional squads and flag logos, team select UI, rating-driven gameplay, synthesized sound, upgraded animated stadium (crowd, wave, floodlights, big screen, effects, day/dusk/night), fielder animations, version marking.
- **v4:** Realism and polish (intro/outro cutscenes, HUD, player graphics, transitions): swing/seam/spin deliveries, shot model with eight shot types and edges, stepping out, six dismissal types (bowled, caught, caught behind, LBW, stumped, run out), two batters with running between the wickets, keeper/slips/umpire, diving and dropped catches, new per-shot, bowling and fielding animation.
- **v5.1:** Playability and polish from the first human play: controls panel, batting timing assist (`src/timing.js`) with a timing bar and early/late feedback, smoother crowd audio plus a Crowd option, imported skinned character (`src/skinned.js`, `public/models/Xbot.glb`) retargeted from the IK rig, head-bug guards (`src/safe.js`).
- **v6.0:** Bowling control (pace + release meter), bowler choice with over limits, no-balls/free hits/byes/leg byes, super over. State `pick` (choose bowler) comes before `aim`. `Match` has `supers`, `inSuper`, `isChase`, `breakKind`, `maxOvers/maxWickets` that switch to 1 over / 2 wickets in a super over; `innings.freeHit` drives the free hit.
- **v5.2:** Camera framing only (`src/framing.js`): fixed horizontal FOV, camera 7 m behind the stumps, so fielders are about 1.25x taller on screen and the batter about 1.2x. No gameplay change.
- **v5:** A real match. Toss (you call, winner chooses), two innings with target and chase display, win/lose/tie result card with margin, AI batting so you can bowl (line and length control), Easy/Medium/Hard difficulty, win/loss record on the menu, pure `match.js` with 31 tests.

## Verified
- 183 unit tests pass at v6.6 (historical verification notes follow; they describe the release named in each entry, not the current state); v6.6 and v6.5 (headless): 3 autoplay matches of ~50 hits each with 0 stall timeouts, nets shot picker forces each shot, no page errors; v6.4 (headless): screenshots of the splash, home, setup, settings, controls and pause screens; click and key continue the splash, Esc goes back, P pauses and resumes in the nets, Space starts a match, no page errors; v6.3 (headless, software GL): 10-over autoplay (3 matches per difficulty, old v6.2 build against new) gave similar runs and wickets, with pulls, hooks, cuts, upper cuts, sweeps and reverse sweeps now in the shot mix; a forced late edge in the batting nets showed the camera pulling back to the keeper, two slips and the gully with no page errors. Counts are small samples; v6.2 (headless): batting nets ran 60 balls and bowling nets 30 with no end, machine changes took effect, wickets neutralized, Leave nets and menu buttons work, screenshots of nets panel, bowling aim and menu checked, no console errors; `vite build` succeeds. v6.1 (headless, software GL): contact sheet of the four batting tiers (effects escalate edge to perfect); screenshots of the landing marker during run-up and flight, the spread ring and pitch map while bowling, and the aim view for yorker and good length (rings clear the panel at 1280x720); autoplay with no rendering on all three difficulties finishes with effects never active; rendered autoplay with effects forced on, batting and bowling, ran several balls with no page errors. v6.0 (headless): autoplay of 2, 5 and 10 over matches on all three difficulties ran with no console errors, no bowler over-limit violations, and no-balls, byes and leg byes occurring; a forced tie plus a forced tied super over played through both break cards to the result card; screenshots of the bowler picker, meter, no-ball banner and free-hit chip checked. v5.2: headless screenshots before and after the framing change show fielders larger, no console errors.
- Headless Chrome (software GL): menu, toss (won and lost paths), user bowling panel and marker, AI batting, innings break card, chase HUD, result card, record persisted and shown on the menu, Esc mid-match returns cleanly; screenshots reviewed; no console errors.
- v5 headless autoplay: 66 full 5-over matches over all difficulties and both toss decisions finished with no errors; wins, losses and a tie all occurred; the record updated each time.
- Bot-only balance sample (48 matches, random-aim bowling bot): AI first-innings score per 5 overs averaged about 56 (Easy), 74 (Medium), 89 (Hard); the AI lost roughly 1 to 2 wickets per innings; 1 tie in 48. This shows the difficulty ordering works, not that it feels right (see gaps).
- v4: headless autoplay matches (bowled, LBW, stumped, caught behind, run out all occurred, no errors); contact sheets of all batting shots and fielder/keeper/umpire poses; live running screenshots.

## Known gaps and nits
- **Current (2026-12-10):** the chasing AI still does not slog at the end (`chaseNeed` in `src/match.js` helps in the stats but Sego did not see it); Hard AI boundary share about 27 to 28% against the 15 to 20% target (Medium 23%); weather is drawn since v8.1.2 (light, sky, fog, cloud, rain streaks; no wet pitch, no rain sound, no rain delay); partnership length is not modelled; v8.0.3 and v8.1.0 are not hand-played; the cutscene cameras and several new poses were never looked at by eye. The older items below are kept for history: where one says "AI never...", "v5" or "v7.7.5" it has since been addressed (see `CHANGELOG.md`).
- **Sego's hand-play report (2026-12-08):** cannot win bowling second; AI batter feels no pressure; too many boundaries for both sides; fielder, batter and bowler animations are not convincing. These drive v7.8 to v7.12.
- **v7.7.5 fix needs his confirmation:** bowl-first froze because `endIntro` forced the run-up (fixed with `introResume`). Headless tests that skip the intro never saw it; always test the intro path.
- **v6.1 feel is untuned by hand** (the pitch-report thresholds are now used by the v8.1 rating line too). Effect strengths, tier thresholds, slow-mo and hit-stop lengths, trail length and the 1.5 s marker lead are first guesses, checked only on software GL screenshots. Effects were never run on a real GPU: check frame rate with ~3.5k spectators plus effects on the M2. Effects halve automatically when smoothed frame time exceeds 22 ms. The pitch-report thresholds (great under 0.5 m, good under 1.0 m) are guesses. Hit-stop/slow-mo are in real time and the key buffer is real time, so a swing pressed during slow-mo still counts as before.
- **v5.1 character model.** Stock mannequin (Mixamo X Bot via three.js examples): smoother than the old figures but faceless (faces, helmets and hair are the old procedural head), no cricket-specific motion capture, thick thighs, and the licence terms were not verified. v5.2 enlarged fielders about 1.25x via camera framing, but they are still small at deep positions. Model search (v5.2): the only CC0 pack reachable from the build environment, KayKit Adventurers, is dungeon characters with armour baked into one atlas, so it does not fit; a swap would also need a bone-name map in `src/skinned.js` (it assumes `mixamorig` names) and a way to keep team-kit colouring. Quaternius and OpenGameArt were not reachable from here, so a human should check them (CC0 Universal Base Characters is a candidate).
- **v5.1 batting feel is tuned with bots, not by hand.** A bot with 40 to 90 ms of timing jitter hits about 90% of balls on every level; Easy is very generous (over 10 an over). Whether it now feels fun still needs your play. Constants: `ASSIST` in `src/timing.js`.
- **Missing-head bug not reproduced.** Fixed defensively (see CHANGELOG); the original trigger is unknown.
- **Audio static was fixed by measurement, not by ear.** Tell me if any hiss remains; the crowd bed is `_startCrowd` in `src/audio.js`.
- **Never played by a human in v5.** Difficulty values, AI aggression and the user's bowling error are tuned only with bots. The AI scores about 15 an over and is rarely out against random bowling; a thoughtful human bowler may find it too easy or too hard.
- v6.0 bowling is hand-tuned only by bot: the meter zones/period (`METER`, `SWEET` in `src/bowlmeter.js`), pace table (`PACE`) and no-ball/bye chances still need your play. Fielding and running stay AI-controlled by design (player control was dropped from the roadmap). Byes and leg byes are scored instantly with no ball or running animation. Super-over batters are the same openers as the match (batting order restarts).
- Ties are decided by a super over (v6.0). No rain or DLS rules.
- ~~AI batters never choose a particular gap or react to the field~~ (fixed in v7.9: gap reading, styles and match awareness).
- Audio checked only for no errors, not listened to; mix levels untuned. No appeal/umpire-specific sounds yet.
- Software-GL testing is slow (~17 fps); real-GPU performance with ~3.5k spectators not measured.
- Running is automatic (batters decide); there is no call/turn-back control. Fielder AI is simple (the fielder who can reach the ball's path first chases since v6.6; one dive).
- Dismissed batters react and walk off (v7.11, varied in v8.0.3); new batters still pop in (no walk-on).
- Stumped needs Shift (step out); spinners' keeper stands up behind the camera so he is off screen on the delivery.
- **Keyboard only.** There is no touch or gamepad input, and layouts were checked only at desktop sizes and one 844x390 landscape size (the bowling panel covers much of the pitch there). The game is not usable on phones yet; see the iOS phases.
- Delivery speed display is scaled (m/s x 3.6 x 1.35) to read like real bowling speeds.
- Build warns about chunk size; harmless for local play.
- Cricsheet data licence was not verified. Do not ship real-player data without checking.

## Phased roadmap

How to read this: each phase has a **goal**, a checklist, and a **done when** line that says how to tell it is finished. Check items off as they ship, then add a CHANGELOG entry and a version bump (see Conventions). Phases are meant to be done in order; the notes say where one depends on another.

| Phase | Theme | Status | After this phase you can... |
| --- | --- | --- | --- |
| v1 to v3 | Prototype, animation, teams and stadium | Shipped | Bat against the AI in a good-looking stadium with 10 sides |
| v4 | Realism | Shipped | See swing, spin, six dismissals, running and fielding |
| v5 / v5.1 | A real match, then playability polish | Shipped (balance tuning by hand still open) | Play a full match: toss, bat and bowl, chase a target, win or lose |
| v6 | Bowling control | Shipped (v6.0: bowling meter, bowler choice, extras, super over) | Bowl a full over yourself with pace, line, length and a timed release |
| v6.1 | Batting and bowling feel | Shipped (strengths and thresholds still to tune by hand) | See where the ball will land on Easy, see how far your delivery may stray, and feel every connection, release, bounce and wicket |
| v6.2 | Practice mode (nets) | Shipped | Practise batting against a ball machine you set up, or bowl with the aids always on, with no score or wickets |
| v6.3 | Lateral shots and slip edges | Shipped (angles and odds to tune by hand) | Play square and late cuts, pulls, hooks and reverse sweeps, and see edges fly to the slips |
| v6.4 | Splash, home screen, pause | Shipped | Start from a splash and a home screen of mode cards, pause with P, read the updated controls |
| v7.0 to v7.7 | Graphics, then player-facing fixes | **Shipped** (v7.0 foundations, v7.1 players, v7.2 stadiums, v7.3 personality, v7.4 Broadcast, v7.5 crowd, v7.6 skylines, v7.7 eight more grounds plus last-ball replay, field presets, spin options) | Play in 24 fictional stadiums, replay the last ball, set your field and bowl real spin variations |
| v7.8 | **Balance and momentum** | **Built (v7.8.0)** | Face a batter who feels pressure from good bowling, see boundaries at a T20-like rate (about 15 to 20% of balls), and feel you can swing a chase |
| v7.9 | **AI intelligence** | **Built (v7.9.0)** | Face batters who aim at gaps, react to your field, play to their own style and read the match |
| v7.10 | Fielder movement | **Built (v7.10.0; v7.10.1 get-ready card, catch spill, AI last over)** | Watch fielders run, gather, throw and dive like people, not 90s sprites |
| v7.11 | Batter animation | **Built (v7.11.0)**: own pose per shot, stance openness, dismissal reaction and walk off, milestone salute; hand-play owed | See stance, footwork and follow-through that match the shot, direction and timing |
| v7.12 | Bowler animation | **Built (v7.12.0)**: five actions, left-arm, round the wicket, quirks, reactions, release shift of at most 0.05 s; hand-play owed | See run-ups and actions closer to real bowling, distinct for pace and spin |
| v8.0 | Batting depth | **Built (v8.0.0 to v8.0.3)**: timing, footwork, strengths and feedback; v8.0.2 contact hitch and chase aggression; v8.0.3 reactions, cutscenes, fluid footwork. Sego: "looks quite improved"; the chasing AI still does not slog | Choose shots by judgement: footwork, front or back foot, pace or spin ability, readable consequences |
| v8.1 | Bowling depth and conditions | **v8.1.0 and v8.1.1 built** (pace choices, risk and reward, specialties, feedback; venue and weather conditions, setting a batter up) | Set a batter up, use bowler strengths and a ground's pitch and weather |
| v8.2 | Fielding depth, pacing, menu | **Built (v8.2.0)**: dive catch, throws and run-outs, keeper, stop/collect/catch, varied reactions, pacing, mistimed shots, three-tab menu, bowler release, AI field tweaks; hand-play of most of it owed | Fielders that dive, misfield and throw badly, a keeper who stands up to spin, a captain who sets a field for the batter |
| v8.3 | Match depth | **Built (v8.3.0)**: powerplay and its circle rule, partnership under the score with a small effect, turn-back running (built but rarely fires); hand-play owed | A powerplay that scales with the match, a stand you can watch grow, batters who turn back |
| v8.5 | Venues, DRS and match graphics | **Built (v8.5.0, 2026-12-10; hand-play owed for DRS, charts and cards)**: 40 grounds, continent menu, map fly-down, chase slog, DRS, wagon wheel and pitch map, broadcast cards; **next: v8.6** | A bigger world, reviews that matter, and charts that show where the game was won |
| v8.6 | Players and pitch | **Built (v8.6.0, 2026-12-10; hand-play owed except the body and the tutorial)**: code-made players, Xbot removed, pitch wear, IPL, 55 grounds, tutorial, weather report, opening cards, nets hints; fatigue dropped; GitHub Pages sharing still to do | More player models and better looking players, pitch wear, fatigue and workload |
| v8.7 | **Show-ready look (cheap, first)** | **Built (v8.7.0, 2026-12-11; hand-play owed for the ticker, crowd audio and polish)**: lighting pass, GitHub Pages, commentary ticker, crowd audio, cheap look polish (reordered 2026-12-10: Sego wants it to look good at first glance, cheap stages first, heavy work later) | Share a build (GitHub Pages), commentary ticker, reactive crowd audio, a lighting / colour / shadow pass at Standard, cheap stadium, crowd and kit polish |
| v8.10 | **Look pass and venue pilot** | **Built (v8.10.0, 2026-12-11; merged; hand-play owed)**: bloom and grade post chain at 1.0 px ratio, camera-following shadows, sky reflections, grass and pitch textures, per-ground mowing stripes, 20 overs and a changing light, London and Kolkata stadium pilots. M2 Standard: 60 fps at Kolkata | A far better first glance; the pilot grounds have tiers, stands, roofs and layered skylines |
| v8.11 | **Kolkata skyline pilot (baseline)** | **Built (v8.11.0, 2026-12-11)**: cantilever bridge, marble memorial, `PAIRED` placement, bright night lamps; **London and Kolkata are the pilots; rollout to the other 53 grounds is planned in a later release** | A Kolkata that reads as Kolkata; a pattern to copy to the other grounds |
| v9 | Presentation, medium | Planned | Highlights and replay extensions (last wicket or boundary, DRS replay, end-of-match reel), the venue graphics upgrade |
| v9.5 | **Gameplay feel** | Planned (Sego: looks first, feel next) | Driven by his hand-play notes on v8.5 / v8.6: controls, timing feel, pacing, animation poses not yet checked, balance leftovers |
| v9.9 | High quality tier (heavy) | Planned last of the presentation work; needs an M2 frame-rate reading per change | Post-processing, ambient occlusion, bloom, image-based lighting, higher-resolution textures and models, an automatic pick |
| v10 | Modes and input | Planned (deferred) | Play tournaments and a career, with a gamepad or a friend |
| v11 | Touch and mobile foundations | Deferred until desktop play is mature | Play on a phone or tablet browser with touch controls |
| v12 | iOS web app | Deferred (needs v11) | Run it on iPhone and iPad from Safari or the Home Screen, offline |
| v13 | Native iOS app | Deferred | Install it from Xcode or TestFlight as a real app |

### Gameplay-first roadmap (rewritten 2026-12-08)
**Why:** Sego's hand-play report on v7.7.x: (1) he cannot win when bowling second and has no way to pressure the AI batter; (2) fielders look like a 90s arcade game; (3) batter animations do not match the shots; (4) bowler animations are not close enough to real bowling; (5) too many boundaries by both sides. A second outside review (2026-12-08) pointed the same way: make the game a better cricket-playing experience before a bigger feature list. This roadmap replaces the 2026-12-07 reorder. The shipped graphics tracks stay shipped; no new grounds or scenery until v8.5.

**Targets Sego approved:** boundary share (fours plus sixes) near a T20 level, about 15 to 20% of legal balls, for both sides. Bowling second should not be a guaranteed win, but good bowling must visibly change momentum.

**Root cause behind items 1 and 5 (read from `src/match.js`):** `aiShotPlan` picks the shot from where the ball arrives and from `aiIntent`, which depends on difficulty, innings progress, required rate and only about 2.5% per wicket. Dot balls, tight lines, a good length, consecutive pressure, a well-set field and quick wickets do nothing. The only AI error is timing (sigma), and it swings at about half of everything within reach. `adaptField` shifts outfielders but the AI never reads the field. So pressure cannot build, and boundaries are never discouraged.

**Order (decided by Claude, approved by Sego "you decide"):** fix scoring and pressure first, because it is pure logic, quick to test and changes how every match feels; then AI intelligence; then movement (fielders worst, then batter, then bowler); then batting, bowling and fielding depth; then presentation. One theme per release, hand-play between releases.

#### v7.8 Balance and momentum (built v7.8.0, awaiting hand-play)
**Baseline (bot batter, 5 overs, medium, 10 matches):** AI batting boundary 41% (sixes 25%), 23 balls/wicket; tight bowling 41%. After: see CHANGELOG v7.8.0.
Pure logic with tests; hand-play decides final numbers.
- [x] **Measure first:** `tools/balance.cjs` (headless `noRender`, seeded) reports per difficulty and per side, bowling first and second: boundary share, run rate, wickets per over, dot-ball share, balls per wicket. Write the baseline into this file before changing anything.
- [x] **Find why boundaries are too frequent:** check the likely sources one at a time (hit window and assist, shot power, boundary rope distance, fielder stop and catch rates, AI aggression, loft chance). Fix causes, not a blanket scoring multiplier. Target about 15 to 20% on Medium for both sides.
- [x] **Pressure model (new pure module, e.g. `src/pressure.js`):** a per-batter pressure value from dot balls in a row, balls since a boundary, wickets in the last few overs, required rate, set or new batter. Plus a **ball quality** score for each delivery (line and length against the batter, variation, variety across the over, release grade) so good bowling counts.
- [x] **Use it in `aiShotPlan`:** higher pressure raises risk (more swings at poor balls, more mistimed and edged shots, more false shots, bigger timing error) and good-ball quality raises mistake odds through the physics and the existing edge model, not a flat penalty. Easy, Medium and Hard differ in how well the AI handles pressure.
- [x] **Make momentum visible:** a small pressure or momentum indicator for the user (rises with dots and tight bowling, drops after a boundary), plus a short banner when momentum shifts ("Building pressure", "Batters on top"). Cheap, skippable, no sim effect beyond the pressure value.
- [x] **Chasing works:** the AI reacts to a rising required rate by taking more risk, so a tight spell produces wickets and a swing in the chase.
- [ ] Tests (pressure monotonic, bot with tight bowling beats bot with loose bowling by a measurable margin, determinism unchanged, event-log replay unchanged); run `tools/determinism.cjs` in Classic and Broadcast.
- **Done when:** the balance tool shows boundaries in the target band; a tight-bowling bot concedes clearly fewer runs and takes more wickets than a loose one; and Sego, bowling second on Medium, can name a spell where he turned the match.
- Also in this release if cheap: ask Sego to confirm the v7.7.5 bowl-first fix and the replay on his M2.

#### v7.9 AI intelligence (built v7.9.0, awaiting hand-play)
- [x] **Gap awareness:** AI reads the field (positions are public information to a human too) and aims attacking shots at gaps; avoids hitting straight at fielders; understands boundary and single opportunities. Uses `src/fieldmap.js`.
- [x] **Batter personalities from existing traits and ratings:** aggressive stroke player, defensive accumulator, technically sound, spin specialist, pace specialist, finisher. Visible in intent, shot choice and running, not new rating systems.
- [x] **Match awareness:** current and required rate, wickets and overs left, first innings versus chase, partnership, individual strengths. (Partnership length is not modelled; the batter's balls faced stands in for it.) Easy, Medium and Hard differ in decision quality as well as execution.
- [x] **Strike rotation and running choice:** worthwhile singles and twos, not predictable patterns. `aiRunRisk` becomes situation-aware.
- [x] **Field adaptation that is strategic:** more than shifting outfielders toward the last productive area; ties into field presets (Attack, Balanced, Defend, Death, Auto).
- [x] Fairness rule: the AI never uses the future ball trajectory or hidden information. (The AI still reads the delivery's arrival point at the bat to time its swing, as it has since v5; that is the line a human sees, widened by timing error.) Tests across situations and difficulties; hand-play still decides balance.
- Built in `src/ai.js` (pure), wired through `aiShotPlan`/`aiIntent`/`aiRunRisk` in `src/match.js`, `resolveRunning(decide)` in `src/fielding.js`, `AiCaptain` in `presetNow` (`main.js`). 24 new tests in `test/v79.test.js`; results in CHANGELOG v7.9.0.
- Hand-play to confirm: does the AI visibly pick gaps and change with your field; do styles show (card label on the AI's batters); do strike-rotation declines look natural; does the captain's field change read as sensible (`__cricket.aiFieldReason`).

#### v7.10 Fielder movement
Start with a short audit of `createFielder` in `src/animation.js` and the fielding states in `main.js`; keep the Xbot rig and IK, do not redesign them.
- [x] Run cycle with acceleration, deceleration and direction changes; ready stance and small idle variation
- [x] Gather, ground pick-up, one-handed and two-handed take; throw wind-up and follow-through; keeper takes, stumpings and bails
- [x] Dive and catch poses chosen from the ball height and side; no snapping between preset poses (blend every transition)
- [x] Review contact sheets made with the replay (`stepTicks` and screenshots) from both Classic and Broadcast; no sliding, floating or snapping
- [x] Animation never changes ball physics or outcomes; no per-frame allocations; hold 60 fps on the M2

#### v7.11 Batter animation (built v7.11.0, refined in v8.0.3; hand-play owed)
- [x] Stance and weight, backlift timed to the bowler's approach, front-foot stride and back-foot movement, head over the ball
- [x] Poses chosen from shot type, direction, timing and contact quality (drive, cut, pull, hook, sweep, lofted, defence); early, perfect and late contact look different
- [x] Follow-through and recovery; step-out footwork; edge and miss reactions
- [x] Verified from Classic and Broadcast with contact sheets

#### v7.12 Bowler animation (built v7.12.0; hand-play owed)
- [x] Approach and run-up, gather and loading, arm rotation, front-foot landing, release, follow-through and recovery
- [x] Pace and spin actions clearly different; left-arm and right-arm correct; the existing per-bowler traits show in the action
- [ ] Verified from the Broadcast bowling camera (the old complaint) and from Classic (contact sheets only so far; needs hand-play)

#### v8.0 Batting depth (built v8.0.0 to v8.0.3; hand-play owed)
- [x] Timing consequences: early, perfect and late change direction, elevation, power and edge odds, with believable mishits (builds on `edges.js`, `connect.js`)
- [x] Footwork: stepping out helps against the right length and punishes the wrong one; front-foot and back-foot play look and behave differently
- [x] Batting strengths from ratings and traits: front foot, back foot, pace, spin, power, consistency, defence (extend what exists)
- [x] Clear feedback on why a shot worked or failed. Keep the existing keys.

#### v8.1 Bowling depth and conditions (v8.1.0 and v8.1.1 built; hand-play owed)
- [x] Variations with a real risk and reward profile (outswing, inswing, seam, off and leg spin, yorker, bouncer, slower ball, length): pace bowlers choose their ball (Z) and amount (X); more movement strays more and only works at the right length (v8.1.0)
- [x] Bowler identity from ratings, style and traits (fast, swing, spin); accuracy affects consistency; good bowling is not only meter timing: one specialty and a steadiness per bowler (v8.1.0)
- [x] Setting a batter up: a change of length, line, pace or kind after a run of the same, probing a weakness, and the penalty for repeating the same ball (`src/setup.js`); costs the batter footwork fit, shown as a Set-up indicator, used by the AI bowler (v8.1.1). Defending boundaries is not part of it
- [x] Venue `conditions` and weather change swing, seam, spin, bounce and pace off the pitch, capped at 20% (`src/conditions.js`, v8.1.1); the weather is also drawn (v8.1.2)
- [x] Clear delivery-quality and landing feedback: a verdict and reasons after each ball, the landing map unless the aids are Off, a hint about the batter (v8.1.0)

#### v8.2 Fielding depth (built in v8.2.0; hand-play owed for most of it)
- [x] Dive catch with a lunge for a near ball and a full dive for a long reach; stop, collect or catch distinguished; fielding and catching ratings matter (misfields); throw accuracy and overthrows; run-out verdicts; wicketkeeper stance and slips that follow it
- [x] Varied reactions, pacing (Broadcast pace, ritual, longer holds), mistimed-shot poses, a three-tab match setup, the ball in the bowler's hand, AI field tweaks per batter
- [ ] Open: the AI field tweaks made the batter slightly better off (boundary +2 points, wickets down, on two seeds; not retuned). The chasing AI still does not slog; Hard AI boundary share about 27 to 28%

#### v8.3 Match depth (built in v8.3.0; hand-play owed)
- [x] Powerplay scaled to match length with a fielding restriction; the stand shown under the score with milestone strips; a small settled-pair effect on the hitting window; turn-back running (built, but it almost never fires: see CHANGELOG)
- [ ] Open: let batters misjudge the set-off so turn-back and call-offs actually appear (adds run-outs, needs re-measuring); put the best stand on the result card; Hard not measured. No player-controlled fielding or running (removed from scope on purpose)

#### v8.5 Venues, DRS and match graphics (built, v8.5.0)
- [x] Chase slog (`aiShotPlan`, `tune.slog`), measured with `tools/chase.cjs`
- [x] 40 grounds, the picker sorted by continent and country, the map fly-down
- [x] DRS (`src/drs.js`, `src/drsview.js`; lbw ball tracking and caught-behind edge trace; both sides; one review per innings; R in a short window; Rules option On/Off)
- [x] Wagon wheel and pitch map (`src/charts.js`, `src/chartpanel.js`): result card, innings-break card, pause panel and a live card (G toggles); both innings, batter and bowler filters, summary lines; hand-play owed
- [x] Broadcast graphics (`src/gfx.js`): new batter / bowler cards, wicket and milestone cards, hat-trick, projected total; Rules On/Off; hand-play owed

#### v8.6 Players and pitch (built, v8.6.0; the checklist below is the original plan: step 0 was decided as generated players, Xbot was removed, fatigue was dropped)
**Order (agreed with Sego 2026-12-10): player models first, then pitch wear and fatigue.** Players are what friends and family will see at once; pitch wear and fatigue are invisible to a first-time viewer, change the balance and need re-measuring.
- [ ] **Step 0, decide the asset route before any model work.** `public/models/Xbot.glb` has an unconfirmed licence (personal local play only, do not share builds: see `ASSET_MANIFEST.md`), so friends and family cannot be given a build that contains it. Options: the Quaternius CC0 characters (a candidate that was never added), or generated players in code like everything else. Ask Sego.
- [ ] More player models and better looking players (they "do not look like players yet"): proportions, kit, faces or helmets, hair, variety between players
- [ ] Pitch wear (a pitch that breaks up and turns more late in a match), then fatigue and workload (bowlers tire over spells; fielders and batters slowly). Sim-affecting: sim time, replays, determinism and `tools/balance.cjs`, with a `V8OFF=` switch
- **Goal: something Sego can show friends and family for feedback.** Before sharing, also check: a hosted build or a way to run it for them, a short first-run tutorial, and the input (keyboard only until v11: family on a phone or tablet cannot play yet, so say so when asking for feedback)

#### Next items by cost and priority (reordered 2026-12-11, after the v8.11.0 baseline merged to `main`)
Sego's priority now is better-looking graphics; performance is fine at Standard on the M2 for the moment (60 fps, short sample). Cost is in working sessions; ask scope questions before each item. Order: cheap and visible first, gates before spend, heavy last.
| # | Item | Cost | Why here |
| --- | --- | --- | --- |
| 1 | **Hand-play the London and Kolkata pilots**; read `L` at Standard on a six, a replay, a night match and the 20-over light change; decide whether Auto picks Standard on an M2 | about 0 (Sego) plus 0.25 | The gate for everything below; a frame-time number before more meshes are added |
| 2 | **Finish the Kolkata pilot**: minar, cable-stayed bridge, one tall tower (register ids in `LANDMARK_IDS`), clustered city blocks, river strip and instanced Maidan trees (Low tier drops them), white canopy over the club house, back-lit facade lattice | about 1 to 1.5 | Visible at once; settles the recipe before it is copied |
| 3 | **Small look fixes**: white streaks on tower tops (day), dark roof underside from the home camera, ACES vs Neutral, the Classic six camera | about 0.5 | Cheap; first-glance polish |
| 4 | **Venue rollout**: turn the London / Kolkata profile into settings (`PROFILES`, `groundprofile.js`) for the other 53 grounds in batches of 6 to 10 (one signature structure and one landmark set each; one screenshot sheet per batch) | about 3 to 4 in all (about 0.5 per batch) | The biggest look gain; data-driven once item 2 fixes the recipe; each batch re-reads `L` |
| 5 | **v9 highlights and replay extensions** (last wicket or boundary, DRS replay, end-of-match reel) | about 2 | Show-off value; independent of venues |
| 6 | **v9.5 gameplay feel** from his hand-play notes; open small reports: ground flicker (ask where), marker time after a no-ball, whether the second-innings Get ready card should dismiss itself | about 1 to 3, scope from his notes | Needs hand-play first |
| 7 | **v9.9 High tier**: VSM shadows, 4x MSAA or SMAA, ambient occlusion, depth of field, kit reflections, higher-resolution textures; also the home of the performance fallbacks (FXAA in place of MSAA, PCF on Standard, more mesh merging in `grounddress.js`, `autoPick` thresholds) if Standard ever hitches | about 2 to 4, paced by `L` readings | Heavy; last of the presentation work |
| 8 | **Remaining Outside review leftovers**: favourites, map pins, ground profile with live conditions, pitch map length bands, scoring realism, heavy look items | about 1 each | Lower value than the look; pick after hand-play |
| 9 | **v10 modes and input**, then **v11 to v13** touch and iOS | large | Deferred until desktop play is mature |

#### v8.7 Show-ready look (planned; cheap stages first)
**Order (Sego, 2026-12-10): it has to look good at first glance; gameplay feel comes next; cheap stages before heavy ones.** Estimates are working sessions.
- [x] **GitHub Pages build** (done, live) (about 0.5): Sego creates the repo; Vite `base` path, deploy workflow and commands; I push nothing; say that input is keyboard only until v11.
- [x] **Lighting (done), tone mapping, colour and shadow pass at Standard** (about 1 to 2): the biggest first-glance gain for the least code; each change checked against the `L` overlay on the M2.
- [x] **Commentary ticker** (built 2026-12-11, `src/commentary.js`; strip under the scorebug, key moments only, Rules On / Off; hand-play owed). No synthesised voice.
- [x] **Reactive crowd audio** (built 2026-12-11, `src/crowdaudio.js`; user-side bias, wicket gasp and roar, near-miss ooh, milestone applause, tense-ball suspense; no new option, follows Crowd; not heard by ear).
- [x] **Cheap polish** (built 2026-12-11): crowd widths and hats, thicker ad boards, sightscreens, shirt patterns; hand-play owed.

#### v9 Presentation, medium (planned)
- [ ] Highlights and replay extensions (about 2): last wicket or boundary, DRS on the replay, an end-of-match reel.
- [ ] The venue graphics upgrade: London and Kolkata are the pilots (v8.10.0 and v8.11.0); the other 53 grounds follow in batches (see "Next items by cost and priority", item 4).

#### v9.5 Gameplay feel (planned; after the look work)
- [ ] Scope comes from Sego's hand-play of v8.5 and v8.6 (DRS, charts, cards, players, nets hints, intro cards, IPL, grounds); decide the pitch-wear default; leftovers: turn-back that shows, best stand on the result card, Hard balance.

#### v9.9 High quality tier (planned; the heavy item, last)
- [ ] `src/quality.js` still has High identical to Standard. Planned: post-processing (ambient occlusion, bloom), image-based lighting, higher-resolution textures and models, an automatic pick between Standard and High. About 2 to 4 sessions, paced by M2 frame-rate readings. The players are stylised code-made figures: no code-only work makes them look like a licensed TV game.

#### Outside review, 2026-12-11 (future phase: Sego said do the planned v8.x items first)
Three reviews pasted by Sego. None of it is scheduled; he picks after v8.7 is done. Unchecked claims are marked.
- **Quick fixes: done in v8.7.1** (real length label, back-foot defence label, aim panel and verdict text moved; swing meter on the stumps left as is). Original claims: a stock delivery labelled "Good length" when it is short; "Forward defence" shown with back-foot advice; cards or controls covering the radar and stumps.
- **Sixes camera:** keep the rope and crowd in frame (follow the ball, or follow then a wide replay). Today the ball can be a dot against sky.
- **Scoring realism:** boundaries toward 15 to 20% (the test bot hits about a third; Hard AI is parked at 27 to 28%), fewer wickets, more ones and twos. Already parked in HANDOFF.
- **Left-handed batters:** done in v8.9.0 (see CHANGELOG).
- **Look, cheap:** subtler mowing stripes and wear on the outfield, a sightscreen, thicker advertising boards, floodlight glare, soft foot shadows, hazier distant skyline.
- **Look, heavy:** one continuous bending body with smaller heads and helmets that read as helmets; crowd with heads and shoulders and empty seats. High-tier candidates.
- **Stadiums and backdrops (v9 venue graphics):** two or three tiers with a shadowed gap, stairways, columns, roof trusses, a signature landmark per ground, layered backdrops, haze, lit windows at night. Perfect one ground first (London and Kolkata were built as the pilots in v8.10.0 and v8.11.0: layered stands, roof, signature building, cantilever bridge, marble memorial), then turn it into settings for the rest.
- **Menu and venue picker (filters, banner, recent matches, slower orbit done in v8.8.0; favourites, map pins, ground profile with live conditions not built):** venue cards drawn by the stadium code, search and filters (country, pitch type, favourites, recent), map pins, a ground profile with live conditions, a lighter menu with a slow camera orbit, a match-day banner, record and recent results.
- **Modes:** tournament mode (v10).

#### Deferred on purpose
More grounds and scenery (a venue graphics upgrade is wanted later), multiplayer, career and tournaments (v10), mobile and iOS (v11 to v13), large animation asset replacement. Pitch wear, fatigue, workload and more player models are now v8.6.

#### Rules for every release (adapted from the outside review)
1. Read `HANDOFF.md`, this file, the CHANGELOG and the module you will change first. Do not assume a feature is missing; improve what exists. No rewrites of working systems.
2. Before building: present scope, affected files, expected gameplay impact and regression risk, and ask Sego scope questions (his saved habit).
3. Preserve determinism, seeded randomness, event-log compatibility and the split between pure logic and rendering. Animation never changes the sim.
4. Prefer outcomes that come from physics, ratings and pressure over flat probability tweaks. Tuning numbers are allowed in an arcade game where nothing else will do; say so when used.
5. Bots can measure and compare but cannot approve balance: hand-play by Sego is the gate. Do not mark a feature done because tests pass.
6. After each release: `npm test`, `npm run build`, determinism in Classic and Broadcast, headless screenshots or contact sheets, a real-render run that goes through the intro (headless runs that skip it hid the v7.7.4 freeze), update PROJECT_STATE, CHANGELOG, README, QUICKSTART and the handoff, and package a zip only if Sego asks (he works directly in this folder; there is a git repo, one feature branch per release).
7. Keep 60 fps on the M2 at Standard; check the `L` overlay by hand.
8. Do not combine unrelated gameplay and animation changes in one release.

### v1 to v3: Foundations (shipped)
- [x] Batting prototype, scoring, overs and wickets (v1)
- [x] IK batter rig and bowler action (v2)
- [x] 10 teams with fictional squads, team select, ratings, synthesized sound, animated stadium (v3)

### v4: Realism (shipped)
- [x] Swing, seam and spin; delivery variations and speed readout
- [x] Shot types chosen from the ball, edges, defence, stepping out
- [x] Bowled, caught, caught behind, LBW, stumped, run out
- [x] Two batters, running between the wickets, throws
- [x] Keeper, slips, umpire; diving fielders and dropped catches
- [x] Per-shot batting animation, pace/spin bowling actions, fielder/keeper animation, smoother blending

### v5: Make it a real match (shipped)
**Goal:** a complete, replayable match against the AI. **Done when:** you can start a match, win or lose the toss, play both innings, see a result, and the record updates. (Met.)
- [x] Two-innings match with toss, target display, chase result (win/lose/tie) and result card
- [x] AI batting in the other innings (ratings-driven) so you can bowl
- [x] Difficulty levels (bowler accuracy, field settings, AI batting aggression)
- [x] Win/loss record and best scores in localStorage
- [x] Tests for match flow and result logic (pure module `src/match.js`)
- [x] Project roadmap restructured, iOS phases added
- [x] v5.1: wider timing window, timing bar and early/late feedback, key buffering, controls panel, crowd audio fix, imported character model
- [x] v5.2: camera framing so fielders read (`src/framing.js`)
- [x] Decision (2026-12-03): keep Xbot as is. Its licence is unconfirmed, so it is for personal local play only and builds containing it must not be shared. No downloaded replacement is planned; v7.1 improves the players with generated parts instead.
- [ ] Tune balance with human play (run rate, wickets per over): needs you to play a few matches on each level and report whether Easy/Medium/Hard feel right; the constants to change are in `DIFFICULTIES` in `src/match.js`

### v6: Bowling control (shipped as v6.0)
**Goal:** the bowling side is as playable as the batting side. **Done when:** you can bowl a full over choosing pace, line, length and release. Replaces the v5 line/length selector.
**Decision (2026-12-03):** fielding and running stay AI-controlled. Player-chosen field placements, fielder control for catches and throws, and player-controlled running were removed from the roadmap. They only come back if you ask for them.
- [x] Player-controlled bowling: pace, line, length selection and release timing (v6.0, `src/bowlmeter.js`)
- [x] Choose the bowler each over, with a per-bowler over limit (v6.0, `src/bowlers.js`)
- [x] No-balls and free hits, byes and leg byes (v6.0, `src/extras.js`)
- [x] Super over to settle ties (v6.0, `Match` option `superOver`)
- Keep every control as an *action* (see iOS readiness rules) so touch can drive it later.

### v6.1: Batting feel
**Goal:** batting is easier to read on Easy and more satisfying on every difficulty. **Done when:** on Easy you can see where the ball will bounce about 1.5 s before it does, and every shot you connect with has a hit that clearly feels different for an edge, a good contact, a great one and a perfect one. A small release before v7, with no art dependencies.
**Decisions (2026-12-03):** a landing marker on Easy with a menu toggle to turn it on for any difficulty; a connect animation with hit-stop and brief slow-mo, camera punch and shake, impact flash and particles, and a ball trail and speed streak, all scaled over four timing tiers.
- [x] **Landing marker.** A ring on the pitch at the bounce point that fades in about 1.5 s before the ball lands, shrinks toward the landing, and disappears on the bounce. Setting `Landing marker: Auto / On / Off` (Auto = Easy only; remembered in localStorage). Pure helper that takes the delivery and returns the bounce point and time to bounce, with a test that the prediction matches the simulated first bounce (including swing, seam and pace choices); the marker is drawn on the pitch plane and must stay readable at the default camera (`src/framing.js`) and with the timing bar on screen.
- [x] **Connect animation.** Pure `src/connect.js`: `connectTier` (edge, good, great, perfect, from `gradeTiming` in `src/timing.js` with tunable thresholds, plus the `edge` and `mishit` flags) and `connectProfile(tier, shot)` returning hit-stop length, slow-mo scale and length, camera shake amplitude and time, zoom punch, flash strength, particle count and colour, trail length. Tests: effects never decrease from edge to perfect, every value stays within bounds, sixes and big hits get a bonus, edges stay small and dull.
- [x] **Rendering.** Hit-stop and slow-mo scale game time (not the render loop), so the input buffer and the fixed-step physics stay in sync; camera punch and shake as a short decaying offset on top of the camera; sparks, dust and a shockwave ring as pooled particles coloured by tier; a ball trail ribbon that lengthens with shot power. Contact sound gets a tier-based pitch and weight (dull thud for edges, crisp crack for perfect).
- [x] **Safety.** Effects are off in headless autoplay (`dbg.noRender`/`autoplay`) so tests and balance runs stay deterministic; shake and flash honour a reduce-motion option (accessibility track) and halve under the Standard quality tier on slow frames.
- [x] Verification: tests for the pure helpers, headless contact sheet of the four tiers (screenshots at contact). **Still open: your hand play to tune thresholds and strengths.** Constants: `CONNECT`, `RELEASE`, `WICKET`, `TIER_T`, `LIMITS` in `src/connect.js`; `MARKER_LEAD` and the `pitchReport` tones in `src/landing.js`; the trail length factor (`pf.trail * 0.5`) in `src/main.js`.
- [x] **Bowling (added 2026-12-04).** Same setting governs both. A spread ring around the aimed point shows how far the ball may stray and tightens as the release marker nears the sweet spot; after the pitch, a dot and line show where it landed against the aim and the delivery chip says how far off. Release (four tiers from `releaseGrade`, trail scaled by pace), bounce (dust and ring, bigger for fast balls, yorkers and good length) and wicket (bowled/LBW biggest, then stumped, caught, run out) effects; the AI's shots reuse the batting connect tiers.
- [x] **Aim camera (found while verifying).** At the home view the bowling panel covered all 12 line/length targets (the old aim ring was hidden too). While aiming the camera looks down at `AIM_LOOK`; a test projects every target above the panel. It eases back as the bowler runs in. On small windows (phone-sized) the panel still covers more of the pitch; revisit in the iOS phases.

### v6.4: Splash, home screen, pause
- [x] Splash (animated title, loading bar tied to the model load, press any key), home screen of mode cards, Match setup and Settings screens, P pause (also on tab hide), updated controls panel. See `CHANGELOG.md`. Not built: more modes behind the cards (tournaments and career are v10).

### v6.3: Lateral shots and slip edges
- [x] Shot choice uses where the ball pitched (`pitchLen`, short at 6 m) and its line, not height at the bat (short balls arrive at only about 0.75 m, so the old cut/pull rule never fired). New cut, late cut, upper cut, pull, hook, reverse sweep; angles in `computeShot`.
- [x] Edges: `src/edges.js`; pace field has two slips and a gully; `interceptPoint` sends the nearest fielder to meet a ball hit behind the batter; `hitCameraTarget` pulls the camera back for edges and shots behind square (the home camera sits in front of the slips). Reverse sweep has its own pose; cuts and hook reuse the cut and pull poses.
- Still open: balance by hand (shot mix, edge and catch rates; the AI rarely edges because its timing is good). Debug hooks: `dbg.hitT` forces the timing of hits, `dbg.shotRnd` replaces the shot random source.

### v6.2: Practice mode (nets)
- [x] Batting nets with a ball machine (pace, line, length, type, each can be Random; remembered), bowling nets with aids always on, no score/overs/wickets, no stats panel. Wickets are shown but neutralized.
- Deterministic simulation was requested alongside and stays in **v7.0** (seeded matches and replayable log); `practice.js` already takes an injectable `rnd`.

### v7: Graphics
**Goal:** it looks like a real match in a real place. **Done when:** you can play a match in a believable fictional stadium with a lively crowd, a recognizable skyline for the host city and convincing players, and the game picks a sensible quality tier for your machine and holds its frame-rate target.
**Direction (2026-12-03):** *mixed by tier.* Build the stylized-realistic look first (better materials, lighting and models, still light enough for phones later), then add a **High** tier on top (richer lighting, post-processing, higher-detail assets). Stadiums are **fictional**, each tied to a host city whose skyline is made from **panorama / layered skyline cards**, not real ground likenesses or map-derived buildings. That avoids trademark and likeness issues and keeps the work mostly art, not engineering.
**Decisions (2026-12-03):**
- **Code-generated assets only.** No downloaded art, so work stays agent-buildable and licence-free: stadiums, crowd, skylines, textures and player accessories are all generated in code. The one existing external asset is `public/models/Xbot.glb`, kept as is (licence unconfirmed, personal local play only, do not share builds). The manifest still lists it.
- **Hardware target: MacBook Air M2** (integrated GPU, no fan). Standard must hold **60 fps sustained over a 10-over match**, with the pixel ratio capped at 2; the tier auto-lowers if frame time creeps up from throttling. Numbers are recorded in this file from the overlay.
- **Host cities (10):** Kolkata, London, Melbourne, Sydney, Cape Town, Christchurch, Barbados, Mumbai, Manchester, Colombo. Each gets a fictional stadium (variants of one parametric generator: bowl shape, stands, roof, floodlight towers, colours) and a generated skyline.
- The build environment still cannot reach most art sites, which no longer matters under the first decision.
- **Venues are chosen at the start.** The match setup screen gets a venue picker (the ten cities, plus Random), next to the existing time-of-day choice. The choice is remembered (localStorage) and sits in `cfg`. Until v7.2 only one ground exists, so the picker appears when the second does.
- **Data-driven, so it grows.** Venues, cities, skylines and weather are entries in pure registries (`src/venues.js`, later `src/weather.js`), not code branches. Adding a stadium, a city or a weather type means adding one entry; a registry test fails if an entry is missing a field or reuses an id. You may add more later, so keep new content to this pattern.

Releases, in order:
- **v7.0 Foundations** (see the plan below)
- **v7.1 Players:** better-looking players built in code. Xbot stays; generated parts attach to its skeleton (head with face, hair and skin tones, helmet or cap, pads, gloves, bat, shoes, kit details and numbers) and the low-poly fallback gets the same parts, with kit colours through separate materials and a size that reads at the default camera.
- **v7.2 Stadium:** the venue picker at match setup and a parametric ground generator (stands, roof, floodlights, big screens, boundary boards), generated outfield mowing patterns and pitch wear textures, dawn/day/dusk/night lighting, and a distinct stadium variant for each of the ten host cities.
- **v7.3 Crowd:** instanced spectators with varied clothes and animations, team colours by side, density by tier, reactions to boundaries and wickets tied to the audio.
- **v7.4 City skyline:** a generated skyline per host city (layered cards or a panorama drawn from a per-city list of towers, domes, bridges, stadium lights and so on) with day, dusk and night variants and slight parallax. Landmarks are stylized silhouettes.
- **v7.5 High tier:** post-processing (soft shadows, ambient occlusion, bloom, tone mapping), image-based lighting, higher-resolution textures and models, an automatic pick between Standard and High.

Checklist:
- [x] v7.0 `ASSET_MANIFEST.md` listing every shipped asset (Xbot marked licence unconfirmed)
- [x] v7.0 Quality tier setting (Standard now, High later) with an automatic pick; this setting is reused by v11
- [x] v7.0 Frame-time and input-latency overlay, and frame rates recorded on real GPUs in this file
- [x] v7.0 Seeded matches (`?seed=`) and an event log, to reproduce bugs such as the missing head and to make balance runs repeatable. Design the log as the **single source for replays, stats and graphics** (v8 builds on it): per ball, store inputs, delivery, shot, ball path samples (or enough to re-simulate), fielder and outcome, with a version number
- [x] v7.0 `src/venues.js` registry (ten cities as data: id, city, country, stadium parameters, skyline spec, default time of day, allowed weather, and a `conditions` field for pitch character such as pace, bounce, swing and turn, unused until v8) with a registry test, and the match setup code reading its venue from `cfg` (one venue in use)
- [x] v7.0 Lighting, shadow and tone-mapping pass on the current scene
- [x] v7.0 Character spike: a generated head, helmet and kit attached to Xbot's skeleton and shown in a contact sheet, to prove the v7.1 approach; also spike the CC0 Quaternius Universal Base Characters as an Xbot replacement (bone mapping, poses, recolouring, frame time) and report route A (generated parts on Xbot) or B (Quaternius character plus generated kit); see "Quaternius candidate" below
- [x] v7.1 Players (faces, hair, open-grille helmets, caps, keeper helmet; sleeve/trouser/number detail on Xbot still open)
- [x] Camera option Classic / Broadcast (v7.4)
- [x] v7.2 Stadium, with the venue picker at match setup (remembered between sessions). Built as a first pass; pitch wear and outfield patterns not done
- [x] v7.3 personality, v7.4 Broadcast camera and v7.5 crowd (see CHANGELOG)
- [x] v7.6 City skyline and signature grounds (Dharamsala, Durham, Galle, Mount Maunganui, Adelaide, Hobart)
- [x] v7.7 eight more grounds (Gwadar, Sylhet, Malahide, Queenstown, Bulawayo, Saint Lucia, Saint Vincent, Dubai), last-ball replay, field presets, spin options
- [ ] High tier moved to v8.1 (after v7.8 validation)
- Depends on: v5.2 camera framing (`src/framing.js`) for how big players look; v5.1 `skinned.js` for the model pipeline.

#### v7.0 plan (scope still needs your answers below)
Goal: make the next five releases cheap and safe: know what we are allowed to use, see how fast it runs, reproduce a bug, and prove a better character can be loaded.
- **Asset manifest:** list every asset now in `public/` (Xbot first), record what is known, and mark Xbot's licence as unverified until you confirm it. No new asset ships without an entry.
- **Quality tier:** a setting (menu and `?quality=`) controlling render scale (pixel ratio cap 2), shadow map size, crowd density and light count. A pure helper `src/quality.js` (tier table; auto-pick and auto-lower from measured frame time, tuned for a fanless M2 Air that throttles over a long session) with unit tests. Standard is today's look; High is a placeholder until v7.5.
- **Overlay:** toggled with a key, shows frame time (average and worst) and keypress-to-swing and keypress-to-release latency. The numbers come from pure functions with tests.
- **Seed and log:** a seeded random generator in place of `Math.random` for match logic, set from `?seed=`. The log records each ball's inputs and outcome so a run can be replayed headlessly. Pure module with tests.
- **Venue registry:** pure `src/venues.js` listing all ten host cities with placeholder stadium and skyline parameters, validated by a test (unique ids, required fields, valid time-of-day and weather values). `cfg.venue` flows into scene setup; v7.0 changes nothing visible. Weather gets the same treatment in `src/weather.js`: `clear` now, with `overcast`, `light rain`, `fog` and others as later entries (visuals in v7, gameplay effects in v8).
- **Lighting pass:** tone mapping, sun and fill lights, shadow bias and softness for Standard, checked with before/after screenshots at both camera framings.
- **Character spike:** attach a generated head (face, hair, skin tone), a helmet and a kit variant to Xbot's skeleton, render a contact sheet across the batting poses, and report what v7.1 needs. Nothing is changed in the default look in v7.0.
- **Acceptance:** `npm test` and `npm run build` pass; before and after screenshots; Standard holds 60 fps sustained over a 10-over match on your M2 Air (you read the overlay; headless numbers are only a rough guide because SwiftShader is software rendering); a seeded match plays identically twice; the manifest covers every file in `public/`.
- **Open questions:** none blocking. Still unknown: where Xbot's licence terms are confirmed, which stays a personal-use-only caveat.


#### v7.0 character spike report (2026-12-06)
- **Route A (generated parts on Xbot): works, recommended for v7.1.** Contact sheet: `docs/spike/xbot-parts-contact-sheet.png`. The pipeline already keeps the procedural head group (`humanoid.js`) and scales Xbot's head bone to nothing (`skinned.js`), so heads, helmets and kit attach to the same joints with no bone mapping. What it shows today: a blank black visor under the helmet, no face, hair or skin tone from the default camera, and a flat torso. v7.1 needs: a face (eyes, brows, nose, mouth, skin tone) on the head group, hair under a cap or no helmet, a helmet grille, and kit detail (collar, sleeve trim, pad straps, numbers). The pose rows in the sheet are mostly the stance because the state machine reset the swing while the shot was taken; a v7.1 sheet should freeze the sim (`dbg.paused`) and call `rig.startSwing`, then step the rig.
- **Route B (Quaternius Universal Base Characters, CC0): NOT TESTED.** The build environment's network allowlist blocks quaternius.com and itch.io, so the model could not be downloaded or checked, and the CC0 claim below is still unconfirmed from this side. To spike it: download the Regular glTF yourself, drop it in `public/models/` (add a row to `ASSET_MANIFEST.md` with the URL and date), and run the checklist under "Quaternius candidate". Until then route A is the plan, and it needs no new asset.
- Not measured: 14 skinned characters at Standard on the M2 (needs your overlay).

#### Quaternius candidate (Universal Base Characters; not downloaded, not shipped)
Facts from the pack's pages (https://quaternius.com/packs/universalbasecharacters.html, https://quaternius.itch.io/universal-base-characters) as of 2026-12-05; re-check them when fetching. Licence stated as **CC0**, which would remove Xbot's "personal play only, do not share builds" caveat (record the download date and URL in `ASSET_MANIFEST.md`). Six base models (Superhero, Regular, Teen, each male and female), about 13k triangles each, humanoid rig, glTF and FBX, 20 hairstyles; use Regular. The standard download is "name your own price" (check it can be $0); the paid Source version is not needed. Why it is attractive: real heads, faces and hair, a clear licence, body variety.
Spike checklist: (1) load one Regular character with the glTF loader, list its bones and compare names and rest poses with Xbot's (`src/skinned.js` maps the pose data onto `mixamorig` bone names and axes, so expect a bone-name map and rest-pose fixes); (2) play the batting, bowling, fielding and celebration poses through the existing animation code and look for twisted limbs; (3) recolour kit and skin in code (a texture may block a simple tint) and attach generated helmet, pads and gloves; (4) measure frame time with about 14 skinned characters at Standard on the M2 (about 180k skinned triangles) against Xbot; (5) check that `?lowpoly` still works. Report route A or B; do not delete Xbot or change the default look until Sego agrees.

#### v7.0 numbers to record from your M2 (open)
Press `L` during a 10-over match at Standard and note: average ms, p99, worst, swing latency, release latency, and whether Auto stepped down. Headless software GL (about 10 fps) says nothing about this.

### v8: Cricket depth and presentation
**Goal:** matches differ from each other and feel like a broadcast. **Done when:** the same bowler bowls differently on a fresh pitch and a worn one, a review can overturn a decision, and every wicket and boundary has a replay, commentary and sound.
- [ ] Powerplay: scaled to the match length, with field restrictions in the opening overs that change how you and the AI play them
- [ ] DRS review with replay
- [ ] Pitch wear and weather conditions affecting bounce and movement (weather types come from the `src/weather.js` registry; visuals land earlier in v7)
- [ ] More shot animation variety (reverse sweep, scoops, switch hits) and extra bowling actions
- [ ] Walk-on for new batters, bowler end changes after each over
- [ ] AI batters that aim at gaps in the field and adapt to the bowler's pattern
- [ ] Instant replays and multiple camera angles (broadcast, side-on, bowler's-eye)
- [ ] Text commentary with optional synthesized or recorded voice
- [ ] Music, richer crowd chants, appeal and umpire sounds, mix tuning

Immersion additions (agreed 2026-12-05, ranked by value for effort; all code-generated, cheap on the GPU, skippable):
- [ ] **Reactive procedural audio** (priority 1): a synthesised crowd that builds with the match state (roars, groans, chants on boundaries), stump-mic thuds, ball-on-pad and appeal sounds; ties into the audio item above
- [ ] **Replays and highlights from the v7.0 event log** (priority 1): instant replay for wickets and boundaries, wagon wheel and pitch map of every delivery, a highlights reel of the match; builds on the multi-camera item above
- [ ] **Broadcast graphics layer** (priority 2): player intro cards with ratings, milestone banners (50, 100, hat-trick), partnership and required-rate bars, wagon wheel after each innings, Player of the match screen
- [ ] **Match narrative and momentum** (priority 3): a pure pressure value from required rate, wickets in hand and balls left that drives crowd noise, camera tightness, music intensity and AI behaviour
- [ ] **Weather that changes during a match** (priority 3): overcast to rain, a rain delay with a simplified DLS-style revised target, dew in night games (ball skids); shares the weather registry and pitch wear above
- [ ] **Venue personality** (priority 3): each of the ten grounds gets pitch character from its `conditions` data (for example Barbados quick and bouncy, Colombo slow and turning, Christchurch swinging), shown on the pre-match card and applied to the physics
- [ ] **Toss and pre-match ceremony**: pitch report, line-ups walking out, anthem sting, coin-toss close-up; everything skippable
- [ ] **AI field that adapts to you** (fielding stays AI-controlled): more boundary riders if you slog, a slip cordon for a nervous start, with a small icon or commentary line showing the change
- [ ] **Form and momentum** and **pressure and fatigue** (after Sego's balance tuning): a set batter gets a slightly bigger timing window, a hit bowler loses confidence (wider error); timing tightens a little in a close chase and fast bowlers tire. Keep effects small, visible and tested
- [ ] Optional: ball-tracker trajectory after LBW reviews, boundary reaction and bowler celebration camera shots, umpire close-ups

### v10: Modes and input
**Goal:** reasons to keep playing, and more ways to play. **Done when:** you can finish a tournament season and play on a gamepad.
- [ ] Tournament or league with bracket, standings, saved progress
- [ ] Career mode and player stats screens
- [ ] Rivalries and storylines: a recurring rival in a tournament run, revenge matches against teams that beat you, milestones that carry over (career hundreds, best figures)
- [ ] Records and achievements: ground records, head-to-head tables, a trophy cabinet, unlockables (kits, stadium times of day), built on the v7.0 event log and stats
- [ ] Gamepad support (Xbox controller via the Gamepad API), built on the input layer from v11 step 1 if that has landed; otherwise add it here as the first user of an action map
- [ ] Local two-player mode
- [ ] Optional: ratings derived from public stats (verify licence first), still with fictional names

### iOS track (v11 to v13)
**Why separate phases:** iPhone and iPad are a different platform in three ways that each need their own work: touch input and small landscape screens (v11), Safari's rules for web apps and WebGL (v12), and packaging, signing and the App Store (v13). Do them in order; each ends with something you can run.

**Limits of working here:** the cloud environment used to build this project has no Mac, no Xcode and no iOS device. Everything marked "real device" or "Xcode" below can only be checked on your hardware, and the first unchecked item of each phase should be to do that check.

**iOS readiness rules (apply from now on, in every phase, so v11 to v13 stay small):**
1. New gameplay input is an *action* (`swing`, `loft`, `aimLeg`, `aimOff`, `defend`, `stepOut`, `bowl`, `lineLeft`...), not a key code scattered through `main.js`. Keys, gamepad and touch will all feed the same actions.
2. Every control has a visible on-screen button with a hit area of at least 44 by 44 CSS pixels; no feature may need a keyboard, a mouse hover or a right click.
3. Use pointer events, not mouse events.
4. All `localStorage` access goes through try/catch (already true) and the game must still run when it is empty or blocked.
5. No new assets or per-frame allocations without checking memory; Safari kills tabs that use too much.
6. Layouts are tested at 844 by 390 (landscape phone) as well as desktop.

#### v11: Touch and mobile foundations
**Goal:** the whole game is playable by touch in any mobile browser, with a sensible frame rate. **Done when:** on a real phone you can start a match, win the toss, bat, bowl and see the result without a keyboard, at 30 fps or better on a mid-range phone.
- [ ] Input layer (`src/input.js`): maps keyboard, pointer/touch and later gamepad to actions; the mapping and gesture logic are pure and unit-tested (e.g. drag direction to aim, drag distance to loft)
- [ ] Touch batting: tap to swing; hold buttons or drag for loft, aim leg/off, defend and step out
- [ ] Touch bowling and toss: the existing buttons already work; add swipe on the pitch to move the target marker
- [ ] Responsive HUD and menus for short landscape screens (the v5 bowling panel and result card need compact layouts), `viewport-fit=cover` and safe-area insets so nothing hides under the notch or home bar
- [ ] Landscape-first; show a "rotate your device" prompt in portrait
- [ ] Stop browser gestures from interfering: no double-tap zoom, no pinch zoom, no pull-to-refresh or rubber-banding (`touch-action`, `overscroll-behavior`)
- [ ] Quality tiers from the v7 setting with an automatic pick (cap pixel ratio, shadow map size, crowd count, fewer lights); auto-lower when frame rate drops
- [ ] Pause on `visibilitychange` and when the device sleeps; resume audio after the first touch
- [ ] Real device: measure frame rate and memory on one phone and one tablet, and record them under Verified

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
- **Quality:** keep `npm test` green; add a unit test for every new pure rule; consider a CI run of test and build once the project is in a repository.
- **Balance:** after each gameplay phase, play a few matches on each difficulty and adjust the constants; record what you changed in the CHANGELOG.
- **Accessibility:** colour-blind-safe team colours and result colours, text that stays readable on the big screen, an option to reduce motion (camera shake, flashes) and to enlarge HUD text.
- **Docs:** README, QUICKSTART and this file stay accurate each phase (see Conventions).

### v6.6.2: Easy balance, catching, pacing, stance, radar (shipped 2026-12-06; needs Sego's hand-play report)
- [x] Easy too easy: quality graded on the v6.4 width (`ASSIST.grade`), honest cue lead, Easy `power` 0.9 (modelled, not hand-tested)
- [x] Catching: no "Dropped!" on hopeless dives, roll at closest approach, fair chance about 80%, air-first interception, smoother chase
- [x] Pacing: Settings "Pace between balls" (Quick/Normal/Relaxed), longer over break, camera settle before run-up
- [x] Batting intent: `Q`/`E` stance (Attack/Balanced/Defend)
- [x] Field radar: `F`, aim wedge green for a gap and amber when covered
- Still open: bowling set-ups (change of pace, repeated line) for you and the AI; match-pressure effects; pitch and weather (v8). Name: keep "Arcade Cricket" for personal play.

### Deferred ideas (re-evaluate after v7; from an outside review and a multi-sport discussion, 2026-12-05)
- Human-playtest checkpoint before v7.1 (Sego plays v6.6 and reports).
- Pull reactive audio and replays earlier (build replay once on the v7.0 event log; do not build DRS before replay).
- AI batting personalities (aggressive/balanced/defensive) and bowler styles; match-pressure presentation (last-over tension); records and achievements; delay fatigue/form/momentum until human matches test the basics.
- Prove one stadium generator before committing to ten distinct venues (compatible with the venue registry); skylines last.
- Extraction before v7.0: keep new v7.0 modules (quality tiers, overlay, input layer, event log) free of cricket imports, and consider extracting the fielding chase and swing logic out of `main.js` (about 2,300 lines).
- A second sport (golf or bowling is the cheapest honest test; tennis tests character and AI reuse) and a shared engine: only after v7, and extract only what two sports demonstrably share.

## Conventions
- Content that will grow (venues, cities, skylines, weather) lives in pure registries with a validation test; add entries, not code branches.
- Keep pure logic in `rules.js`/`physics.js`/`teams.js`/`match.js`-style modules with tests; keep rendering out of them.
- Every phase: update `src/version.js`, `package.json` and `package-lock.json` versions, `CHANGELOG.md`, `HANDOFF.md`, this file, `QUICKSTART.md` and the README, and tick the roadmap boxes that shipped.
- Verify with `npm test`, `npm run build`, and a headless screenshot pass before packaging.
- No zips or repackaging unless Sego asks. If he does: `zip -r cricket-game-vN.zip cricket-game -x "cricket-game/node_modules/*" "cricket-game/dist/*"`.
