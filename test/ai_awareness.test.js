// v7.9 AI intelligence: gap awareness, batter styles, match awareness, run choice, strategic AI captain.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  batterStyle, batterProfile, STYLES, NEUTRAL_PROFILE, gapValues, aimPrior, chooseAim, matchIntentAdjust, runRisk, runChoice,
  AiCaptain, AWARENESS, awarenessOf, GAP_K,
} from '../src/ai/ai.js';
import { aiShotPlan, aiIntent, aiRunRisk } from '../src/match/match.js';
import { resolveRunning, fieldSetting } from '../src/fielding/fielding.js';
import { PressureTracker } from '../src/match/pressure.js';
import { mulberry32 } from '../src/core/rng.js';
import { TEAMS, makeRoster } from '../src/players/teams.js';

const sit = (o = {}) => ({ chasing: false, target: null, runs: 40, wickets: 2, legalBalls: 30, maxBalls: 120, maxWickets: 10, ballsPerOver: 6, ...o });
const DIFFS = ['easy', 'medium', 'hard'];

// ---------------------------------------------------------------- styles
test('batterStyle is deterministic and follows the ratings', () => {
  const p = { name: 'A. Khan', bat: 72, power: 70, role: 'bat' };
  assert.equal(batterStyle(p), batterStyle({ ...p }));
  assert.equal(batterStyle({ name: 'Z', bat: 25, power: 40 }), 'tailender');
  assert.ok(STYLES.includes(batterStyle({ name: 'X' }))); // missing ratings still work
  // a hard hitter with modest batting skill is not an accumulator, and the reverse
  let hitters = 0, grafters = 0;
  for (let i = 0; i < 60; i++) {
    if (batterStyle({ name: 'h' + i, bat: 62, power: 84 }) === 'accumulator') hitters++;
    if (batterStyle({ name: 'g' + i, bat: 84, power: 52 }) === 'aggressor') grafters++;
  }
  assert.ok(hitters < 10 && grafters < 10);
});

test('real rosters produce a mix of styles, none dominating', () => {
  const count = {}; let n = 0;
  for (const t of TEAMS) for (const p of makeRoster(t.id).players) { const s = batterStyle(p); count[s] = (count[s] || 0) + 1; n++; }
  assert.ok(Object.keys(count).length >= 6, JSON.stringify(count));
  for (const [k, v] of Object.entries(count)) assert.ok(v / n < 0.4, `${k} ${v}/${n}`);
});

test('profiles: styles differ where they should', () => {
  const agg = batterProfile({ name: 'a', bat: 55, power: 90 }), acc = batterProfile({ name: 'b', bat: 90, power: 50 });
  assert.equal(agg.style, 'aggressor'); assert.equal(acc.style, 'accumulator');
  assert.ok(agg.intent > acc.intent && agg.loft > acc.loft && agg.defend < acc.defend && acc.rotate > agg.rotate);
  assert.ok(PROFILES_OF('spinSpecialist').sigmaSpin < PROFILES_OF('spinSpecialist').sigmaPace);
  assert.ok(PROFILES_OF('paceSpecialist').sigmaPace < PROFILES_OF('paceSpecialist').sigmaSpin);
  assert.ok(PROFILES_OF('finisher').death > PROFILES_OF('finisher').powerplay);
});
// find a profile of a style by scanning names
function PROFILES_OF(style) {
  for (let i = 0; i < 4000; i++) { const p = { name: 'n' + i, bat: 70, power: 70 }; if (batterStyle(p) === style) return batterProfile(p); }
  throw new Error('no ' + style);
}

// ---------------------------------------------------------------- gap awareness
const FIELD_OPEN_LEG = [[2, 2], [10, -20], [8, -34], [30, -30], [50, -20], [0, -58], [58, 4], [-56, 8]]; // ring and riders on the off and straight, nobody on the leg side
const FIELD_OPEN_OFF = FIELD_OPEN_LEG.map(([x, z]) => [-x, z]);

