import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newTally, isLegalBall, isBoundary, countBall, boundaryRate, rateText, SETTLED_BALLS } from '../src/match/boundaryrate.js';
import { applyResult, normalizeRecord, emptyRecord } from '../src/match/match.js';
import { makeSaveCode, readSaveCode } from '../src/modes/savecode.js';

const ctx = { userBatting: true };
test('only legal balls count as faced; wides and no-balls do not, byes and leg byes do', () => {
  assert.equal(isLegalBall({ runs: 0, extra: 'wide' }), false);
  assert.equal(isLegalBall({ runs: 0, extra: 'noball' }), false);
  assert.equal(isLegalBall({ runs: 1, extra: 'bye' }), true);
  assert.equal(isLegalBall({ runs: 0 }), true);
});
test('a boundary is a four or six off the bat on a legal ball', () => {
  assert.equal(isBoundary({ runs: 4 }), true);
  assert.equal(isBoundary({ runs: 6 }), true);
  assert.equal(isBoundary({ runs: 4, extra: 'bye' }), false);
  assert.equal(isBoundary({ runs: 4, extra: 'noball' }), false);
  assert.equal(isBoundary({ runs: 2 }), false);
});
test('simmed balls, nets, challenges, replays and balls while bowling are left out', () => {
  const t = newTally();
  for (const c of [{ ...ctx, simming: true }, { ...ctx, practice: true }, { ...ctx, challenge: true }, { ...ctx, replaying: true }, { userBatting: false }]) countBall(t, { runs: 4 }, c);
  assert.deepEqual(t, { faced: 0, bounds: 0 });
  countBall(t, { runs: 4 }, ctx); countBall(t, { runs: 0 }, ctx); countBall(t, { runs: 0, extra: 'wide' }, ctx);
  assert.deepEqual(t, { faced: 2, bounds: 1 });
});
test('the rate is bounds per legal ball, null with no balls, and its text says when it is early', () => {
  assert.equal(boundaryRate(emptyRecord()), null);
  assert.equal(rateText(emptyRecord()), '');
  assert.equal(boundaryRate({ faced: 40, bounds: 10 }), 0.25);
  assert.match(rateText({ faced: 40, bounds: 10 }), /^25% of 40 legal balls \(early/);
  assert.doesNotMatch(rateText({ faced: SETTLED_BALLS, bounds: 24 }), /early/);
  assert.match(rateText({ faced: 1, bounds: 0 }), /1 legal ball /);
});
test('the record adds each match to its totals, never lets bounds pass faced, and reads old records', () => {
  let r = applyResult(emptyRecord(), { outcome: 'won', overs: 5, faced: 30, bounds: 6 });
  r = applyResult(r, { outcome: 'lost', overs: 5, faced: 20, bounds: 99 });
  assert.equal(r.faced, 50);
  assert.equal(r.bounds, 50); // 6 + 99 is capped at the 50 balls faced
  assert.equal(normalizeRecord({ played: 3, won: 1 }).faced, 0);
  assert.equal(normalizeRecord({ faced: 10, bounds: 40 }).bounds, 10);
  assert.equal(normalizeRecord('junk').bounds, 0);
});
test('the totals survive the save code', () => {
  const rec = applyResult(emptyRecord(), { outcome: 'won', overs: 2, faced: 12, bounds: 3 });
  const back = readSaveCode(makeSaveCode({ record: rec, progress: {}, series: null, tournament: null }));
  assert.equal(back.ok, true);
  assert.equal(back.data.record.faced, 12);
  assert.equal(back.data.record.bounds, 3);
});
