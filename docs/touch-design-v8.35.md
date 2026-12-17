# Touch design spike (v8.35)

Status: design only. No code, no sim change, all 15 fingerprints stay as they are. v8.36 builds it.
Layouts: [touch-layouts-v8.35.html](touch-layouts-v8.35.html) (open in a browser; frames are drawn at the real sizes).

## Decisions this rests on

- Phones play **Casual** only: tap to swing, swipe to aim, the game picks the shot, timing sets quality.
- **Landscape only** during a match (844x390 is the target). Held upright (390x844) a match shows the existing rotate card; menus, toss, results and the nets pick work upright.
- A Low graphics start tier on phones (already in v8.34).
- Touch must go through the **same action path as the keyboard** (`src/core/input.js`, the `startSwing` / `aimStep` / release functions), so the sim cannot tell a thumb from a key, and the Broadcast-camera mirror (`heldKeyOf`, `lineStep` with `mirrored`) applies to touch for free.

## 1. Batting gestures

`startSwing(p)` already takes four flags: `aim` (-1, 0, +1, screen-relative), `loft`, `defend`, `advance`. `classifyShot` then picks the shot from those flags and the ball (line, height, length, spin). So Casual needs a gesture-to-flags step, not a new shot model.

| Gesture | Flags | Notes |
|---|---|---|
| Tap anywhere on the pitch view | `aim 0` | Game decides: a wide ball outside off is cut or driven, a ball on the pads is flicked, a straight ball is driven or punched (all in `classifyShot` today). |
| Swipe right | `aim +1` | Same as holding D. Off side for a right-hander; `batSgn` handles left-handers. |
| Swipe left | `aim -1` | Same as holding A. |
| Long swipe (any direction past 90 px) | adds `loft` | Same as holding W. Suggested answer: swipe length is loft only because loft is the one thing the game cannot guess. Drop it if hand-play says it is confusing. |
| Hold the **Defend** button (bottom left) and tap | `defend` | Same as S. A held button, not a gesture, so a defend cannot happen by accident. |
| Advance (shift) | not in Casual | Spin balls: the game steps out when the ball is flighted and the batter is set. v8.36 may need a small rule here; flagged, not designed. |

**Swipe recognition.** Dead zone 24 px. A pointer that leaves the dead zone commits the swing at once with the direction so far. A pointer that stays inside commits as a tap on release, or after 70 ms of hold, whichever comes first. So a tap swings on lift (a tap is short), and a swipe swings as soon as it is recognised.

**Timing cost, stated honestly.** A keyboard swing is judged at the press. A swipe is judged at the recognition instant, up to about 70 ms later. At 28 m/s that is about 2 m of ball travel, which is not small. v8.36 must measure it with the existing `lat.mark('swing')` and decide whether to back-date the judged instant to touch-down. Back-dating is a sim-timing change, so it is **not** part of v8.35. Recommendation: do not back-date at first; log both times (below) and decide from phone playtests.

## 2. How the game picks the shot

A new pure module, `src/batting/touchshot.js` (v8.36), with a table and unit tests:

```
touchFlags({ gesture, dx, dy, ballX, ballY, pitchLen, spin }) -> { aim, loft, defend, advance }
```

- Input: the recognised gesture (`tap`, `swipeL`, `swipeR`, each optionally `long`, optionally `defend`) and the ball as `predictArrival()` already gives it.
- Output: the four flags only. `classifyShot` still chooses the shot, so no shot logic is duplicated and the keyboard path is untouched.
- Table rows (to unit-test): tap on each line (wide off, off, straight, leg, pads) x length (full, good, short) gives the flags; swipe sides override `aim`; `long` sets `loft`; `defend` wins over everything (as in `classifyShot`).
- Casual assist (open, small): a tap with `aim 0` on a ball well outside off could set `aim +1` so it is driven rather than left to chance. Only add it if hand-play shows taps going wrong. It is one table row.
- Quality comes from timing alone: the existing `assistOf(difficulty)` window and `forgiveT`. Casual may use the Easy window by default on phones; decide in v8.36 from playtests.

## 3. Bowling controls at 844x390

Today the keyboard sets line (A/D), length (W/S), pace (Q/E), spin kind (Z) and amount (X), the field (F), and releases with Space or a click. Casual phone bowling is simplified:

- **Pitch strip** (right of centre): a small vertical picture of the pitch. One tap sets line (across) and length (up and down) together; a drag fine-tunes. The tap snaps to the nearest existing `aimStep` steps, so the sim sees the same values a keyboard would give.
- **One pace button**: cycles slow / medium / fast (the Q/E `stepDown`/`stepUp`). When the bowler is a spinner the same button area shows one **Spin** button cycling Stock / Arm ball / Wrong'un; amount stays at "Some".
- **One Release button** (bottom right, the biggest target): a tap releases (Space). Releasing is the timing moment for the bowler, so it must be a plain tap with no recognition delay.
- A pace bowler's delivery type (`aimStep('ball')`, the Z key: bouncer and so on) stays at the stock ball in Casual; add a button only if playtesters ask.
- Field setting is hidden in Casual; the game keeps its default field. Revisit if people ask.
- Tapping the pitch view itself while bowling does nothing (so a stray tap cannot release).

