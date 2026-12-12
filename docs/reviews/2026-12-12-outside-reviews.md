# Outside reviews, 2026-12-12: every suggestion and where it went

The plan itself is "Next items by cost and priority" in `PROJECT_STATE.md`. This file is the record behind it: read it when you start an item, not on every resume. "Item N" means that table.

## Checked against the code
- **Held up:** nothing tests a pull request (the Pages workflow runs on `main` only); the match-playing tools skip the intro; `tools/determinism.cjs` never exits non-zero; `src/main.js` is about 3,900 lines (`tick()` 302) with no tests of its own; no `webglcontextlost` handler; `tools/hitprof.cjs` has no venue option and does not print triangles; only London and Kolkata have a ground profile and the layered backdrop; kit has no normal maps; no boats or birds.
- **Already existed in part:** foot contact shadows, a rim light, a ball that spins (not by swing or turn direction), a win-probability and momentum line.
- **Balance (test bot, a guide only):** Hard AI boundaries 23 to 26%, AI edges 0.5 to 2.3% of balls against the bot's 4 to 8%, a Hard chase rarely loses wickets. The bot is not a human: compare with edge rates from Sego's own match logs before tuning.
- **Not checked:** the reviewers' backdrop, auto-profile and shadow-band prototypes are not in the repo, so their looks and cost (+5 to 8% geometry) are unverified. Frame rate, and anything by eye or ear.

## Where each suggestion went
| Suggestion | Where |
| --- | --- |
| PR checks, intro smoke run, determinism exit code, state transition table, WebGL context loss, balance in CI as warnings only | Item 2 |
| Performance budget; venue option and triangles in `hitprof` | Items 2 and 5 |
| Split `main.js` by seam; input action map | Note under the item table (only when code is touched; no refactor release) |
| Split the handoff; drop hand-typed test counts | Done 2026-12-12 |
| Name new tests by feature; remove confirmed `V8OFF` switches | Conventions |
| Hand-play pilots and unplayed features | Item 1 |
| Rename "IPL" | Done (Indian T20; Australian and English leagues added) |
| `LICENSE` | Declined by Sego |
| README screenshots; "Copy bug report" button | Item 3 |
| Roof underside and lip; per-ground roof and trim colour; tree type by ground; height fog; three haze bands; stand shadow band; gradient under the roof lip; rim light on tower edges | Item 4 |
| Auto-profile roofed grounds; layered backdrop by city tower kind | Item 5 |
| Signature types for open grounds; about 10 hand-built grounds; detail behind the bowler's end; ridge banding; boats, birds, blimp | Item 6 |
| Replays with ball tracking and pitch map; worm and Manhattan; catch difficulty labels | Item 7 |
| Edge and wicket parity; Hard chase wickets; reward for perfect timing | Item 8 |
| Ambient occlusion | Item 9 |
| On-screen-size player sheet; `?toon`; animation follow-through; kit normal maps | Note under the item table |
| Scenario challenges, share links, daily seed, gamepad, minimal touch, save and resume, `?quick`, nets drills, mini-tournament, Realistic difficulty | Idea backlog |
| Rain delay with DLS; pitch footmarks, rough and dust | Idea backlog |
| Scorebug restyle, ball seam and dusk cue, night shadows, window and horizon glow, aviation lights, flags and bunting, ring road, car park and terrain ring, upper-tier crowd, darkening under stands, camera sway, shirt flutter, batter pressure meter | Idea backlog |
| `?poses` viewer; lazy-loaded venue data | Idea backlog |

## The reviews as sent
Copied from the session, word for word. Claims in them are the reviewers'; see above for what was checked. Two of them predate fixes made the same day (handoff split, "IPL" rename, licence).

## Review A: code, structure and process
I'll pull the repo and review it against your roadmap notes.

Still on it: I've cloned the repo (v8.11.0, ~15.5k lines in src, 59 test files) and read the handoff and roadmap docs. I'm now running the tests and build, then looking at the code structure (main.js is 3.9k lines) before I write up the review.

The repo is in good shape, and the main risk is that the structure hasn't kept up with the feature count. On v8.11.0, `npm test` passes all 499 tests in about 3.5 seconds and `npm run build` is clean. I didn't run the determinism tool, the headless autoplay, or any frame-rate checks, because those need a browser and a GPU.

