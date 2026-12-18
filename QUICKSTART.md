# Prime Time Cricket: Quick Start (v9.3.0)

Live build (GitHub Pages, from `main`): https://swagatamsarkar.github.io/prime-time-cricket/
Two-tier grounds: London and Kolkata by hand (`PROFILES`), other large and huge roofed grounds derived (`derivedProfile`), both in `src/stadium/groundprofile.js`; shots with `VENUE=kolkata TIMES=day,night node tools/lookshots.cjs <outdir>` (needs `npx vite preview --port 5199`).

Requires Node 20.19+ or 22.12+ (tested on Node 22) and a modern browser (Chrome/Edge recommended).

```
cd prime-time-cricket
npm install
npm run dev          # http://localhost:5173
```

Other commands:

| Command | Purpose |
| --- | --- |
| `npm test` | Unit tests (`node --test "test/*.test.js"`), no browser needed |
| `npm run build` | Static production build in `dist/` |
| `npm run preview` | Serve the production build locally |

## Playing
1. Pick a league (International, or Indian, Australian, English, Caribbean, South African or New Zealand T20), your team, an opponent, overs (2/5/10/20), difficulty (Easy/Medium/Hard) and time of day (**Change setup**). Your record is shown on the home screen.
   **Ball marker** (On by default; also switched in the H panel during play) shows where the ball will bounce when you bat, and your target and spread when you bowl. **Motion: Reduced** halves camera shake and flashes.
2. Press **Play match** or Space. **Toss:** call heads (**1**) or tails (**2**). If you win, choose bat (**1**) or bowl (**2**); if the AI wins it chooses.
> **v8.24 to v8.26 checks:** `node tools/fingerprints.cjs` (all 15 must match; `V8OFF=learn` runs them with a switch off, to prove it restores the reference; `WRITE=1` records a new reference, only for an intended change) and `node tools/balancecheck.cjs`. Both need `npm run build && npx vite preview --port 5199`. Never rebuild `dist` while either runs.

3. **Batting** (first or second): swing with **Space** or click when the ball arrives. Hold **W** to loft, hold **A/D** to aim leg/off. Early timing goes leg side, late goes off side. Hold **S** to defend, hold **Shift** to step down the pitch (power, but you can be stumped). After each ball the readout shows how many milliseconds early or late you were, and after a poor one which shots suited it. **v8.23:** Settings, **How to play each shot**, lists every shot with its keys, footwork and the ball it suits (new: leg glance, square drive, back-foot punch, scoop over the keeper).
4. **Bowling** (the AI bats): before each ball pick a line with **A/D** (Leg, Middle, Off) and a length with **S/W** (Yorker, Full, Good, Short), or click the buttons; a ring on the pitch shows the target. Press **Space** to bowl. Your bowler's BWL rating and the difficulty decide how far the ball strays.
   **v8.1:** pace bowlers also choose the ball with **Z** (stock, away, in, cutter, slower) and how much it does with **X**; spinners choose stock, arm ball or wrong'un and the amount of spin the same way. A bigger swing or a slower ball strays further from your line and only works at the right length. After each ball a verdict and the landing spot against your aim appear, and a hint about the batter shows under the meter. **F** sets your field (Auto, Attack, Balanced, Defend, Death). **v8.1.1:** a line under the meter shows the ground's conditions for your bowler (for example `Overcast · Swing +14%`) and a **Set-up** indicator (three pips) names the next ball that would gain most (`pitch it up now`, `switch from outside off`, `the slower ball`); the verdict says when a set-up or the conditions helped. The Weather option on the setup screen's Ground tab is limited to what the ground allows.
5. After innings 1 the break card shows the target; press **Space** to start innings 2. The chase ends as soon as the target is reached. The result card shows the margin; **Space** is a rematch (back to the toss).
6. **M** mute, **T** cycle day/dusk/night, **C** camera, **R** replay the last ball, **L** frame-time overlay, **P** pause, **H** (or **?**) controls panel, **Esc** back to the menu. See `README.md` for the full key table.

