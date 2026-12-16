// v8.7, pure: the commentary ticker. Turns a ball's result into one line of text (no voice).
// Nothing here touches the sim, a random number or the clock: the wording varies by a seed the caller passes (the ball number), so it is stable.

export const COMMENTARY_SETTINGS = ['on', 'off'];
export const normalizeCommentary = (v) => (v === 'off' ? 'off' : 'on');
export const COMMENTARY_LABEL = { on: 'On', off: 'Off' };

const pick = (arr, seed) => arr[Math.abs(Math.trunc(seed || 0)) % arr.length];

const FOUR = [
  '{b} finds the gap: FOUR.', 'FOUR! {b} times it sweetly.', '{b} pierces the field for four.', 'Four more: {b} sends it racing to the rope.',
];
const SIX = [
  'SIX! {b} sends it into the stands.', '{b} goes big: SIX!', 'Maximum! {b} clears the rope.', 'That is out of here: {b} hits it for six.',
];
const OUT = {
  bowled: ['{b} is bowled by {w}!', 'Timber! {w} rattles the stumps and {b} has to go.'],
  caught: ['{b} is caught off {w}.', 'Taken! {b} holes out to {w}.'],
  'caught behind': ['{b} edges it and the keeper takes it: {w} strikes.'],
  lbw: ['{b} is lbw to {w}.', 'Plumb in front: {b} falls to {w}.'],
  stumped: ['{b} is stumped: out of his crease against {w}.'],
  'run out': ['{b} is run out!'],
  'hit wicket': ['{b} is out hit wicket!'],
};
const OUT_DEFAULT = ['{b} is out, {w} gets the wicket.'];

const fill = (s, v) => s.replace(/\{(\w)\}/g, (_, k) => v[k] || '');

/**
 * The line for one delivery, or '' when it is not worth one (dots and singles stay quiet).
 * { runs, wicket, how, extra, saved, batter, bowler, seed, milestone (50|100|...), bowlMilestone (3|5), hatTrick, score: {runs, wickets} }
 */
export function ballLine(e) {
  const v = { b: e.batter || 'The batter', w: e.bowler || 'the bowler' };
  const s = e.seed || 0;
  let parts = [];
  if (e.hatTrick) return `HAT-TRICK for ${v.w}!`;
  if (e.wicket) {
    parts.push(fill(pick(OUT[e.how] || OUT_DEFAULT, s), v));
    if (e.score) parts.push(`${e.score.runs}/${e.score.wickets}.`);
    if (e.bowlMilestone) parts.push(e.bowlMilestone >= 5 ? `${v.w} has five!` : `${v.w} has three.`);
    return parts.join(' ');
  }
  if (e.saved) return `${v.b} would have been out, but it is a ${e.noBall ? 'no ball' : 'free hit'}.`;
  const bat = !e.extra || e.extra === 'noball' ? e.runs : 0;
  if (e.milestone) return `${v.b} reaches ${e.milestone === 50 ? 'a fifty' : e.milestone === 100 ? 'a hundred' : `${e.milestone}`}!`;
  if (e.extra === 'noball') return bat >= 4 ? `No ball, and ${v.b} hits it for ${bat}!` : 'No ball: a free hit is next.';
  if (!e.extra && e.runs >= 6) return fill(pick(SIX, s), v);
  if (!e.extra && e.runs >= 4) return fill(pick(FOUR, s), v);
  return '';
}

/** The line for a finished over: runs and wickets in it, the score, and the chase if there is one. */
export function overLine({ over, runs, wickets, maiden, score, need = 0, balls = 0 }) {
  let t = maiden ? `Maiden over (${over}).` : `Over ${over}: ${runs} run${runs === 1 ? '' : 's'}${wickets ? `, ${wickets} wicket${wickets > 1 ? 's' : ''}` : ''}.`;
  if (score) t += ` ${score.runs}/${score.wickets}.`;
  if (need > 0 && balls > 0) t += ` Need ${need} from ${balls}.`;
  return t;
}