test('gapValues: a rider in a line closes it for the air, the ring closes it for the ground', () => {
  const gv = gapValues([[0, -58], [0, -20]]);
  const straight = gv[1], leg = gv[0], off = gv[2];
  assert.ok(straight.deep === 1 && straight.ring === 1);
  assert.ok(straight.air < 0 && straight.ground < 0.2);
  assert.ok(leg.ground === 1 && off.ground === 1 && leg.air === 1);
  // fielders behind the batter never count
  const behind = gapValues([[2, 18], [0, 20]]);
  assert.ok(behind.every((g) => g.ring === 0 && g.deep === 0));
});

function aimShare(field, difficulty, ball = { x: 0.1, y: 0.6, speed: 30 }, n = 600) {
  const rnd = mulberry32(11);
  const c = { '-1': 0, '0': 0, '1': 0 }; let swung = 0;
  for (let i = 0; i < n; i++) {
    const p = aiShotPlan({ batter: { bat: 70, power: 70 }, ball, situation: sit(), difficulty, rnd, field, profile: NEUTRAL_PROFILE, faced: 10 });
    if (p.swing && !p.defend) { c[p.aim]++; swung++; }
  }
  return { leg: c['-1'] / swung, straight: c['0'] / swung, off: c['1'] / swung };
}

test('the AI aims at the open side, and aims there more on Hard than on Easy', () => {
  const hardLeg = aimShare(FIELD_OPEN_LEG, 'hard'), easyLeg = aimShare(FIELD_OPEN_LEG, 'easy');
  const hardOff = aimShare(FIELD_OPEN_OFF, 'hard');
  assert.ok(hardLeg.leg > 0.42, JSON.stringify(hardLeg));        // prior is 0.25; open leg side is the most chosen line
  assert.ok(hardLeg.leg > easyLeg.leg + 0.08, `${hardLeg.leg} ${easyLeg.leg}`);
  assert.ok(hardOff.off > hardLeg.off + 0.25, `${hardOff.off} ${hardLeg.off}`);
  // with no field to read it keeps the old shape (straight is the most common for a ball on the stumps)
  const none = aimShare(null, 'hard');
  assert.ok(none.straight > none.leg && none.straight > none.off);
});

test('the AI avoids hitting straight at a rider when it lofts', () => {
  const rider = [[0, -58], [3, -56]];            // two long-on / long-off riders
  const hits = { toRider: 0, n: 0 };
  const rnd = mulberry32(5);
  for (let i = 0; i < 800; i++) {
    const p = aiShotPlan({ batter: { bat: 70, power: 95 }, ball: { x: 0.1, y: 0.6, speed: 30 }, situation: sit({ legalBalls: 100 }), difficulty: 'hard', rnd, field: rider, profile: { ...NEUTRAL_PROFILE, loft: 3 }, faced: 12 });
    if (p.swing && p.loft) { hits.n++; if (p.aim === 0) hits.toRider++; }
  }
  assert.ok(hits.n > 40);
  assert.ok(hits.toRider / hits.n < 0.25, `${hits.toRider}/${hits.n}`);
});

test('a ring with an open boundary invites the lofted shot; riders out invite the ground shot', () => {
  const attacking = fieldSetting('pace', 'attacking').fielders, deathF = fieldSetting('pace', 'death').fielders;
  const loftRate = (field) => {
    const rnd = mulberry32(21); let n = 0, l = 0;
    for (let i = 0; i < 1500; i++) {
      const p = aiShotPlan({ batter: { bat: 70, power: 80 }, ball: { x: 0.1, y: 0.6, speed: 30 }, situation: sit(), difficulty: 'hard', rnd, field, profile: NEUTRAL_PROFILE, faced: 10 });
      if (p.swing && !p.defend) { n++; if (p.loft) l++; }
    }
    return l / n;
  };
  assert.ok(loftRate(attacking) > loftRate(deathF), `${loftRate(attacking)} ${loftRate(deathF)}`);
});

