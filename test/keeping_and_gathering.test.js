import test from 'node:test';
import assert from 'node:assert/strict';
import { throwAccuracy, overthrowChance, resolveRunning, runTime } from '../src/fielding/fielding.js';

test('v8.2: accuracy falls with distance, a dive and a low rating; skill 0.8 at 20 m is about 0.6', () => {
  assert.ok(Math.abs(throwAccuracy({ skill: 0.8, dist: 20 }) - 0.6) < 0.03);
  assert.ok(throwAccuracy({ skill: 0.8, dist: 40 }) < throwAccuracy({ skill: 0.8, dist: 10 }));
  assert.ok(throwAccuracy({ skill: 0.8, dist: 20, offBalance: true }) < throwAccuracy({ skill: 0.8, dist: 20 }));
  assert.ok(throwAccuracy({ skill: 0.6, dist: 20 }) < throwAccuracy({ skill: 0.9, dist: 20 }));
  for (const d of [0, 20, 80]) for (const k of [0, 1]) { const a = throwAccuracy({ skill: k, dist: d, offBalance: true }); assert.ok(a >= 0.15 && a <= 0.9); }
});
test('v8.2: overthrows only after a miss with a batter short, and add a run', () => {
  const ft = runTime(1) - 0.45 - 30 / 26 - 0.3;
  const miss = resolveRunning({ fieldTime: ft, throwDist: 30, risk: 1, accuracy: 0.5, rnd: () => 0.01 * 0 + 0.0, overthrows: true, overP: 0.5 });
  assert.equal(miss.runOut, true); // rnd 0 hits
  const seq = [0, 0.9, 0.1]; let i = 0;
  const m2 = resolveRunning({ fieldTime: ft, throwDist: 30, risk: 1, accuracy: 0.5, rnd: () => seq[i++], overthrows: true, overP: 0.5 });
  assert.equal(m2.runOut, false); assert.equal(m2.over, 1); assert.equal(m2.runs, m2.attempted); assert.ok(m2.runs > m2.safe);
  const m3 = resolveRunning({ fieldTime: ft, throwDist: 30, risk: 1, accuracy: 0.5, rnd: () => 0.9, overthrows: true, overP: 0.5 });
  assert.equal(m3.over, 0);
  const safeOnly = resolveRunning({ fieldTime: 20, throwDist: 40, rnd: () => 0, overthrows: true, overP: 1 });
  assert.equal(safeOnly.over, 0); assert.equal(safeOnly.missed, false);
  assert.ok(overthrowChance(40) > overthrowChance(10));
});

import { keeperStance, keeperZ, pullInSlip, stumpFactor, byeFactor, KEEPER_UP_Z } from '../src/fielding/keeping.js';
import { stumpingDecision } from '../src/umpiring/umpire.js';
import { byeOutcome } from '../src/match/extras.js';
import { BAT_Z } from '../src/ball/physics.js';

test('v8.2: keeper stands up to spin and medium pace, back to the quicks and in the last overs', () => {
  assert.equal(keeperStance({ kind: 'spin', speed: 17, preset: 'death' }), 'up');
  assert.equal(keeperStance({ kind: 'pace', speed: 22, preset: 'balanced' }), 'up');
  assert.equal(keeperStance({ kind: 'pace', speed: 28, preset: 'balanced' }), 'back');
  assert.equal(keeperStance({ kind: 'pace', speed: 22, preset: 'death' }), 'back');
  assert.equal(keeperZ('up'), KEEPER_UP_Z);
  assert.ok(keeperZ('back', { speed: 29 }) > keeperZ('back', { speed: 25 }));
  assert.ok(pullInSlip(BAT_Z + 8.4, 'up') < BAT_Z + 8.4 && pullInSlip(BAT_Z + 8.4, 'back') === BAT_Z + 8.4);
  assert.equal(pullInSlip(BAT_Z + 3, 'up'), BAT_Z + 3);
});
test('v8.2: standing back halves stumpings; standing up costs more byes', () => {
  const st = (f) => stumpingDecision({ batterZ: 0, keeperSkill: 0.8, rnd: () => 0.6, factor: f });
  assert.equal(st(stumpFactor('up')).out, true);
  assert.equal(st(stumpFactor('back')).out, false);
  assert.equal(stumpingDecision({ batterZ: 0, rnd: () => 0 }).out, true); // default factor unchanged
  assert.ok(byeOutcome({ cx: 1, rnd: () => 0.99, factor: byeFactor('up') }).p > byeOutcome({ cx: 1, rnd: () => 0.99, factor: byeFactor('back') }).p);
});

