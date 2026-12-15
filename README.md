# Prime Time Cricket v8.29.0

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

- **A full match:** toss, two innings, target and chase, result card and super over; Easy, Medium and Hard; your record saved in the browser.
- **Batting and bowling with depth:** eighteen shots chosen by your keys, timing and the ball; a release meter and choice of pace, line, length and delivery when you bowl; left-handers, byes, run-outs, a powerplay and decision reviews (DRS).
- **An AI that reads you:** batters aim at gaps, the captain sets the field for your batter, and the bowler learns which of your shots keep scoring.
- **Modes:** International and six franchise T20 leagues, best-of-3 or 5 series, ten one-over challenges, nets practice, and a sim for the over or the innings.
- **Look and sound:** 72 fictional grounds in 25 countries with their own stadiums and skylines, day, dusk and night, weather, birds, boats, aircraft and road traffic, players with their own stances and kit, Classic and Broadcast cameras, replays, TV-style venue and line-up cards, commentary and crowd audio. Everything is generated in code.
- **Reproducible:** every match is seeded and logged (`?seed=N`; `?replay=last` plays the last match back exactly).

Per-version detail is in `CHANGELOG.md`; the architecture is in `PROJECT_STATE.md`.

## Share it (GitHub Pages)
The build uses relative paths, so it runs from any folder. `.github/workflows/pages.yml` deploys `main` to GitHub Pages after the tests, build, smoke run and determinism pass (about 12 minutes). The one-time setup steps (create the repo, set Pages to GitHub Actions) are in `docs/archive/TRIMMED_2026-12-15.md`. There is no touch input yet, so phones and tablets cannot play it.

## Credits and licences

- No third-party model or file ships: the players, stadiums, crowd, skylines, kit and sound are all generated in code (v8.6 removed the unverified Xbot model; see `ASSET_MANIFEST.md`).
- Licence: [all rights reserved](LICENSE). You may play the published game; you may not copy, change, redistribute or sell it without written consent. Three.js and Vite keep their own licences; the build publishes the notices of what it bundles in `third-party-notices.md`.

Source layout: see the Architecture table in `PROJECT_STATE.md`. Tests are in `test/` (`npm test`); headless tools are in `tools/` (see `QUICKSTART.md`).