## Series and the save code
**Series** on the home screen: pick both teams and best of 3 or 5, then ground, time, weather, overs and difficulty before each match (**Space** plays it). After a match, **Space** or **Esc** returns to the series screen. **Abandon series** asks for a second click.
**Sim:** between balls of a match, **O** (or **Sim over**) plays out the over, **J** the next 5 overs and **K** the next 10 (those two buttons show only when more overs than that are left), and **I** the rest of the innings, with the AI batting and bowling for both sides. **Space** or **Esc** stops it after the ball in progress.
**Save code** is at the bottom of **Settings**: **Copy my save code**, or paste one and **Load the pasted code**. It holds the record, challenge progress, the series and the tournament. Clearing site data removes them, so keep a copy.

## Daily match and share links (v9.0)
**Daily match** on the home screen opens today's setup (same date and build give the same sides, ground and seed); Back puts your own setup back. **Copy link** on the setup screen copies `https://.../#share=1&u=IND&o=AUS&g=mumbai&ov=5&d=medium&t=day&w=clear&s=SEED&b=9.0.0`; opening it shows the setup screen pre-filled (no auto-start). Setup and seed only. Code: `src/modes/share.js` (pure, tested in `test/share.test.js`). Phone tuning URL options: `?touch` (force touch mode on a desktop), `?pzoom=0.65|0.75|0.9`.

## Tournaments
**Tournament** on the home screen. Pick **World Cup** (16 sides in four groups of four; the top two of each go to a Super stage of two groups of four, then semi-finals and the final) or **League** (one of the six franchise leagues: one table, then semi-finals and a final), your team, the overs (the same in every match) and, for the cup, the **host country**: its grounds are shared out over the matches and the semi-finals and final go to the biggest. A league plays at each franchise's home ground. A side outside the sixteen best can still enter the cup and takes the last place.
Before each of your matches choose the time of day and the difficulty; **Space** plays it. **Sim my match** decides it from the ratings, **Sim to the end** finishes everything (two clicks), **Abandon tournament** deletes the saved tournament (two clicks) and changes nothing else. Other sides' matches are decided from their ratings with their own seeded stream, so they do not depend on what you play. A match you leave part way starts again from the toss. Points: 2 for a win, 1 each for a tie, then net run rate; a tied knockout goes to a super over. One tournament and one series can be saved at once.
Rules are in `src/modes/tournament.js` (pure; only the setup, seed and your results are saved, under `cricket-tournament-v1`; everything else is rebuilt), the glue in `src/game/flow/tournament.js`, the screen text in `src/menu/tournamentview.js`. With `?seed=N` in the address a new tournament has the same draw and results every time (the `tournament-match` fingerprint uses it).

## One-over challenges
**Challenges** on the home screen lists ten one-over goals. Pick one; after it, **Space** retries from the same setup, **N** goes to the next one if you passed, **Esc** returns to the list. The list and pass rules are in `src/modes/challenges.js`.