import { gatherStyle, stopRadius, misfieldChance, gatherTime, catchMoveAdj } from '../src/fielding/gather.js';
import { catchChance } from '../src/fielding/fielding.js';

test('v8.2: gather style, stop reach, misfields and move adjustment', () => {
  assert.equal(gatherStyle({ dived: true, arrivalSpeed: 8 }), 'dive');
  assert.equal(gatherStyle({ arrivalSpeed: 6 }), 'scoop');
  assert.equal(gatherStyle({ arrivalSpeed: 1 }), 'set');
  assert.ok(Math.abs(stopRadius(0.8, true) - 1.4) < 1e-9);
  assert.ok(stopRadius(0.5, true) < stopRadius(0.9, true));
  assert.equal(stopRadius(0.2, false), 0.9);
  const m = (o) => misfieldChance({ speed: 20, skill: 0.8, style: 'scoop', ...o });
  assert.ok(m({ speed: 25 }) > m({ speed: 12 }));
  assert.ok(m({ skill: 0.6 }) > m({ skill: 0.9 }));
  assert.ok(m({ style: 'set' }) < m() && m({ style: 'dive' }) > m());
  assert.ok(m({ speed: 5, skill: 1, style: 'set' }) >= 0.005 && m({ speed: 60, skill: 0.1, style: 'dive' }) <= 0.4);
  assert.ok(gatherTime('set', 0.8) > gatherTime('scoop', 0.8));
  assert.ok(gatherTime('scoop', 0.95) < gatherTime('scoop', 0.6));
  assert.ok(catchMoveAdj(0) > 0 && catchMoveAdj(7) < 0 && catchMoveAdj(3) === 0);
  assert.ok(catchChance({ dist: 0.3, speed: 15, skill: 0.8, move: 0.05 }) > catchChance({ dist: 0.3, speed: 15, skill: 0.8 }));
});

import { cheerVariant, fielderBoundaryMode, groanKind, reactDelay, batterBoundaryReaction, walkStyle, bowlerWicketStyle } from '../src/players/reactions.js';
import { mulberry32 } from '../src/core/rng.js';

test('v8.2: reactions vary: cheers, boundary reactions, walks, bowler styles', () => {
  const rnd = mulberry32(4);
  const cheers = new Set(Array.from({ length: 60 }, () => cheerVariant({ own: 'fist', rnd })));
  assert.ok(cheers.size >= 4);
  const fb = new Set(Array.from({ length: 80 }, () => fielderBoundaryMode({ runs: 6, rnd })));
  assert.ok(fb.has(null) && fb.has('hips') && fb.has('shrug') && fb.size >= 4);
  assert.ok(new Set(Array.from({ length: 40 }, () => groanKind({ rnd }))).size === 3);
  assert.ok(reactDelay(false, () => 1) > reactDelay(true, () => 1) && reactDelay(true, () => 0) > 0);
  const six = Array.from({ length: 200 }, () => batterBoundaryReaction({ runs: 6, rnd })).filter(Boolean).length;
  assert.ok(six > 30 && six < 110);
  const walks = new Set(Array.from({ length: 40 }, () => walkStyle('default', 5, rnd)));
  assert.ok(walks.has('down') && walks.has('look') && walks.has('brisk'));
  // the bowler's own signature is a favourite, not the only choice; the last two are avoided
  const bs = Array.from({ length: 200 }, () => bowlerWicketStyle({ celebration: 'sky', how: 'caught', rnd, last: ['roar', 'fist'] }));
  assert.ok(new Set(bs).size >= 5);
  assert.ok(bs.filter((x) => x === 'roar').length < bs.filter((x) => x === 'sky').length);
});

import { ritualTime, momentExtra, jitterOf, resultTime } from '../src/match/pacing.js';
test('v8.2: pacing: ritual and result extras', () => {
  assert.equal(ritualTime('quick', { newOver: true }), 0);
  assert.ok(ritualTime('normal') > 1 && ritualTime('broadcast') > ritualTime('relaxed') && ritualTime('relaxed') > ritualTime('normal'));
  assert.ok(ritualTime('normal', { newOver: true, newBatter: true, tense: true }) > ritualTime('normal') + 0.9);
  assert.ok(ritualTime('normal', { jitter: 1 }) > ritualTime('normal', { jitter: 0 }));
  assert.equal(momentExtra('quick', { wicket: true }), 0);
  assert.ok(momentExtra('normal', { wicket: true }) > momentExtra('normal', { runs: 4 }) && momentExtra('normal', { runs: 6 }) > momentExtra('normal', { runs: 4 }));
  assert.ok(momentExtra('broadcast', { wicket: true }) > momentExtra('normal', { wicket: true }));
  assert.equal(jitterOf(3, 14, 1), jitterOf(3, 14, 1));
  assert.ok(new Set(Array.from({ length: 30 }, (_, i) => jitterOf(i, 0, 0))).size > 20);
  assert.ok(resultTime('normal') >= 3.5);
});