test('fairness: the plan ignores anything it was not given (no future trajectory), and is deterministic', () => {
  const args = { batter: { bat: 66, power: 70 }, situation: sit(), difficulty: 'hard', field: FIELD_OPEN_LEG, profile: batterProfile({ name: 'q', bat: 66, power: 70 }), faced: 6 };
  const a = aiShotPlan({ ...args, ball: { x: 0.2, y: 0.7, speed: 30 }, rnd: mulberry32(3) });
  const b = aiShotPlan({ ...args, ball: { x: 0.2, y: 0.7, speed: 30, path: [[1, 2, 3]], landing: { x: 99, z: 99 }, outcome: 'six' }, rnd: mulberry32(3) });
  assert.deepEqual(a, b);
});

test('with no profile or field the plan is the v7.8 plan', () => {
  const ball = { x: 0.1, y: 0.6, speed: 30 };
  const old = aiShotPlan({ batter: { bat: 60, power: 60 }, ball, situation: sit(), difficulty: 'medium', rnd: mulberry32(9) });
  const neutral = aiShotPlan({ batter: { bat: 60, power: 60 }, ball, situation: sit(), difficulty: 'medium', rnd: mulberry32(9), profile: null, field: null });
  assert.deepEqual(old, neutral);
  assert.equal(aiRunRisk(0.5), 0.35);
});

// ---------------------------------------------------------------- match awareness
test('intent follows style and the match, more strongly on Hard than Easy', () => {
  const agg = batterProfile({ name: 'a', bat: 55, power: 90 }), acc = batterProfile({ name: 'b', bat: 90, power: 50 });
  const s = sit();
  assert.ok(aiIntent({ situation: s, profile: agg }) > aiIntent({ situation: s, profile: acc }));
  // a new batter plays himself in; a set batter accelerates
  assert.ok(aiIntent({ situation: s, profile: NEUTRAL_PROFILE, faced: 1 }) < aiIntent({ situation: s, profile: NEUTRAL_PROFILE, faced: 20 }));
  // rebuild after early wickets
  assert.ok(aiIntent({ situation: sit({ wickets: 5 }), profile: NEUTRAL_PROFILE, faced: 8 }) < aiIntent({ situation: sit({ wickets: 5 }) }) + 0.001 + 0.2);
  const spread = (d) => Math.abs(matchIntentAdjust({ difficulty: d, profile: NEUTRAL_PROFILE, situation: s, faced: 20 }) - matchIntentAdjust({ difficulty: d, profile: NEUTRAL_PROFILE, situation: s, faced: 1 }));
  assert.ok(spread('hard') > spread('medium') && spread('medium') > spread('easy'));
  // the finisher comes alive at the death, the same man is calmer early
  const fin = PROFILES_OF('finisher');
  assert.ok(aiIntent({ situation: sit({ legalBalls: 108 }), profile: fin, difficulty: 'hard' }) > aiIntent({ situation: sit({ legalBalls: 10 }), profile: fin, difficulty: 'hard' }));
});

test('intent stays in range across situations, styles and difficulties', () => {
  const rnd = mulberry32(2);
  for (let i = 0; i < 500; i++) {
    const maxBalls = 30 + Math.floor(rnd() * 90);
    const s = sit({ maxBalls, legalBalls: Math.floor(rnd() * maxBalls), wickets: Math.floor(rnd() * 10), chasing: rnd() < 0.5, target: 20 + Math.floor(rnd() * 200), runs: Math.floor(rnd() * 150) });
    const prof = batterProfile({ name: 'p' + i, bat: 15 + rnd() * 80, power: 15 + rnd() * 80, role: 'bat' });
    for (const d of DIFFS) {
      const v = aiIntent({ difficulty: d, situation: s, profile: prof, faced: Math.floor(rnd() * 30), pressure: rnd() });
      assert.ok(Number.isFinite(v) && v >= 0.05 && v <= 0.95);
      const r = runRisk({ intent: v, difficulty: d, profile: prof, situation: s });
      assert.ok(r >= 0.05 && r <= 0.7);
      const plan = aiShotPlan({ batter: { bat: 60, power: 60 }, ball: { x: (rnd() - 0.5) * 2.4, y: 0.1 + rnd() * 2, speed: 28, spin: rnd() < 0.4 }, situation: s, difficulty: d, rnd, profile: prof, field: fieldSetting('pace', 'balanced').fielders, faced: 5 });
      assert.ok([-1, 0, 1].includes(plan.aim) && Number.isFinite(plan.t) && Number.isFinite(plan.power));
    }
  }
});