## 4. What to log

Every touch input is recorded, as one new entry in `INPUT_KINDS` in `src/core/eventlog.js` (the list that now holds `kd`, `ku`, `pd`, `ck`, `cam`):

```
'tch'   value: [type, x, y, dx, dy, ms]
type:   down | up | tap | swipe | strip | btn
```

- `down` and `up` are raw: every finger contact, with position, and on `up` the total movement and duration. They are for analysis only; replay ignores them.
- `tap`, `swipe`, `strip` and `btn` are the recognised, committed gestures. Replay executes these and nothing else, through the same functions as the keyboard.
- `swipe` carries both times: the touch-down tick (the entry before it) and its own tick (recognition). That is what lets us judge the back-dating question from real data.
- The bug report (`H`, Copy bug report) already lists the keys pressed; v8.36 adds a count and the last few touch entries.
- Check `MAX_INPUTS` in `eventlog.js`: raw down and up roughly doubles entries per ball. Raise the cap or sample `up` if a match can truncate.
- Additive: the keyboard-only fingerprints cannot change because no touch kind appears in them.

## 5. Layouts

See the HTML file. Common rules, from the v8.34 phone pass:

- Safe areas: keep controls out of the notch and home-bar zones (about 48 px at the sides in landscape on an iPhone, 21 px at the bottom). The canvas fills the screen; only controls respect the inset.
- Touch targets at least 44 x 44 px; Release and Defend about 72 px.
- **Thumb zones** in landscape: left thumb = Defend (bottom left), pace and spin buttons above it when bowling; right thumb = Release (bottom right), pitch strip beside it. Batting: the whole middle is the swipe surface, so nothing sits there.
- Hide the keyboard-only chrome on touch: `H Controls` hint, the Sim bar's key caps, the live `kbd` labels. Keep Menu and Sound.
- One-time coach text on the first ball ("Tap to swing. Swipe to aim."), then never again (stored like the other first-run flags).

**The 390px-high leftovers** (from v8.34) are design inputs here, and the layout answers each:
1. Transient broadcast cards (innings title, "New batter") overlap the scoreboard: show them **below** the scoreboard strip (top 56 px reserved) and one at a time.
2. The live wagon card sits over the result card: show the wagon wheel as a **tab inside** the result card, not a second floating card.
3. The result card and nets panel scroll: split into two pages (Summary | Scorecard / Wagon) with a swipe or tab, so each fits 390 px.

**Portrait (390x844)**: menus, toss, results, nets pick. A match shows the rotate card. Single column, bottom-aligned primary buttons within thumb reach.

## 6. Open points for v8.36 (not decided here)

- Back-date the judged swing instant to touch-down? (Section 1; decide from logged data.)
- Easy timing window by default on phones?
- Left-handed thumb layout (mirror Defend and Release)?
- Advance for spin balls in Casual.
- Whether loft-by-long-swipe survives a playtest.
- A haptic tick on contact (`navigator.vibrate` does not exist on iOS Safari, so likely none).

## 7. What v8.36 builds, in order

1. `src/batting/touchshot.js` and its unit tests (pure).
2. Gesture recogniser (pure: pointer samples to gesture), unit-tested with recorded swipes.
3. `tch` in `INPUT_KINDS`, logging, replay of committed gestures, a test that a replayed touch match matches the live one.
4. Touch layer: Defend, pace, spin, Release, pitch strip, coach text; hide keyboard chrome.
5. Layout fixes from section 5 for the three 390px leftovers.
6. Phone pass (`tools/mobile.cjs`) extended to tap and swipe; then Sego's hand-play on an iPhone.

## v8.36 as built (changes from this design)

- **Loft is an upward swipe**, not a swipe past 90 px: a swipe commits at the 24 px dead zone, so its length is not known in time. Up (30 degrees or more above horizontal) lofts; up and sideways is a lofted shot to that side.
- **Tap on the pads** drives (`classifyShot` flicks only with the leg-side aim); swipe left to flick. `TAP_ASSIST` in `touchshot.js` is the one-row fix, off.
- **Batting cue hidden on phones** (the ball marker is the cue); the bowling panel keeps only its release meter, placed left of the strip.
- **Phone zoom** (`PHONE_ZOOM`, `?pzoom=`): a tighter picture on phones, added after hand-play said the players looked small. Landscape stays; portrait was considered and rejected (the fixed 72 degree horizontal view would make players about half the size).
- Not built: Advance, left-handed layout, Easy window default, back-dating, and the three 390 px layout fixes of section 5.
