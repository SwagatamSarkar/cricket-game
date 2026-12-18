# Prime Time Cricket v9.4.0

**Play it now:** https://swagatamsarkar.github.io/prime-time-cricket/ (keyboard, an Xbox controller in Edge, or Casual touch controls on a phone held sideways: tap to swing, swipe to aim)

**v9.4 "Tuning" is under way:** the AI is being made harder and more realistic. Medium AI batters now score at a believable rate (they were far too weak against spin) and Hard is a real step up. v9.3 added a one-line phone scoreboard and pull-request checks (sim fingerprints, emulated-iPhone pass). The player and presentation polish list (impact feel, secondary motion, screen finish, Whites kit, cutscenes) is scheduled for v9.5 in `PROJECT_STATE.md`.

**T20-style cricket in your browser, presented like a TV broadcast.** A stylized 3D arcade game (Three.js + Vite) with a full match against an AI that learns how you score. Nothing to install, no account, nothing sent anywhere. All players are fictional.

| | |
| --- | --- |
| ![Batting in a day match in London](docs/screenshots/london-day.jpg) | ![Kolkata at night](docs/screenshots/kolkata-night.jpg) |
| Batting, London | Kolkata at night |
| ![Choosing a delivery](docs/screenshots/bowling.jpg) | ![The home screen](docs/screenshots/menu.jpg) |
| Bowling: pace, ball, line, length and field | Home screen |

## Highlights

### Play
- **Eighteen batting shots** picked by your keys, timing and footwork, with a readout of how early or late you were.
- **Real bowling control:** release meter, pace, line, length, swing, cutters, slower balls and spin variations, plus your own field.
- **A bowler that learns you:** keep scoring with one shot and he starts bowling and setting his field against it.
- **Smart opposition:** batters aim at gaps and the captain sets the field for whoever is on strike.
- **The details:** powerplay, decision reviews (DRS), run-outs, byes, left-handers and a super over for ties.

### Modes
- **Tournaments:** a 16-side World Cup (four groups, a Super stage, semi-finals, final) held in a host country you pick, or a franchise league (one table, then semi-finals and a final). You play your side's matches; the other sides' results come from their ratings. Saved in the browser and in the save code.
- Twenty international sides plus six franchise T20 leagues (India, Australia, England, West Indies, South Africa, New Zealand).
- Matches of 2, 5, 10 or 20 overs on Easy, Medium or Hard, with your record saved.
- **Daily match** (the same sides, ground and seed for everyone on a given day and build) and **share links**: *Copy link* on the setup screen gives a link that opens the same setup and seed. A link from another build says the seed may play differently.
- Best-of-3 or 5 series, ten one-over challenges, nets practice, and sim an over, 5 or 10 overs, or the rest of the innings.

### Atmosphere
- **80 fictional grounds in 30 countries**, each with its own stadium and skyline: mountains, harbours, lighthouses, towers and more.
- **A living sky:** birds, aircraft or a blimp, boats and road traffic; day, dusk and night, with weather.
- **TV presentation:** venue and line-up cards, replays, wagon wheel and pitch map, commentary ticker and crowd audio.
- **Players with their own habits:** different stances, follow-throughs, running styles, builds and kit.

### Made from code
- Players, stadiums, crowd, skylines, kit and sound are all generated in code. No third-party model or sound file ships.
- Every match is seeded and can be replayed exactly (`?seed=N`, `?replay=last`), which also makes bug reports reproducible.

## Playtesting with friends
Sending it to someone? Give them [docs/PLAYTEST.md](docs/PLAYTEST.md): how to play, a ten-item checklist, how to send feedback, and a section for phones.

## Found a bug?
While it is still on screen, press **H**, then **Copy bug report**, paste the text into a message or a [GitHub issue](https://github.com/SwagatamSarkar/prime-time-cricket/issues), and add a line saying what went wrong. Do this before reloading the page: a reload loses the match. The report holds the game version, your browser, window size, frame time, graphics level, whether you have touch or a controller, and the keys, clicks and touches of that match. Nothing is sent anywhere by the game.

## Docs

- `HANDOFF.md`: the current state, working rules and next steps (start here when resuming work)
- `PROJECT_STATE.md`: architecture, what is built, known gaps, phased roadmap
- `docs/reviews/`: outside reviews and where each suggestion went
- `docs/archive/`: shipped roadmap phases, old changelog entries and trimmed notes
- `QUICKSTART.md`: install, run, debug hooks, tools
- `docs/PLAYTEST.md`: how to play and send feedback, for friends and family
- `CHANGELOG.md`: version history, newest first
- `ASSET_MANIFEST.md`: every shipped asset and its licence status
- `LICENSE`: all rights reserved

## Run it from source
You only need this to work on the code; to play, use the link at the top. Install and run commands are in [QUICKSTART.md](QUICKSTART.md).

## Controls

Press **H** in a match for the full panel (it pauses the game). Arrow keys work like W / A / S / D. The essentials:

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
| O / J / K / I | Sim the over / the next 5 overs / the next 10 overs / the rest of the innings (between balls) |
| Esc | Back to the menu (stops a sim first) |

**On a phone** (held sideways, Casual mode): tap to swing, swipe left or right to aim, swipe up to loft, hold the Defend button and tap to defend. Bowling: tap the pitch strip to place the ball, pick pace (or spin), then press Release. The Menu, Pause and Full buttons sit top right; while batting the scoreboard is one line, with the target below it when you chase.

Timing matters: swing early to pull to leg, late to push to off. The game picks the shot from the ball, your aim keys and your footwork: front foot to a full ball, back foot to a short one, or step out to spin.

## Share it (GitHub Pages)
The build uses relative paths, so it runs from any folder. `.github/workflows/pages.yml` deploys `main` to GitHub Pages after the tests, build, smoke run and determinism pass (about 12 minutes). The one-time setup steps (create the repo, set Pages to GitHub Actions) are in `docs/archive/TRIMMED_2026-12-15.md`.

## Credits and licences

- No third-party model or file ships: the players, stadiums, crowd, skylines, kit and sound are all generated in code (v8.6 removed the unverified Xbot model; see `ASSET_MANIFEST.md`).
- Licence: [all rights reserved](LICENSE). You may play the published game; you may not copy, change, redistribute or sell it without written consent. Three.js and Vite keep their own licences; the build publishes the notices of what it bundles in `third-party-notices.md`.

Every pull request runs the tests and build, the smoke run, determinism (Classic and Broadcast), the 15 sim fingerprints and the emulated-iPhone phone pass (`tools/mobile.cjs`, layout, touch match and replay); balance runs as a warning only. Deploys skip the last two, since the pull request already ran them.

Source layout: see the Architecture table in `PROJECT_STATE.md`. Tests are in `test/` (`npm test`); headless tools are in `tools/` (see `QUICKSTART.md`).