test('specialists are better against their bowling kind (smaller timing error)', () => {
  const spin = PROFILES_OF('spinSpecialist'), pace = PROFILES_OF('paceSpecialist');
  const err = (prof, spinBall) => {
    const rnd = mulberry32(8); let sum = 0, n = 0;
    for (let i = 0; i < 800; i++) {
      const p = aiShotPlan({ batter: { bat: 70, power: 70 }, ball: { x: 0.1, y: 0.6, speed: spinBall ? 20 : 30, spin: spinBall }, situation: sit(), difficulty: 'medium', rnd, profile: prof, faced: 10, tune: { spinSigma: 1 } }); // v9.4: the difficulty's spin steadiness is tested separately
      if (p.swing) { sum += Math.abs(p.t); n++; }
    }
    return sum / n;
  };
  assert.ok(err(spin, true) < err(spin, false));
  assert.ok(err(pace, false) < err(pace, true));
});

// ---------------------------------------------------------------- running
test('run risk: a big chase and style raise it, protecting the last wickets lowers it, no profile is v7.8', () => {
  const agg = batterProfile({ name: 'a', bat: 55, power: 90 }), acc = batterProfile({ name: 'b', bat: 90, power: 50 });
  const calm = sit(), chase = sit({ chasing: true, target: 200, runs: 40, legalBalls: 90 });
  assert.ok(runRisk({ intent: 0.5, difficulty: 'hard', profile: acc, situation: chase }) > runRisk({ intent: 0.5, difficulty: 'hard', profile: acc, situation: calm }));
  assert.ok(runRisk({ intent: 0.5, profile: acc, situation: calm }) > runRisk({ intent: 0.5, profile: agg, situation: calm }));
  assert.ok(runRisk({ intent: 0.5, profile: acc, situation: sit({ wickets: 9 }), difficulty: 'hard' }) < runRisk({ intent: 0.5, profile: acc, situation: calm, difficulty: 'hard' }));
  assert.equal(runRisk({ intent: 0.5 }), 0.35);
});

const tail = { bat: 20 }, star = { bat: 85 };
function declineRate(args, n = 1000) {
  const rnd = mulberry32(4); let k = 0;
  for (let i = 0; i < n; i++) if (runChoice({ ...args, rnd }) < args.safe) k++;
  return k / n;
}

test('strike rotation: a star keeps the strike from a tailender, sometimes, never on Easy', () => {
  const base = { safe: 1, striker: star, non: tail, situation: sit({ legalBalls: 41 }), profile: NEUTRAL_PROFILE };
  const hard = declineRate({ ...base, difficulty: 'hard' }), med = declineRate({ ...base, difficulty: 'medium' });
  assert.equal(declineRate({ ...base, difficulty: 'easy' }), 0);
  assert.ok(hard > 0.25 && hard < 0.9, String(hard));              // a mix, not a fixed pattern
  assert.ok(hard > med);
  const last = declineRate({ ...base, difficulty: 'hard', situation: sit({ legalBalls: 41 }) });  // 41 % 6 = 5: last ball of the over
  const mid = declineRate({ ...base, difficulty: 'hard', situation: sit({ legalBalls: 38 }) });
  assert.ok(last > mid);
  // the same pair the other way round: a weak striker takes one, not two
  assert.ok(declineRate({ safe: 2, striker: tail, non: star, difficulty: 'hard', situation: sit(), profile: NEUTRAL_PROFILE }) > 0.15);
  // evenly matched pair: never
  assert.equal(declineRate({ safe: 1, striker: { bat: 70 }, non: { bat: 60 }, difficulty: 'hard', situation: sit(), profile: NEUTRAL_PROFILE }), 0);
});