**What's strong**
- Pure logic lives in `src/*.js` with tests, and the sim runs in fixed steps with a seeded RNG and an event log.
- Visual and audio randomness stays on `Math.random`, away from the sim.
- CI runs the tests before it deploys to Pages.
- Storage access is wrapped in `try`/`catch`, and a thrown error inside a tick can't stop the loop.
- The `V8OFF` switches let you A/B each change with the balance tool.
- There's no third-party art, and `ASSET_MANIFEST.md` says so.

**Risks**
- **`main.js` is a 3.9k-line monolith with no tests.** It has about 236 functions and about 116 top-level mutable variables. Your own notes trace several bugs to it: the bowl-first freeze, keepers facing the wrong way after a replay, and the stuck ball. The roadmap has no item to fix this.
- **CI doesn't run the integration checks.** Playwright is already a dev dependency and `tools/determinism.cjs` exists, but CI only runs unit tests and the build. Rendering and wiring regressions are caught by hand-play only.
- **The docs have bloated.** `HANDOFF.md` is 53 KB, `PROJECT_STATE.md` 90 KB and `CHANGELOG.md` 147 KB. The handoff's "current state" is layered paragraphs from v8.5 to v8.11, and it still says to expect 496 tests when there are 499. Every fresh context pays for that.
- **Test files are named by version.** Your notes record overwriting `v811.test.js` once by accident. Naming them by feature avoids that.
- **Smaller items:**
  - The High tier is still a copy of Standard.
  - The whole game ships as one 1.2 MB JS chunk (365 KB gzipped).
  - Several `V8OFF` flags will rot unless you prune them after hand-play.

**Roadmap changes I'd make**
1. Add a stabilisation step before the venue rollout:
   - Add a CI job that runs headless autoplay through the intro, plus the determinism check.
   - Trim `HANDOFF.md` to about 5 KB of current state and archive the rest.
   - Start splitting `main.js` along its natural seams: match flow, input, camera and HUD. The rollout is mostly data in `groundprofile.js`, so it doesn't have to wait for the split.
2. Put a performance budget behind the 53-ground rollout. The 60 fps result is a 3-ball sample on one pilot ground. `tools/hitprof.cjs` already records draw calls and triangles, so fail a batch if any ground goes over a threshold.
3. Pull a hand-play checkpoint forward. The ticker, crowd audio, nets hints, intro cards and the other v8.7 items were never hand-played, and Hard AI boundaries sit at 27–28% against your 15–20% target. Retuning is a numbers-only change the balance tool can measure.
4. Decide about the players before spending several sessions on stadiums. `PROJECT_STATE.md` itself says code-only work can't make the players look like a licensed TV game. Either time-box one spike on the "smaller heads, real helmets" idea, or accept that limit and say so in the roadmap.
5. Rename tests by feature as you touch them, and delete `V8OFF` flags once a feature is confirmed by hand.

## Review B: measurements, then five pasted reviews
Update: determinism check passes on my run (2-over match, seed 3651488471: the replay matches the original exactly, 6,287 ticks). I'm now running the balance tool on all three difficulties to test the boundary-share claim, then I'll write up the deeper review.

I ran the determinism and balance tools on top of the code review. They turned up a few things the first pass missed.

**Measured**
- Determinism passes on a 2-over Quick match: the replay is identical over 6,287 ticks.
- Balance, 20 five-over matches per difficulty with the random-aim test bowler:

| AI batting | Boundary share | Wickets |
| --- | --- | --- |
| Medium | 21.6% (24.7% chasing) | 58 |
| Hard | 25.9% (28.8% chasing) | 22 |

  - A Hard chase lost 4 wickets in 219 balls, so it is almost unlosable, even against a weak bowler.
  - AI batters edge on 0.5–2.3% of balls. The test bot edges on 4–8%. That gap is probably why slip catches rarely happen.
  - Caveat: the bowler is a bot, so these numbers are a guide, not a verdict.

**main.js: concrete problems**
- `tick()` is 301 lines, and `stepFielding`, `finishDelivery` and `physicsStep` are 100–170 lines each.
- There are 14 string states and about 140 scattered `state ===` checks, with no transition table. The bowl-first freeze was exactly this: `endIntro` forced `'runup'` and skipped pick and aim.
- Keys are hard-coded in the keydown handler. That blocks rebinding, a gamepad, and the v11 touch work.
- There is no `webglcontextlost` handler. A friend on a weak GPU or a tab that loses its context sees a black screen. That matters for your goal of sharing the game.

