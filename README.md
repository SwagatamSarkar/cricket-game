# Prime Time Cricket v8.24.0

**Play it now:** https://swagatamsarkar.github.io/prime-time-cricket/ (keyboard only; touch controls are planned)

A stylized 3D arcade cricket game that runs in your browser (Three.js + Vite). Play a full two-innings match against the AI: win or lose the toss, bat, bowl, chase a target, go to a super over if it ties. All players are fictional; team names and flags are only used to pick sides.

| | |
| --- | --- |
| ![Batting in a day match in London](docs/screenshots/london-day.jpg) | ![Kolkata at night](docs/screenshots/kolkata-night.jpg) |
| Batting, London | Kolkata at night |
| ![Choosing a delivery](docs/screenshots/bowling.jpg) | ![The home screen](docs/screenshots/menu.jpg) |
| Bowling: pace, ball, line, length and field | Home screen |

## Found a bug?
While it is still on screen, press **H**, then **Copy bug report**, paste the text into a message or a [GitHub issue](https://github.com/SwagatamSarkar/prime-time-cricket/issues), and add a line saying what went wrong. Do this before reloading the page: a reload loses the match. The report holds the game version, your browser and window size, and the keys and clicks of that match. Nothing is sent anywhere by the game.

## Docs

- `HANDOFF.md`: the current state, working rules and next steps (start here when resuming work)
- `PROJECT_STATE.md`: architecture, what is built, known gaps, phased roadmap
- `docs/reviews/`: outside reviews and where each suggestion went
- `docs/archive/`: older handoffs, shipped roadmap phases and old changelog entries
- `QUICKSTART.md`: install, run, debug hooks, tools
- `CHANGELOG.md`: version history, newest first
- `ASSET_MANIFEST.md`: every shipped asset and its licence status
- `LICENSE`: all rights reserved

## Run it

```
npm install
npm run dev      # open the printed URL (usually http://localhost:5173)
npm test         # unit tests, no browser needed
npm run build    # static build in dist/
```

## Controls

Press **H** in a match for the full panel (it pauses the game). The essentials:

| Key | Action |
| --- | --- |
| Space / click | Swing (batting), release (bowling), start a match or innings |
| W / A / D (hold) | Batting: loft / aim leg side / aim off side |
| S (hold) | Defend |
| Shift (hold) | Step down the pitch (more power, risk of a stumping) |
| Q / E | Batting: stance (Defend, Balanced, Attack). Bowling: pace, or flight for a spinner |
| F | Batting: field radar. Bowling: field preset (Auto, Attack, Balanced, Defend, Death) |
| A / D, W / S | Bowling: line (leg, middle, off) and length (yorker, full, good, short) |
| Z / X | Bowling: the ball and how much it does (spin: stock, arm ball, wrong'un; pace: stock, away, in, cutter, slower) |
| 1 / 2 | Toss: heads or tails, then bat or bowl |
| R | Replay the last ball (also plays itself after a wicket, four or six) |
| C | Camera: Broadcast (default) or Classic |
| T | Day, dusk or night |
| M | Mute |
| L | Frame-time and latency overlay |
| P | Pause (shows the wagon wheel and pitch map) |
| G | Show or hide the live wagon wheel and pitch map |
| N | Next challenge, after you pass one |
| O / I | Sim the over / the rest of the innings (between balls) |
| Esc | Back to the menu (stops a sim first) |

Timing matters: swing early to pull to leg, late to push to off. The game picks the shot from the ball, your aim keys and your footwork: front foot to a full ball, back foot to a short one, or step out to spin.

## What is in the game

- **Toss, two innings, target and chase, result card, super over**, and your record saved in the browser. Easy, Medium and Hard change the AI's batting, fielding and your windows.
- **Shots (v8.23):** eighteen shots chosen by your keys and the ball, now including a leg glance (A with a late press to a ball on the pads), a square drive, a back-foot punch and a scoop over the keeper. Settings has **How to play each shot** (keys, footwork, the ball each suits). Lofted drives need good timing to clear the rope, a quick short ball is hard to middle, and a poor bowling release costs more (wider, more no-balls).
- **Menu (v8.22):** the home screen offers International or Franchise; Franchise opens a screen with the six T20 leagues and their crests. The scoreboard shows the difficulty.
- **Sim (v8.20):** sim the over or the rest of the innings; the AI plays both sides.
- **Series mode (v8.19):** best of 3 or 5 against one team, picking the ground before each match, with a series score and a winner's card. It is saved in the browser.
- **Save code (v8.19):** Settings has your series, win/loss record and challenge progress as a text code, to keep or load in another browser.
- **One-over challenges (v8.17):** ten fixed one-over goals, five batting and five bowling ("Fifteen off the over", "Two yorkers", "Death over"), each with its own teams, ground and difficulty. A retry starts from the same setup, passes are saved in the browser, and nothing goes on your match record.
- **Byes and leg byes (v8.18):** run for real. The ball comes off the pad or the glove, it is chased, and the batters can be run out. No leg byes unless you played a shot.
- **Timing readout (v8.16):** every hit shows how many milliseconds early or late you were, and after a poor one which shots suited the ball.
- **Batting depth (v8.0):** timing decides direction, power and elevation; footwork and the ball's length decide how well a shot works; batters have strengths (front foot, back foot, pace, spin, power, defence); a feedback line says why a shot worked or failed. Batters move differently on the front foot, back foot and stepping out (v8.0.3).
- **Bowling depth (v8.1):** a release meter, then choose pace, line, length and the ball itself (swing, seam, cutter, slower ball, spin variations). Trying more costs accuracy and only works at the right length; every bowler has a specialty. After each ball you get a verdict and where it pitched against your aim, and a hint about the batter before you bowl.
- **Conditions and set-ups (v8.1.1):** each ground's pitch (swing, seam, turn, bounce, pace) and the weather you pick (Clear, Overcast, Light rain, Fog; drawn since v8.1.2 as dimmer light, a grey sky, fog and rain streaks) change the ball by at most 20%. Changing length, line or pace after a run of the same "sets a batter up", for you and for the AI bowler; a Set-up indicator in the bowling panel says what to try next.
- **AI:** batters read your field and aim at gaps, play to a style, read the match and the chase; the AI captain sets its field from the match and your batter, and puts a leg slip, short cover or silly point in for a batter's weak spot (v8.2).
- **Fielding depth (v8.2):** a lunge or a full dive for a catch, throws that can miss and overthrow, run-outs with a verdict, a keeper who stands up to spin and medium pace and back to the quicks, and fielders who stop, scoop or catch with ratings that matter (misfields happen).
- **Left-handed batters (v8.9):** three left-handers in every squad, mirrored in look, shots, fields and the AI, with a small bowler-versus-hand matchup; the hand shows on the batter cards, the squad table and the charts. Keys stay screen-relative (D drives to the screen's right).
- **Menu (v8.8):** the ground picker has Pitch (pace, spin, swing, balanced) and Usually (day, dusk, night) chips that combine with search; a match-day banner on the home screen; your last five matches with opponent, ground and score; a slower menu camera orbit (steady with Motion: Reduced).
- **Show-ready look (v8.7):** a commentary ticker under the scorebug (key moments only, Rules On / Off); reactive crowd audio on your side's wickets, boundaries, near misses and milestones (follows the Crowd setting); a lighting pass; sightscreens, thicker ad boards, hats and varied spectators; shirt patterns; a GitHub Pages build (keyboard only).
- **Players and practice (v8.6):** code-made players with faces, hair, beards, turbans, heights and builds; pitch wear (Rules: Pitch wear, off unless chosen); International and franchise leagues (Indian, Australian, English, Caribbean, South African and New Zealand T20, all fictional); a how-to-play tutorial the first time you bat and bowl; a weather and pitch report and the opening batters' cards in the intro; coaching hints in the nets (switch them off in the nets panel). Keyboard only: touch input does not exist until v11.
- **Decision review (v8.5):** a fallible umpire, and one review per innings per side for lbw (ball tracking, with umpire's call) and caught behind (an edge trace). Press R in the short window after a decision. Rules tab: On or Off.
- **Charts and cards (v8.5):** a wagon wheel and a pitch map on the result card, the innings-break card, the pause panel and a small live card after each ball (G hides it); TV-style cards for a new batter or bowler, a wicket, fifties and hundreds, three and five wicket hauls and hat-tricks, and a projected total (Rules: Broadcast cards).
- **Ground picker (v8.5):** grounds sorted by continent and country, and a short map animation that zooms from the country to the city when you pick one. The chasing AI now goes for it at the end of a steep chase.
- **Match depth (v8.3):** a powerplay that scales with the match (at most two fielders outside the circle; PP shows on the scoreboard), the current partnership under the score with a strip at 50 and 100, and batters who turn back from a risky run when the fielder is going to win (rare).
- **Pacing and polish (v8.2):** a Broadcast pace, a pre-ball ritual and longer holds after a wicket, four or six; mistimed shots (early, late, edges, beaten) each look different; match setup is three tabs (Teams, Ground, Rules) with help lines; the ball is in the bowler's hand through the run-up and leaves it at release.
- **Animation:** a pose for every shot, five bowling actions (left-arm and round the wicket too), fielders that run, gather, throw and dive, and varied reactions after a dismissal (batter moods, bowler, keeper and close fielders), plus a different cutscene for an innings break, a win, a loss and a tie.
- **Presentation:** 72 fictional grounds in 25 countries, from Kolkata and London to Belfast (the newest), each with its own stadium, city skyline and trees; a crowd that reacts, Classic and Broadcast cameras, a last-ball replay, synthesised sound, nets for practice.
- **Two-tier stadiums:** the large and huge roofed grounds have two tiers and stands with gaps under their own kind of roof. London and Kolkata also have a signature building (Kolkata a cantilever bridge and a marble memorial too). Smaller and open grounds keep a single ring of seats.
- Every match is seeded and logged (`?seed=N`; `?replay=last` plays the last match back exactly). Graphics quality: Auto, Low, Standard or High (`?quality=`).

## Share it (GitHub Pages)
The build uses relative paths (`vite.config.js`, `base: './'`), so it runs from any folder, and `.github/workflows/pages.yml` deploys it after the tests, build, smoke run and determinism pass (about 12 minutes; a manual run has a box to skip the browser checks).
1. Create an empty GitHub repo named `prime-time-cricket` (no README) and, in this folder: `git init -b main`, `git add .`, `git commit -m "Prime Time Cricket"`, `git remote add origin https://github.com/<you>/prime-time-cricket.git`, `git push -u origin main`.
2. In the repo: Settings > Pages > Build and deployment > Source: **GitHub Actions**.
3. Each push to `main` runs the tests, builds and publishes to `https://<you>.github.io/prime-time-cricket/` (this repo: https://swagatamsarkar.github.io/prime-time-cricket/). You can also run it by hand from the Actions tab.

**Keyboard only:** there is no touch input yet (it is on the roadmap), so the shared page needs a keyboard (phones and tablets cannot play it yet). Open the built `dist/index.html` from a web server, not by double-clicking it (browsers block module scripts on `file://`).

## Credits and licences

- No third-party model or file ships: the players, stadiums, crowd, skylines, kit and sound are all generated in code (v8.6 removed the unverified Xbot model; see `ASSET_MANIFEST.md`).
- Licence: [all rights reserved](LICENSE). You may play the published game; you may not copy, change, redistribute or sell it without written consent. Three.js and Vite keep their own licences; the build publishes the notices of what it bundles in `third-party-notices.md`.

## Layout

```
src/main.js        game loop, state machine, match flow, input, HUD (not unit tested: check the console after edits)
src/match.js       toss, innings, target and result, difficulty, AI batting plan, user bowling error (pure)
src/challenges.js  the one-over challenges: the list, pass or fail, saved progress (pure)
src/sim.js         sim an over or an innings: when it may start and stop (pure)
src/cover.js       who takes a throw at the stumps (pure)
src/series.js      series mode: score, when it ends, the saved series (pure)
src/savecode.js    the save code: series, record and challenge progress as text (pure)
src/ai.js          AI batter styles, gap reading, captain, run choice (pure)
src/batting.js     length bands, footwork fit, batter strengths, timing effects, shot explanations (pure)
src/physics.js     ball flight, the shot model, fielding runs (pure)
src/bowling.js     bowler styles, variations, risk and reward, bowler gifts (pure)
src/bowlfeedback.js  the rating line and batter hints (pure)
src/bowlmeter.js   release meter and pace (pure)
src/bowlstyle.js   bowling actions and reactions (pure)
src/keeping.js, gather.js, fieldplan.js  keeper stance, stop/collect/catch, per-batter field tweaks (pure)
src/mistime.js, pacing.js, menuinfo.js   mistimed-shot flaws, ritual and hold times, menu text (pure)
src/powerplay.js, partnership.js   powerplay length and circle rule, the current stand (pure)
src/reactions.js   dismissal moods and who reacts how (pure, visual only)
src/pressure.js    ball quality, pressure, win probability (pure)
src/rules.js, shots.js, umpire.js, fielding.js, edges.js, stats.js, teams.js ...  more pure logic
src/animation.js   batter, bowler and fielder animation
src/humanoid.js    code-made IK character rig
src/stadium.js     stadium, crowd, big screen; backdrop.js, skyline.js, stadiumshape.js, venues.js (72 grounds)
src/cutscene.js    intro and outro camera paths
src/ui.js          menus; audio.js synthesised sound; version.js version label
test/              node:test files (npm test)
tools/             headless balance, determinism, bug-report replay and screenshot tools (see QUICKSTART.md)
```