test('strike rotation never costs runs the chase needs or the last balls', () => {
  const base = { safe: 1, striker: star, non: tail, difficulty: 'hard', profile: NEUTRAL_PROFILE };
  assert.equal(declineRate({ ...base, situation: sit({ chasing: true, target: 160, runs: 60, legalBalls: 70 }) }), 0);  // needs > 11 an over
  assert.equal(declineRate({ ...base, situation: sit({ legalBalls: 119 }) }), 0);
  assert.equal(runChoice({ ...base, safe: 0, situation: sit(), rnd: () => 0 }), 0);
});

test('resolveRunning honours a decision to take fewer runs and then takes no extra risk', () => {
  const rnd = () => 0;       // would always attempt the extra run and always run out
  const r = resolveRunning({ fieldTime: 6.0, throwDist: 20, risk: 1, rnd, decide: (safe) => safe - 1 });
  assert.ok(r.safe >= 1);
  assert.equal(r.runOut, false);
  assert.equal(r.runs, Math.max(0, r.safe - 1));
  assert.equal(r.attempted, r.runs);
  const plain = resolveRunning({ fieldTime: 1.0, throwDist: 20, risk: 0.3, rnd: mulberry32(1) });
  assert.ok(plain.safe >= 0);
});

// ---------------------------------------------------------------- strategic field
const ctx = (o = {}) => ({
  difficulty: 'hard',
  situation: sit({ legalBalls: 36, runs: 50 }),
  tracker: { dotStreak: 0, sinceBoundary: 4, faced: 10, recentBoundaries: 0 },
  batter: { name: 'plain', bat: 70, power: 70, role: 'bat' },
  ...o,
});

test('Easy captain is just autoPreset; others read the situation', () => {
  const c = new AiCaptain();
  const r = c.choose(ctx({ difficulty: 'easy', tracker: { dotStreak: 5, sinceBoundary: 0, faced: 1, recentBoundaries: 3 } }));
  assert.equal(r.reason, '');
  assert.ok(['attacking', 'balanced', 'defensive', 'death'].includes(r.preset));
});

test('captain: new batter gets slips, boundaries flowing drop the ring back, a squeeze brings catchers up', () => {
  assert.equal(new AiCaptain().choose(ctx({ tracker: { dotStreak: 0, sinceBoundary: 3, faced: 1, recentBoundaries: 0 } })).preset, 'attacking');
  const hot = new AiCaptain().choose(ctx({ tracker: { dotStreak: 0, sinceBoundary: 0, faced: 12, recentBoundaries: 2 } }));
  assert.equal(hot.preset, 'defensive'); assert.match(hot.reason, /ring/i);
  const squeeze = new AiCaptain().choose(ctx({ tracker: { dotStreak: 4, sinceBoundary: 9, faced: 12, recentBoundaries: 0 } }));
  assert.equal(squeeze.preset, 'attacking');
});

test('captain: the death field is always the death field, and a chase swings the plan', () => {
  assert.equal(new AiCaptain().choose(ctx({ situation: sit({ legalBalls: 108, runs: 120 }), tracker: { dotStreak: 4, sinceBoundary: 9, faced: 1, recentBoundaries: 3 } })).preset, 'death');
  const behind = new AiCaptain().choose(ctx({ situation: sit({ chasing: true, target: 180, runs: 40, legalBalls: 60 }) })); // chaser far behind: protect
  const ahead = new AiCaptain().choose(ctx({ situation: sit({ chasing: true, target: 130, runs: 100, legalBalls: 90, wickets: 1 }) })); // chaser cruising: need wickets
  assert.equal(behind.preset, 'defensive'); assert.equal(ahead.preset, 'attacking');
});

