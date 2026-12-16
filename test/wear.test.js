import test from 'node:test';
import assert from 'node:assert/strict';
import { wearRate, wearLevel, applyWear, jitterOf, wearWord, wearTag, turnGainPct, normalizeWear, WEAR_TURN, TURN_CEIL } from '../src/ball/wear.js';
import { conditionMuls, NEUTRAL } from '../src/ball/conditions.js';
import { VENUES } from '../src/stadium/venues.js';
import { WEATHER_IDS } from '../src/weather/weather.js';

test('v8.6 wear: nothing at the start, growing and capped, eased in', () => {
  assert.equal(wearLevel(0, 120, 1), 0);
  assert.equal(wearLevel(120, 120, 1), 1);
  assert.equal(wearLevel(240, 120, 1.4), 1);
  const a = wearLevel(30, 120, 1), b = wearLevel(60, 120, 1), c = wearLevel(90, 120, 1);
  assert.ok(0 < a && a < b && b < c && c < 1);
  assert.ok(a < 0.25, 'a quarter of the match is well under a quarter of the wear');
  assert.equal(wearLevel(10, 0, 1), 0);
});

test('v8.6 wear: turn up, bounce down, seam and pace down, all inside small bounds', () => {
  const base = { ...NEUTRAL };
  assert.equal(applyWear(base, 0, 5), base);
  const w = applyWear(base, 1, 7);
  assert.ok(Math.abs(w.turn - (1 + WEAR_TURN)) < 1e-9);
  assert.ok(w.seam < 1 && w.pace < 1 && w.seam > 0.85 && w.pace > 0.95);
  assert.ok(w.bounce > 0.8 && w.bounce < 1.05);
  assert.equal(w.swing, 1, 'swing is not touched');
  const hot = applyWear({ ...NEUTRAL, turn: 1.3 }, 1, 0);
  assert.equal(hot.turn, TURN_CEIL);
});

test('v8.6 wear: the same ball number always gives the same unevenness, and it varies', () => {
  assert.equal(jitterOf(12), jitterOf(12));
  const set = new Set(Array.from({ length: 50 }, (_, i) => jitterOf(i).toFixed(4)));
  assert.ok(set.size > 40);
  for (let i = 0; i < 200; i++) { const j = jitterOf(i); assert.ok(j >= 0 && j < 1); }
  const lo = applyWear(NEUTRAL, 0.5, 3), lo2 = applyWear(NEUTRAL, 0.5, 3);
  assert.deepEqual(lo, lo2);
});

test('v8.6 wear: a turning ground wears faster, rain slows it, every ground and weather gives a sane rate', () => {
  const dry = { conditions: { turn: 0.9 } }, green = { conditions: { turn: 0.1 } };
  assert.ok(wearRate(dry, 'clear') > wearRate(green, 'clear'));
  assert.ok(wearRate(dry, 'light-rain') < wearRate(dry, 'clear'));
  for (const v of VENUES) for (const w of WEATHER_IDS) { const r = wearRate(v, w); assert.ok(r >= 0.5 && r <= 1.5, `${v.id} ${w} ${r}`); }
  assert.equal(wearTag(dry, 'clear'), 'Wears fast');
  assert.equal(wearTag(green, 'light-rain'), 'Wears slowly');
  assert.equal(wearTag({ conditions: { turn: 0.5 } }, 'overcast'), null);
});

test('v8.6 wear: words and the turn gain follow the level', () => {
  assert.equal(wearWord(0), 'fresh');
  assert.equal(wearWord(0.3), 'slightly worn');
  assert.equal(wearWord(0.5), 'wearing');
  assert.equal(wearWord(1), 'worn and breaking up');
  assert.equal(turnGainPct(1), 20);
  assert.equal(turnGainPct(0.5), 10);
});

test('v8.6 wear stacks on the ground and weather multipliers', () => {
  const m = conditionMuls('kolkata', 'clear');
  const w = applyWear(m, 0.6, 4);
  assert.ok(w.turn >= m.turn);
  assert.ok(w.seam <= m.seam);
});

test('v8.15 wear: off unless chosen', () => {
  for (const v of [undefined, '', 'off', 'yes']) assert.equal(normalizeWear(v), 'off');
  assert.equal(normalizeWear('on'), 'on');
});
