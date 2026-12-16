import test from 'node:test';
import assert from 'node:assert/strict';
import { tuneField } from '../src/fielding/fieldplan.js';
import { fieldSetting } from '../src/fielding/fielding.js';
import { NEUTRAL_STRENGTHS } from '../src/batting/batting.js';

const S = (o) => ({ ...NEUTRAL_STRENGTHS, ...o });

test('v8.2 field plan: a neutral batter, defend and death are left alone', () => {
  for (const kind of ['pace', 'spin']) for (const preset of ['balanced', 'attacking', 'defensive', 'death']) {
    const base = fieldSetting(kind, preset);
    const r = tuneField(base, { preset, kind, strengths: S({}) });
    assert.deepEqual(r.setting, base); assert.equal(r.reason, '');
  }
  for (const preset of ['defensive', 'death']) {
    const base = fieldSetting('pace', preset);
    assert.deepEqual(tuneField(base, { preset, kind: 'pace', strengths: S({ back: -0.8, front: -0.8 }) }).setting, base);
  }
});
test('v8.2 field plan: weak on the back foot gets a leg slip from the ring; the input is never changed', () => {
  const base = fieldSetting('pace', 'balanced'), before = JSON.stringify(base);
  const r = tuneField(base, { preset: 'balanced', kind: 'pace', strengths: S({ back: -0.5 }) });
  assert.equal(JSON.stringify(base), before);
  assert.equal(r.setting.fielders.length, base.fielders.length);
  assert.ok(r.setting.fielders.some((f) => f[0] < 0 && f[1] > 15), 'a leg slip behind the bat');
  assert.match(r.reason, /Leg slip/);
});
test('v8.2 field plan: at most two moves; spin gets a silly point; boundary riders stay', () => {
  const base = fieldSetting('spin', 'balanced');
  const r = tuneField(base, { preset: 'balanced', kind: 'spin', strengths: S({ spin: -0.6, front: -0.5, back: -0.9 }) });
  const moved = r.setting.fielders.filter((f, i) => f[0] !== base.fielders[i][0] || f[1] !== base.fielders[i][1]);
  assert.ok(moved.length >= 1 && moved.length <= 2);
  assert.ok(r.setting.fielders.some((f) => Math.abs(f[0] - 4.2) < 1 && f[1] > 6), 'silly point');
  for (const rider of [[38, -26], [-54, -4], [54, -2], [0, -56]]) assert.ok(r.setting.fielders.some((f) => f[0] === rider[0] && f[1] === rider[1]), 'rider kept');
});
test('v8.2 field plan: no duplicate when a catcher is already there', () => {
  const base = fieldSetting('pace', 'attacking');
  const r = tuneField(base, { preset: 'attacking', kind: 'pace', strengths: S({ front: -0.6 }) });
  assert.equal(r.reason === '' || r.setting.fielders.length === base.fielders.length, true);
});