test('captain does not change the field every ball, only at an over, a wicket, a boundary or a squeeze', () => {
  const c = new AiCaptain();
  const a = c.choose(ctx({ situation: sit({ legalBalls: 36 }), tracker: { dotStreak: 0, sinceBoundary: 4, faced: 1, recentBoundaries: 0 } })); // new batter: attacking
  const same = c.choose(ctx({ situation: sit({ legalBalls: 37 }), tracker: { dotStreak: 0, sinceBoundary: 5, faced: 12, recentBoundaries: 0 } }));
  assert.equal(same.preset, a.preset);                                // same over, nothing happened: held
  const next = c.choose(ctx({ situation: sit({ legalBalls: 42 }), tracker: { dotStreak: 0, sinceBoundary: 5, faced: 12, recentBoundaries: 0 } }));
  assert.notEqual(next.preset, a.preset);                             // new over, settled batter: re-read
  c.reset(); assert.equal(c.preset, null);
});

test('captain sets the field against a set hitter on Hard but not on Medium', () => {
  const hitter = { name: 'h', bat: 55, power: 92, role: 'bat' };
  assert.equal(batterStyle(hitter), 'aggressor');
  const t = { dotStreak: 0, sinceBoundary: 5, faced: 14, recentBoundaries: 0 };
  assert.equal(new AiCaptain().choose(ctx({ batter: hitter, tracker: t })).preset, 'defensive');
  assert.notEqual(new AiCaptain().choose(ctx({ difficulty: 'easy', batter: hitter, tracker: t })).reason, 'Set hitter: protect the boundary');
});

test('awareness grows with difficulty', () => {
  assert.ok(AWARENESS.easy < AWARENESS.medium && AWARENESS.medium < AWARENESS.hard);
  assert.ok(GAP_K.easy < GAP_K.medium && GAP_K.medium < GAP_K.hard);
  assert.equal(awarenessOf('nonsense'), AWARENESS.medium);
});

test('PressureTracker keeps the last six balls and counts boundaries', () => {
  const t = new PressureTracker({});
  for (const r of [4, 0, 6, 1, 0, 0, 0, 1]) t.record({ runs: r });
  assert.equal(t.recent.length, 6);
  assert.equal(t.recentBoundaries(), 1);              // the 4 has dropped out
  t.record({ runs: 0, extra: 'wide' });
  assert.equal(t.recent.length, 6);                   // wides are not balls
});

test('aimPrior and chooseAim give a valid, normalised choice', () => {
  for (const x of [-1, 0, 0.9]) assert.ok(Math.abs(aimPrior(x).reduce((a, b) => a + b) - 1) < 1e-9);
  const gv = gapValues(FIELD_OPEN_LEG);
  for (const r of [0, 0.5, 0.999]) { const c = chooseAim({ gv, prior: aimPrior(0.1), loft: false, k: 1, r }); assert.ok([-1, 0, 1].includes(c.aim)); }
});

test('v9.4: a steadier AI bat against spin (aiSpin) makes Medium and Hard timing errors against spin smaller than against pace-equivalent balls', () => {
  const err = (diff, tune) => {
    const rnd = mulberry32(5); let sum = 0, n = 0;
    for (let i = 0; i < 800; i++) {
      const p = aiShotPlan({ batter: { bat: 70, power: 70 }, ball: { x: 0.1, y: 0.6, speed: 20, spin: true, move: 0.8 }, situation: sit(), difficulty: diff, rnd, faced: 10, tune });
      if (p.swing) { sum += Math.abs(p.t); n++; }
    }
    return sum / n;
  };
  for (const d of ['medium', 'hard']) assert.ok(err(d, null) < err(d, { spinSigma: 1 }), d);
});