**Improvements, in order**
1. **State table.** Add a pure `states.js` with allowed transitions and enter/exit hooks. Tests can then assert that no illegal transition happens, which would have caught the freeze.
2. **Extract by seam, lowest risk first.** Do the HUD/DOM code (cards, ticker, lower-thirds and their timers) first, then camera rigs as a pure function of state, then an input action map, then match flow. Gate each step on `npm test` plus the determinism tool.
3. **CI smoke job.** Run `vite preview` and `tools/determinism.cjs` (2 overs, Quick and Broadcast) on Playwright's Chromium, which adds about 2 minutes. Add the balance tool as warnings only, since your rules say bots can't approve balance.
4. **Edge parity.** Aim for similar edge rates for AI and human batters, about 3–5%. Check why AI edges are so low on Hard.
5. **Hard chase wickets.** Make a steep chase cost wickets, e.g. higher intent raises the dismissal chance. I haven't read `tune.slog` closely, so check it first.
6. **Context loss.** Add a "WebGL unavailable" message and context-restore handling.
7. **Docs.** Split `HANDOFF.md` into a current-state file of about 150 lines plus an archive. Drop hand-typed test counts from the prose.
8. **Bundle, low priority.** Lazy-load the venue and skyline data to shrink the 1.2 MB chunk.


### Pasted review 1


Here are suggestions grouped by area, with my top picks at the end. They come from reading the docs and code, not from playing the game, so treat the feel-related ones as hypotheses.

Gameplay

Scenario challenges. Seeded, one-over scenarios like "12 off the last over", "defend 8", or "2 wickets left, 20 needed". The sim is deterministic, so these are cheap to build. They make short sessions and friendly competition possible.
A "Realistic" difficulty. Easy, Medium and Hard currently change AI strength. A mode that also turns off the landing marker and the radar would give you a skill ceiling that isn't just a stronger AI.
Rain delay with a simple DLS-style reset. Your notes say rain is drawn but there's no wet pitch, rain sound or delay. A shortened chase with a revised target is the most dramatic thing a weather system can add.
A mini-tournament. Four teams, a group stage and a knockout, saved in localStorage, using the teams and records you already have. It's a much smaller step than the full v10 career mode.
Nets drills. Targets such as "hit three boundaries to the leg side" or "land six yorkers". The nets already exist, so this is mostly rules and scoring.

Graphics

Try a deliberate stylised look. Code-made realism has a ceiling, and your own notes say so. An inverted-hull outline pass with bolder colour grading (a ?toon A/B like ?flat) is cheap on an M2. It often reads better than almost-realistic figures.
Reuse the DRS tracking as a delivery replay. You already have ball tracking, so showing the ball's path and the pitch map after every wicket or boundary replay would look very TV-like for little new code.
Fake ambient occlusion. Blob contact shadows under players and baked darkening under the stands add depth for almost nothing.
Roll out grounds by recognisability. Do the eight or ten most iconic grounds first, rather than all 53 evenly. Players will notice those first.
A scorebug restyle. Your notes say you kept the current HUD. It's now the part that looks least like the rest of the game.

Features

Gamepad support. The Gamepad API is simple. The game is built around one-button timing plus direction keys, which suits a controller.
A minimal touch mode before v11. A tap to swing, a swipe to aim, and the one-press bowling meter might be enough for phones. It would let friends play, which is your sharing goal, and it could be far less work than the full iOS track.
Save and resume. You already log every input and replay it exactly. A saved match could be the log plus a fast-forward headless replay, which would be nearly free.
Share links. A "copy result" button and ?seed= challenge links ("beat my 42 off 18 on this seed"). A daily seed would give people a reason to come back.
"Copy bug report". One button that copies the version, the seed and the event log. When a friend reports a freeze, you can replay it exactly.

Other

Add a LICENSE file. I didn't see one in the repo. Without it, the code is all-rights-reserved by default, even though the repo is public.
Rename "IPL" before sharing widely. It's a trademark. "T20 League" avoids the question, and the fictional franchise names are already safe.
Put a GIF or screenshots at the top of the README. Friends decide in seconds whether to try it.
Make the first minute of play quick. A ?quick link that starts a 1-over match with no menus.

My top five: scenario challenges, share links with the bug-report button, the ?toon experiment, gamepad plus minimal touch, and rain delay with DLS.



### Pasted review 2


I've split these into gameplay and graphics, ordered by payoff for the effort. I haven't hand-played the game, so the feel-related ones are hypotheses.