import { flawFor, flawPose, FLAW_KINDS } from '../src/batting/mistime.js';
test('v8.2: mistimed shots: flaws are chosen by timing, mishit and miss and each has its own pose', () => {
  assert.equal(flawFor({ t: 0.1 }), null);
  assert.equal(flawFor({ t: -0.25 }), null);
  assert.equal(flawFor({ t: -0.7 }).kind, 'early');
  assert.equal(flawFor({ t: 0.7 }).kind, 'late');
  assert.ok(flawFor({ t: 0.9 }).sev > flawFor({ t: 0.4 }).sev);
  assert.equal(flawFor({ t: 0.2, mishitKind: 'top edge' }).kind, 'top edge');
  assert.equal(flawFor({ t: 0.2, edge: true }).kind, 'edge');
  assert.equal(flawFor({ t: -0.5, miss: true }).kind, 'miss-early');
  assert.equal(flawFor({ t: 0.5, miss: true }).kind, 'miss-late');
  assert.equal(flawFor({ t: 0.2, mishitKind: 'nonsense' }), null);
  const seen = new Set();
  for (const kind of FLAW_KINDS) {
    const p = flawPose({ kind, sev: 1 });
    assert.ok(p && Object.keys(p.off).length >= 3, kind);
    seen.add(JSON.stringify(p));
    const half = flawPose({ kind, sev: 0.5 });
    for (const k of Object.keys(p.off)) assert.ok(Math.abs(half.off[k]) <= Math.abs(p.off[k]) + 1e-9);
  }
  assert.equal(seen.size, FLAW_KINDS.length);
  assert.equal(flawPose(null), null);
  assert.ok(flawPose({ kind: 'toe end', sev: 1 }).sting > 0 && flawPose({ kind: 'top edge', sev: 1 }).up > 0 && flawPose({ kind: 'miss-late', sev: 1 }).look > 0);
});

import { groundReport, squadReport, OPTION_HELP, weatherHelp, TIPS, tipAt } from '../src/menu/menuinfo.js';
import { makeRoster } from '../src/players/teams.js';
import { DIFFICULTY_IDS } from '../src/match/match.js';
import { PACES } from '../src/match/pacing.js';
import { WEATHER_IDS } from '../src/weather/weather.js';
import { VENUES } from '../src/stadium/venues.js';

test('v8.2: menu info: ground report, squad report, option text and tips', () => {
  assert.equal(groundReport('random').random, true);
  assert.equal(groundReport('nonsense').gauges.length, 0);
  for (const v of VENUES) for (const w of WEATHER_IDS) {
    const r = groundReport(v.id, w);
    assert.equal(r.gauges.length, 5);
    assert.ok(r.line.length > 5);
    for (const g of r.gauges) assert.ok(g.fill >= 0 && g.fill <= 1 && Math.abs(g.pct) <= 20);
  }
  const clear = groundReport('kolkata', 'clear'), rain = groundReport('kolkata', 'light-rain');
  assert.ok(rain.gauges.find((g) => g.key === 'seam').pct > clear.gauges.find((g) => g.key === 'seam').pct);
  assert.ok(rain.weatherLine.includes('rain') && clear.weatherLine === '');
  const sr = squadReport(makeRoster('IND'));
  assert.ok(sr.bestBat.bat >= makeRoster('IND').players[makeRoster('IND').players.length - 1].bat);
  assert.equal(sr.mix.pace + sr.mix.spin, sr.attack.length);
  assert.ok(sr.line.includes('pace') && sr.attack.every((a) => a.gift));
  assert.equal(squadReport(null), null);
  for (const d of DIFFICULTY_IDS) assert.ok(OPTION_HELP.difficulty[d]);
  for (const p of PACES) assert.ok(OPTION_HELP.pace[p]);
  assert.ok(weatherHelp('overcast').includes('swing') && weatherHelp('clear').includes('Clear'));
  assert.ok(TIPS.length >= 8 && tipAt(0) === TIPS[0] && tipAt(TIPS.length) === TIPS[0] && tipAt(-1) === TIPS[TIPS.length - 1] && tipAt(NaN) === TIPS[0]);
});
