import test from 'node:test';
import assert from 'node:assert/strict';
import { MatchStats, oversFromBalls, dismissalText } from '../src/match/stats.js';
import { introCamera, outroCamera, introStage, INTRO_DURATION, OUTRO_KINDS } from '../src/camera/cutscene.js';
import { broadcastHome } from '../src/camera/broadcast.js';

test('stats: runs, balls, boundaries, wides, wickets and run-outs', () => {
  const s = new MatchStats();
  s.record({ batter: 0, bowler: 0, runs: 4 });
  s.record({ batter: 0, bowler: 0, runs: 6 });
  s.record({ batter: 0, bowler: 0, runs: 1 });
  s.record({ batter: 0, bowler: 0, extra: 'wide', runs: 0 });
  s.record({ batter: 0, bowler: 1, wicket: true, how: 'bowled' });
  s.record({ batter: 1, bowler: 1, runs: 0, wicket: true, how: 'run out', dismissed: 2 });
  assert.deepEqual(s.batter(0), { runs: 11, balls: 4, fours: 1, sixes: 1, out: { how: 'bowled', bowler: 1 } });
  assert.equal(s.batter(2).out.how, 'run out');
  assert.deepEqual(s.bowler(0), { balls: 3, runs: 12, wickets: 0 }); // 4+6+1 plus 1 wide
  assert.equal(s.bowler(1).wickets, 1); // a run-out is not the bowler's wicket
  assert.equal(s.topScorer().idx, 0);
  assert.equal(s.bestBowler().idx, 1);
});

test('stats: top scorer ties go to fewer balls; empty stats give null', () => {
  const s = new MatchStats();
  assert.equal(s.topScorer(), null); assert.equal(s.bestBowler(), null);
  s.record({ batter: 0, bowler: 0, runs: 2 }); s.record({ batter: 0, bowler: 0, runs: 2 });
  s.record({ batter: 1, bowler: 0, runs: 4 });
  assert.equal(s.topScorer().idx, 1);
});

test('overs text and dismissal text', () => {
  assert.equal(oversFromBalls(0), '0.0'); assert.equal(oversFromBalls(14), '2.2');
  assert.equal(dismissalText(null), 'not out');
  assert.equal(dismissalText({ how: 'lbw' }, 'Penrose'), 'lbw b Penrose');
  assert.equal(dismissalText({ how: 'run out' }, 'X'), 'run out');
  assert.equal(dismissalText({ how: 'caught behind' }, 'Y'), 'c †wk b Y');
});

test('intro camera is finite, continuous and ends on the Broadcast view', () => {
  let prev = introCamera(0);
  for (let t = 0.05; t <= INTRO_DURATION + 1; t += 0.05) {
    const c = introCamera(t);
    for (const v of [...c.pos, ...c.look]) assert.ok(Number.isFinite(v));
    const jump = Math.hypot(...c.pos.map((v, i) => v - prev.pos[i]));
    assert.ok(jump < 6, `camera jumps ${jump} at ${t}`); // at most ~120 m/s at 0.05 s steps
    prev = c;
  }
  const end = introCamera(INTRO_DURATION);
  const tv = broadcastHome('bat', 'run');
  end.pos.forEach((v, i) => assert.ok(Math.abs(v - tv.pos[i]) < 1e-6));
  end.look.forEach((v, i) => assert.ok(Math.abs(v - tv.look[i]) < 1e-6));
});

test('v8.15: no cut scene comes close to the players', () => {
  const far = (c) => Math.hypot(c.pos[0], c.pos[2]);
  for (let t = 0; t <= INTRO_DURATION; t += 0.1) assert.ok(far(introCamera(t)) > 35, `intro ${t}: ${far(introCamera(t))}`);
  for (const k of [...OUTRO_KINDS, 'celebrate']) for (let t = 0; t <= 12; t += 0.25) assert.ok(far(outroCamera(t, k)) > 35, `${k} ${t}: ${far(outroCamera(t, k))}`);
});

test('outro camera orbits at a safe distance; intro stages advance', () => {
  for (let t = 0; t < 10; t += 0.5) {
    const c = outroCamera(t);
    assert.ok(Math.hypot(c.pos[0], c.pos[2]) > 8 && c.pos[1] > 1.5);
  }
  assert.deepEqual([introStage(0), introStage(3), introStage(6), introStage(8), introStage(9.6)], ['title', 'cards', 'weather', 'batters', 'play']);
});
