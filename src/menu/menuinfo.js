// v8.2, pure: the text and numbers the match-setup screen shows to explain the game's depth: what a ground and the weather do to
// the ball, who the key players and bowlers are, what each option changes, and a few tips. No DOM and no randomness.
import { conditionMuls, pct } from '../ball/conditions.js';
import { bowlerGifts, giftText } from '../bowling/bowling.js';
import { venueById } from '../stadium/venues.js';
import { WEATHER } from '../weather/weather.js';
import { isLeft } from '../players/hand.js';

const LABEL = { swing: 'Swing', seam: 'Seam', turn: 'Turn', bounce: 'Bounce', pace: 'Pace' };
const GAUGE_KEYS = ['swing', 'seam', 'turn', 'bounce', 'pace'];

/**
 * What the ground and the weather do to the ball. { random, gauges: [{ key, label, pct, fill }], line, weatherLine }.
 * `fill` is 0..1 across the allowed range (-20% to +20%), so 0.5 is neutral.
 */
export function groundReport(venueId, weatherId = 'clear') {
  const v = venueById(venueId);
  const w = WEATHER[weatherId] || WEATHER.clear;
  if (!v || !v.conditions) {
    return { random: true, gauges: [], line: 'A different ground each match, so the conditions are a surprise.', weatherLine: w.id === 'clear' ? '' : WEATHER_LINE[w.id] || '' };
  }
  const m = conditionMuls(v, weatherId);
  const gauges = GAUGE_KEYS.map((k) => ({ key: k, label: LABEL[k], pct: pct(m[k]), fill: Math.max(0, Math.min(1, (m[k] - 0.8) / 0.4)) }));
  const helps = gauges.filter((g) => g.key !== 'pace' && g.pct >= 6).map((g) => g.label.toLowerCase());
  const hurts = gauges.filter((g) => g.key !== 'pace' && g.pct <= -6).map((g) => g.label.toLowerCase());
  const bounce = gauges.find((g) => g.key === 'bounce');
  const parts = [];
  if (helps.length) parts.push(`Helps ${list(helps)}`);
  if (hurts.length) parts.push(`${cap(list(hurts))} held back`);
  if (bounce && bounce.pct >= 6 && !helps.includes('bounce')) parts.push('bouncy');
  return { random: false, gauges, line: parts.length ? parts.join('; ') + '.' : 'A balanced pitch: nothing strongly helps one side.', weatherLine: w.id === 'clear' ? '' : WEATHER_LINE[w.id] || '' };
}
const WEATHER_LINE = {
  overcast: 'Overcast: the ball swings more.',
  'light-rain': 'Light rain: seam and swing help, spin and pace are slower, and the bounce is lower.',
  fog: 'Fog: more swing, slightly slower off the pitch.',
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (a) => (a.length < 3 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

/** Key players and the bowling attack of a roster (from makeRoster): { bestBat, power, keeper, attack: [...], mix, line }. */
export function squadReport(roster) {
  if (!roster || !roster.players) return null;
  const by = (f) => roster.players.reduce((a, b) => (f(b) > f(a) ? b : a), roster.players[0]);
  const bestBat = by((p) => p.bat), power = by((p) => p.power);
  const keeper = roster.players.find((p) => p.role === 'keeper') || null;
  const attack = (roster.attack || []).map((p) => ({ short: p.short, type: p.type, bowl: p.bowl, gift: giftText(bowlerGifts(p)) }));
  const mix = { pace: attack.filter((a) => a.type === 'pace').length, spin: attack.filter((a) => a.type === 'spin').length };
  const star = attack[0];
  const line = `${mix.pace} pace and ${mix.spin} spin` + (star ? `. Best: ${star.short}${star.gift ? ` (${star.gift.toLowerCase()})` : ''}.` : '.');
  const lefties = roster.players.filter(isLeft).map((p) => p.short);
  return { bestBat, power, keeper, attack, mix, line, lefties };
}

// What each option changes, in a short line (shown under the option).
export const OPTION_HELP = {
  overs: { 2: 'A quick burst: every ball counts.', 5: 'The standard match.', 10: 'A proper contest: bowler changes, the field and the powerplay all matter.', 20: 'A full T20: four overs a bowler, a six-over powerplay, and the light can change as it goes.' },
  fade: { off: 'The light stays as chosen for the whole match.', on: 'The light moves from {from} as the match goes on (by the share of balls bowled).' },
  difficulty: {
    easy: 'A wide timing window and a forgiving bowling meter. The AI field does not adapt to you.',
    medium: 'A fair timing window. The AI field adapts a little to where you score.',
    hard: 'A tight timing window, sharper bowling, and a field that adapts to where you score.',
  },
  pace: {
    quick: 'About 2 seconds between balls and no pause before the run-up.',
    normal: 'Time to watch the field after a hit, the bowler at his mark, longer pauses for wickets and big hits.',
    relaxed: 'Longer breaks and pauses, more room to take it in.',
    broadcast: 'The full TV rhythm: the slowest pace, with the longest build-up and breaks.',
  },
  drs: {
    on: 'Each side gets one review per innings. An umpire can be wrong: ask for a review of an lbw or an edge (R on a keyboard, the Review button on a phone). It is lost if the call stands; umpire\'s call keeps it.',
    off: 'The umpire\'s decision is final.',
  },
  gfx: {
    on: 'TV cards between balls: new batter and bowler, wickets, fifties and hundreds, three and five wicket hauls, hat-tricks, and a projected total.',
    off: 'A clean screen: only the score, the banners and the stand strips.',
  },
  commentary: {
    on: 'A line of text under the scorebug for the big moments: wickets, fours and sixes, fifties and hundreds, and a summary after each over. No voice.',
    off: 'No ticker line.',
  },
  wear: {
    off: 'The pitch plays the same from the first ball to the last.',
    on: 'The pitch wears as balls are bowled on it: more turn, less bounce, and the odd uneven one.',
  },
  marker: { on: 'Shows where the ball will bounce, and your target, spread and pitch map when you bowl.', off: 'No markers on the pitch: read the ball yourself.' },
  camera: { classic: 'Behind the batter. The view the timing window is tuned for.', broadcast: 'The TV view from behind the bowler, with cuts after a hit. The timing window is a little wider.' },
  time: { day: 'Sets the light. Each ground suggests its own time of day.', dusk: 'Warm light, long shadows.', night: 'Floodlights.' },
};
export function weatherHelp(id) {
  const w = WEATHER[id];
  if (!w || !w.effects) return 'Clear skies: nothing changes the ball.';
  const e = w.effects, bits = [];
  for (const [k, label] of [['swing', 'swing'], ['seam', 'seam'], ['turn', 'turn'], ['bounce', 'bounce'], ['pace', 'pace off the pitch']]) {
    if (e[k]) bits.push(`${label} ${e[k] > 0 ? '+' : '-'}${Math.round(Math.abs(e[k]) * 100)}%`);
  }
  return `${w.label}: ${bits.join(', ')}.`;
}

export const TIPS = [
  'Match your footwork to the length: step forward to full balls, back to short ones. A bad fit costs you edges and power.',
  'A bowler can set a batter up: a short ball then a full one, or a slower ball after pace. Look at the Set-up indicator.',
  'Overcast skies and some grounds swing the ball more. A big away swing bowled short gets punished.',
  'Spinners turn more on dusty, slow pitches. Flight the ball up, then drop it short.',
  'Mistimed shots look and fly differently: too early lunges, too late is jammed, a top edge goes up and back.',
  'Pace bowlers have a specialty (yorker, bouncer, slower ball, late movement). Use it when it counts.',
  'The keeper stands up to spin and medium pace, which makes a stumping possible. Against quicks he stands back.',
  'Close fielders and the keeper take edges. Slips come in when the keeper stands up.',
  'In the last overs the AI sets boundary riders. Look for the gaps behind square.',
  'A long throw is less accurate and a diving fielder is off balance: a risky second run can pay off.',
];
export const tipAt = (i) => TIPS[((Number.isFinite(i) ? Math.floor(i) : 0) % TIPS.length + TIPS.length) % TIPS.length];
