// v8.6, pure: the first-run how-to-play cards. Short step cards shown once per role (batting, bowling) at the start of your
// first real match, never in the nets, a replay or a headless run. Pure data and small helpers so it can be unit tested;
// main.js owns the overlay. The cards freeze the sim while open and their keys are not logged, so replays are unaffected.

export const TUTORIAL_KEY = 'cricket-tutorial';

/** Each step: { title, body (HTML, may use <kbd>) }. */
export const TUTORIAL = {
  bat: [
    { title: 'You are batting', body: 'The bowler runs in and the ball comes down the pitch. You only decide <b>when</b> to swing and <b>where</b> to aim. Running between the wickets is automatic.' },
    { title: 'Time the swing', body: 'Press <kbd>Space</kbd> (or click) as the white dot reaches the <b>green zone</b> on the timing bar. Gold is perfect. Too early or too late and you mistime it, or miss.' },
    { title: 'Pick a direction', body: 'Hold <kbd>A</kbd> for the leg side or <kbd>D</kbd> for the off side before you swing; no key is straight. <kbd>W</kbd> lofts the shot (bigger, riskier) and <kbd>S</kbd> defends. You choose the direction and the ball decides the shot.' },
    { title: 'Stance and stepping out', body: '<kbd>Q</kbd> / <kbd>E</kbd> change stance: Defend, Balanced or Attack. <kbd>Shift</kbd> steps out to the pitch of the ball for power, but risks a stumping. <kbd>F</kbd> shows the field radar, so you can aim at a gap.' },
    { title: 'Handy keys', body: '<kbd>H</kbd> shows every control, <kbd>P</kbd> pauses, <kbd>R</kbd> replays the last ball between balls, <kbd>C</kbd> switches camera. Try the <b>Nets</b> on the home screen to practise a shot with no score.' },
  ],
  bowl: [
    { title: 'You are bowling', body: 'You choose who bowls each over, then where to bowl, then release. The AI sets the field unless you change it.' },
    { title: 'Pick a bowler', body: 'Press <kbd>1</kbd>-<kbd>5</kbd> (or click) to choose a bowler, then <kbd>Space</kbd>. The best-rated one is pre-selected. Nobody bowls two overs in a row, and each bowler has an over limit.' },
    { title: 'Aim the ball', body: '<kbd>A</kbd> / <kbd>D</kbd> set the line (leg, middle, off) and <kbd>W</kbd> / <kbd>S</kbd> the length (shorter, fuller). <kbd>Q</kbd> / <kbd>E</kbd> set the pace. <kbd>Z</kbd> / <kbd>X</kbd> pick a variation and how much it does; trying more costs accuracy.' },
    { title: 'Release', body: 'Press <kbd>Space</kbd> (or click) as the marker reaches the <b>gold zone</b> for the most accurate ball. Releasing too late can overstep: a no-ball and a free hit. <kbd>F</kbd> changes the field.' },
    { title: 'Handy keys', body: '<kbd>H</kbd> shows every control, <kbd>P</kbd> pauses, <kbd>R</kbd> replays the last ball between balls. After a close lbw or an edge you may get a chance to ask for a <b>review</b> with <kbd>R</kbd>.' },
  ],
};

export const normalizeRole = (r) => (r === 'bowl' ? 'bowl' : 'bat');

/** Which roles have been seen, from the stored value (anything unreadable counts as nothing seen). */
export function parseSeen(raw) {
  try { const v = JSON.parse(raw || 'null') || {}; return { bat: v.bat === true, bowl: v.bowl === true }; } catch { return { bat: false, bowl: false }; }
}

/** True when the cards for `role` should open now. `ctx`: { practice, replaying, headless, off, userBatting, state } plus `seen` from parseSeen. */
export function tutorialDue(ctx) {
  if (ctx.practice || ctx.replaying || ctx.headless || ctx.off) return null;
  const role = ctx.userBatting ? 'bat' : 'bowl';
  const startOfBall = ctx.userBatting ? ctx.state === 'runup' : (ctx.state === 'pick' || ctx.state === 'aim');
  return startOfBall && !ctx.seen[role] ? role : null;
}

/** Step index after a key, or -1 to close. Right, Space and Enter go on; left goes back; Escape (or S) skips. */
export function stepAfter(key, i, n) {
  const k = String(key).toLowerCase();
  if (k === 'escape') return -1;
  if (k === ' ' || k === 'spacebar' || k === 'enter' || k === 'arrowright') return i + 1 >= n ? -1 : i + 1;
  if (k === 'arrowleft' || k === 'backspace') return Math.max(0, i - 1);
  return i;
}