## Debugging in the browser console
`window.__cricket` exposes `innings`, `ball`, `stadium`, `sound`, `fielders`, `menu`, `state`, `cfg`,
`start(cfg)` (skip the menu and go to the toss, e.g. `__cricket.start({user:'IND',opp:'AUS',overs:2,time:'night',difficulty:'hard'})`),
and `stadium.celebrate('six'|'four'|'wicket'|'innings', {x,z})`.
v5 additions: `match` (the `Match`), `record`, `userBatting`, `ai` (the AI batter's plan for the current ball), `chase` (the chase line text),
`userShots`, `aimSel` and `launch()` (the user's line/length choice and bowling).
`startChallenge(id)`, `challenge` and `challengeResult` (v8.17) start and read a one-over challenge.
`series` (v8.19) is the saved series and `tournament` (v8.33) the saved tournament; `cover` (v8.20) is who is taking the current throw; `heldGap` is how far a taken ball is from the hand holding it.

## Headless checks (optional)
Playwright's Chromium (`npx playwright install chromium`) is used for smoke tests and screenshots. Launch with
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

## Tools (need `npm run build && npx vite preview --port 5199`)
- The intro opens with a flyover of the ground's landmark (any tap or key skips it; none under Reduced motion). `V8OFF=flyover` turns it off, `V8OFF=introhold` removes the 2 s pause before the first run-up.
- Look switches (add to the address): `?oldplayers` (players before v8.29), `?toon` (outline trial), `?flat` and `?plain` (plainer scenery, no moving life).
- Contact sheet at real Broadcast size (v9.3): `node tools/playersheet.cjs <dir>` (`TIMES=day,night`, `TOON=1`; every figure at 1:1 and 2x for run-up, release, contact, fielding, aftermath).
- Over start on a phone (v9.3): `SIDE=bat|bowl OUT=dir node tools/overstart.cjs` (lists every card covering the pitch at each over start, with screenshots).
- Pull requests run tests, build, smoke, determinism, `tools/fingerprints.cjs` and `tools/mobile.cjs` (v9.3); balance is a warning only.
- Player sheet: `node tools/playercompare.cjs <dir>` (each figure at real Broadcast size, with and without the outline).
- Ground cost: `FRAMES=8 PORT=5199 node tools/groundprof.cjs out.json` (slow on software GL).
- Smoke run (through the intro, both cameras, context loss): `node tools/smoke.cjs` (`ONLY=bowl-classic`, `SHOTS=dir`). About 4 minutes.
- Pull requests run the tests, build, smoke run, determinism and balance (`.github/workflows/checks.yml`).
- Determinism (checks a replay matches; exits 1 if not): `OVERS=2 PORT=5199 node tools/determinism.cjs` (`CAM=classic|broadcast|switch`, `PACE=quick|normal|relaxed|broadcast`).
- Balance: `PORT=5199 DIFFS=medium SEED=3 node tools/balance.cjs 30` (about 2 minutes, up to 6 on a busy Mac; `PLAN=tight` makes the test bot bowl off stump at a good length, and `METER=random|0..1` sets its release apart from that, 0.72 being the sweet spot; the same build and seed give the same numbers, but after a sim change the noise is about +-2 points, wicket counts more; compare two seeds). `BASELINE=tools/balance-baseline.json` prints drift from the saved run; add `WRITE_BASELINE=1` (with `20` matches and default settings) to save a new one after an intended balance change. `V8OFF=a,b` switches effects off for A/B: `brace,breakscene,byerun,catchmove,charts,commentary,drs,elev,field,fit,gather,gfx,keeper,learn,lefty,loftcarry,menace,mishit,mistime,newshots,partnership,placement,post,powerplay,relcost,release,ritual,setup,sixcam,throw,timing,turnback,turnease,umpire,wear`. `NOSPREAD=1` switches the per-batter spread off. Do not rebuild `dist` during a run.
- Frame cost on a ground: `VENUE=kolkata node tools/hitprof.cjs` (draw calls and triangles; software GL, so ignore its milliseconds except as spikes).
- A pasted bug report (save it to a file first): `node tools/replay-report.cjs report.txt` plays it in a window; `CHECK=1` checks it headless. It serves `dist` itself (no preview server needed). Check out the commit in the report's `build` and run `npm run build` first. `replay-report` also takes a bare JSON log.
- README pictures: `node tools/readmeshots.cjs` (writes `docs/screenshots/`).
- Screenshots and contact sheets: the scripts in `tools/`.

Per-release modules and debug hooks: `docs/archive/QUICKSTART_release_notes.md`.

## Xbox pad (v9.2)
Plug in or pair a pad and press a button: the page switches to pad mode (larger screens, A/B/X/Y hints, no clipboard features). A mouse move or key press switches back. `node tools/padcheck.cjs` (preview server on 5199) drives a fake pad through the menu, pause and help. Map: `src/core/pad.js`.