Gameplay

Reward skill, not only a stronger AI. In src/timing.js, difficulty is mostly the hit window (accept 2.6 on Easy, 1.6 on Hard) plus AI strength. Make a perfect hit pay disproportionately well, with more precise gap placement and more power. Then a good player beats Hard through timing and not through the AI being weaker.
Fix the dismissal balance. Hard AI batters edge on under 1% of balls and a Hard chase barely loses wickets. When you bowl, the only way to take a wicket is to wait for a mistimed hit. Make aggression carry a real risk, and aim for similar edge rates for AI and human batters.
Show the bowler the payoff. There's already a pressure model and a win-probability line. Add a visible "batter under pressure" cue, such as a frustration meter on the batter card, so a good dot-ball run feels like it is building towards something.
Tag catch difficulty. Label each chance "Straightforward", "Hard" or "Spectacular" on the replay and in the ticker. Drops then feel fair when they happen, and an easy catch missed reads as a mistake.
Add a worm and Manhattan chart. These are the TV staples for match story, and the event log already has all the data. Put them next to the wagon wheel on the result card.
Rain delay with a shortened chase adds the most drama, since a chase target changes mid-game.

Graphics

Judge players at on-screen size first. In the Broadcast long-lens shot a player is only a few dozen pixels tall. Render a contact sheet at that real size before spending effort on meshes. At that scale shading, colour blocking and motion matter more than geometry, which may be why the authored-model test wasn't a big jump.
Animation is the real "90s arcade" tell. Add secondary motion: follow-through, overshoot, anticipation, and shirt flutter. A ?poses viewer that scrubs each pose against the ball path would help line shots up with contact.
Give the kit cloth detail. Use canvas-generated normal maps for fabric (you already do this for turf), plus a faint rim light on faces and kit.
Make the ball readable. It is drawn about 1.25× real size with a single seam ring. Rotate the seam to show swing and spin, and add a brighter ball cue at dusk and night. That helps gameplay as well as looks.
Cross-shadows at night. Night shadows come only from a dim overhead light. Cheap projected blob shadows from each floodlight tower, as instanced flat meshes, would give the classic multi-shadow look at low cost.
Spend stadium detail where the cameras look. Put it on the stands and sightscreens behind the bowler's end and keep everything else low-poly or instanced. That also helps the 60 fps budget.
Show the pitch ageing. Add footmarks, rough outside off, and dust on dry pitches when the ball bounces. It also tells the player when spin is coming.
Quick experiment: a ?toon outline pass as an A/B switch next to ?flat. It's cheap to try, and if the generated players still don't look right, it might read better than more realism.

My picks: edge and wicket parity first, then the skill reward curve, the on-screen-size contact sheet, the rotating seam and ball cue, and kit cloth normal maps.



### Pasted review 3


You can upgrade most of the 55 grounds by rule instead of by hand. The two pilots carry hand-authored extras, so I'd leave those alone.

What I scanned

33 grounds are tiered stadiums (steep, bowl or classic seating, with a roof). 22 are open or low grounds with banks, hills or trees.
Only 39 of the 55 have a distinct feature id, and 45 landmark types cover 123 uses (palms 12 times, sea-strip 11).
The pilot's profile object drives four things: the two-tier bowl, the roof, the signature building, and the layered backdrop.



### Pasted review 4


Prototype I built outside your repo

Tiered grounds (33): about 25 lines in groundprofile.js derive a profile from each venue's existing data. Capacity sets the stand count, roof sets the style, the feature colours the stands, and a hash of the id varies the angles. Melbourne, Manchester, Mumbai and Dubai went from a single ring to two tiers with stairways and gaps. Geometry count rose by about 20–35 objects (about 5–8%).
Open grounds (22): I gave them no concrete bowl, only the layered backdrop. At first that buried them in generic skyscrapers, because the far-slab and low-town layers are fixed for every city. Making those layers follow the city's tower kind (lowrise gets none) brought back the mountains, castle and volcano and added a tree ring.

Plan, cheapest first

