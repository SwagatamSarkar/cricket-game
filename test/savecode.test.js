import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSaveCode, readSaveCode, saveSummary } from '../src/modes/savecode.js';
import { emptyRecord, applyResult } from '../src/match/match.js';
import { newSeries, addMatch } from '../src/modes/series.js';
import { CHALLENGES } from '../src/modes/challenges.js';

const full = () => {
  let record = emptyRecord();
  for (let i = 0; i < 12; i++) record = applyResult(record, { outcome: 'won', overs: 5, userBest: 40 + i, opp: 'AUS', venue: 'mumbai', when: '2026-12-13T10:00:00Z' });
  const { newBest, ...rec } = record;
  const series = addMatch(newSeries({ user: 'IND', opp: 'AUS', length: 5, id: 'a' }), { outcome: 'won', userRuns: 51, oppRuns: 40, overs: 5, difficulty: 'medium', venue: 'mumbai' });
  return { record: rec, progress: { [CHALLENGES[0].id]: { tries: 3, passed: true } }, series };
};

test('the code carries the record, challenge progress and series', () => {
  const save = full();
  const back = readSaveCode(makeSaveCode(save));
  assert.equal(back.ok, true);
  assert.deepEqual(back.data, { ...save, tournament: null }); // an older save has no tournament
});

test('v8.33: the code carries a tournament (setup and your results), and an old code reads without one', async () => {
  const { newTournament, userFixture, recordUser } = await import('../src/modes/tournament.js');
  let t = newTournament({ kind: 'cup', host: 'Australia', user: 'AUS', seed: 5, overs: 5 });
  const f = userFixture(t);
  t = recordUser(t, f.id, { first: f.home, winner: 'AUS', runs: { [f.home]: 100, [f.away]: 90 }, wkts: {}, overs: { [f.home]: 5, [f.away]: 5 } });
  const back = readSaveCode(makeSaveCode({ ...full(), tournament: t }));
  assert.equal(back.ok, true);
  assert.deepEqual(back.data.tournament, t);
  assert.match(saveSummary({ ...full(), tournament: t }), /World Cup, 1 played/);
  assert.equal(readSaveCode(makeSaveCode(full())).data.tournament, null);
});

test('a wrapped code still reads; a cut or edited one does not', () => {
  const code = makeSaveCode(full());
  assert.equal(readSaveCode(code.replace(/(.{60})/g, '$1\n ')).ok, true);
  assert.equal(readSaveCode(code.slice(0, -40)).ok, false);
  assert.match(readSaveCode(code.slice(0, -40)).error, /incomplete/);
  assert.equal(readSaveCode(code.slice(0, 50) + 'x' + code.slice(51)).ok, false);
  assert.equal(readSaveCode('hello').ok, false);
  assert.equal(readSaveCode('').ok, false);
});

test('an empty save round-trips and is summarised', () => {
  const back = readSaveCode(makeSaveCode({ record: emptyRecord(), progress: {}, series: null }));
  assert.equal(back.ok, true);
  assert.equal(saveSummary(back.data), 'P0 W0 L0 T0 · 0 challenges passed · no series');
});