Auto-profile the 33 tiered grounds (about 0.5 day). Then hand-tune only the ones that look wrong.
Make the backdrop follow skyline.towers.kind and turn it on for all grounds (about 0.25 day). It's about 6 lines and fixes the open grounds.
Fix the tree ring. Galle's fort wall and Durham's castle are partly hidden because the trees are too tall and dense. Palms for tropical grounds, pines for alpine, and none for desert or seafront would also stop every open ground looking the same.
Make the pilots' extras data too. Add sig types such as fort-gate, cathedral-spire, mountain-pavilion and grass-bank-marquee for the open grounds. Do one batch of about 8 and check each batch with the L overlay.
Spend hand-built detail on about 10 recognisable grounds. Good candidates are Melbourne, Sydney, Mumbai, Ahmedabad, Galle, Durham and Dharamsala.



### Pasted review 5


London reads well because it stacks about nine layers: foreground, stands, the red-brick pavilion, near trees and low town, mid towers, landmarks, far slabs and two cloud heights. I re-rendered it to check, and the next gains are mostly in how those layers separate, not in adding more of them.

Atmospheric depth (cheapest, biggest)

Bake height fog into the towers. The towers already use vertex colours. Fade each building's lowest quarter toward the haze colour so tower bases dissolve into the horizon. It's a few lines in the tint function and works everywhere the layered backdrop does.
Compress distant tower values harder. In the still, the far towers on the right are almost as dark and saturated as the near ones. Three bands (near darker and warmer, mid neutral, far pale blue) would pull the layers apart.
Ridge banding for the open grounds. This is the open-ground equivalent of London's layered city. Instead of one row of cones, use three ridges with different haze: dark green, mid blue-grey and pale. It would help Dharamsala, Queenstown, Cape Town, Christchurch, Hobart and Sylhet most.

Light and shadow

A shadow band from the stands. At dusk or low sun, a soft dark gradient across the far side of the outfield, aligned to the sun, grounds the stadium and adds a lot of depth. It's a single textured ring segment.
Rim light on tower edges facing the sun, and a faint dark gradient under the roof lip.
Night spill. Warm light leaking from the stand gaps and stairways, orange window glow in the low town versus cool far windows, and a soft glow dome over the city on the horizon.

Things that move at different speeds

Birds, a distant aircraft or blimp, and boats on the sea and river strips. They cross at different depths, which sells parallax. Boats suit Galle, Colombo, Perth and Brisbane. I didn't find any of these in the code. Clouds already drift.
A pavilion flag and bunting along the roof edge. Only crowd flags exist right now.
A tiny sway on the Broadcast camera. It adds subtle parallax between the layers.
Blinking red aviation lights on the tallest towers at dusk and night.

Space beyond the stands

A ring road with moving cars, a car park and a dark terrain ring. I found no outer ground in stadium.js, so towers can look like they float. Instanced cars are cheap.
Tiered crowd density and tint. Make the upper tier slightly sparser and in shade.

My top four: height fog in the tower vertex colours, ridge banding for open grounds, the stand shadow band, and distant birds and boats. They cost little, apply to many grounds, and don't touch the sim.



### Pasted review 6


What I tried

Height fog and far-tower lift (about 15 lines in backdrop.js). Each building's lowest 30% fades toward the haze colour, more so with distance. Far buildings also get brighter vertex colours so their dark window tile stops reading as dark as the near ones.
On London it's a small but visible improvement. Tower bases soften, and far towers separate a little from near ones, in both day and dusk.
On Melbourne the big change comes from the earlier auto-profile and layered backdrop. This step only adds a little on top.
Stand shadow band (about 35 lines in stadium.js). It's a soft dark gradient on the outfield next to the stands on the sun's side. Its length follows the sun's height and it fades at night.
At my first alpha (0.34) it was invisible in every shot.
At 0.8 it shows as a dark strip along the rope in day shots, and it's attached for comparison. It still needs tuning, and I haven't checked it at dusk or in overcast.

What I found while looking

The roof fascia and underside are near-black navy in London. That is already on your open list as the dark roof underside. A mid-grey-blue with a lighter lip would lift the whole stand silhouette for almost no cost.
The open-ground tree ring looks like lollipops. Palms for tropical grounds, pines for alpine ones, and none for desert or seafront would stop every open ground looking the same.
Stands on different grounds still share one dark roof look. Varying trim and roof colour per venue is a one-line change in the auto-profile.

Cheapest polish order

Roof underside colour and a lighter lip.
Tree type by palette.
Height fog and far lift.
Shadow band, once you've tuned it by eye.

Caveats

The sun-side camera I used only shows the band on the stands facing the sun.
I rendered 5 grounds, only in daytime and dusk, and the patch is untested beyond those renders. It's a prototype, not release-ready code.
I didn't measure frame rate.
