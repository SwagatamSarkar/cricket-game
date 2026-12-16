import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatReport, parseReport, noteError, END, MAX_ERRORS } from '../src/core/bugreport.js';
import { EventLog } from '../src/core/eventlog.js';

const info = { version: 'v9.9.9', build: 'abc1234', when: '2026-12-12T00:00:00Z', browser: 'Test', screen: '800x600 @2', graphics: 'auto (standard)', query: '', state: 'bowling', tick: 420, camera: 'broadcast', errors: [] };
const makeLog = (n = 400) => {
  const log = new EventLog({ seed: 77, cfg: { user: 'IND', opp: 'AUS', overs: 2, difficulty: 'hard', venue: 'london', weather: 'clear' }, env: { step: 1 / 60 } });
  for (let i = 0; i < n; i++) log.input(i, 'kd', ' ');
  log.ball({ runs: 4 });
  log.ticks = 420;
  return log.toJSON();
};

test('a report reads back to the same log, with the build it came from', async () => {
  const log = makeLog();
  const text = await formatReport(info, log);
  assert.match(text, /Version: v9\.9\.9 \(build abc1234\)/);
  assert.match(text, /seed 77, IND v AUS, 2 overs, hard, london, clear/);
  const r = await parseReport(text);
  assert.equal(r.ok, true, r.error);
  assert.equal(r.build, 'abc1234');
  assert.deepEqual(r.log, log);
});

test('the log block is packed well below the plain JSON', async () => {
  const log = makeLog(3000);
  assert.ok((await formatReport(info, log)).length < JSON.stringify(log).length / 3);
});

test('quoting and re-wrapping by a chat app do not break it', async () => {
  const log = makeLog();
  const text = await formatReport(info, log);
  const [head, body] = text.split('gzip-----\n');
  const mangled = `${head}gzip-----\r\n${body.split(END)[0].replace(/.{37}/g, '$&\r\n> ')}${END}`;
  assert.deepEqual((await parseReport(mangled)).log, log);
});

test('a cut or damaged report is refused, not thrown', async () => {
  const text = await formatReport(info, makeLog());
  for (const bad of [text.slice(0, -60), text.replace(/gzip-----\n.{40}/, 'gzip-----\n'), 'hello', '']) {
    const r = await parseReport(bad);
    assert.equal(r.ok, false);
    assert.ok(r.error);
  }
});

test('a report with no match still says what happened', async () => {
  const text = await formatReport({ ...info, errors: ['boom @main.js:1'] }, null);
  assert.match(text, /no match or nets session/);
  assert.match(text, /boom @main\.js:1/);
});

test('a bare JSON log is accepted too', async () => {
  const log = makeLog(5);
  assert.deepEqual((await parseReport(JSON.stringify(log))).log, log);
});

test('only the last few errors are kept, without repeats', () => {
  const list = [];
  noteError(list, 'a'); noteError(list, 'a');
  assert.deepEqual(list, ['a']);
  for (let i = 0; i < MAX_ERRORS + 3; i++) noteError(list, `e${i}`);
  assert.equal(list.length, MAX_ERRORS);
  assert.equal(list.at(-1), `e${MAX_ERRORS + 2}`);
});

test('a report sent before the rename, headed "Arcade Cricket", still loads', async () => {
  const log = makeLog();
  const old = (await formatReport(info, log)).replace('Prime Time Cricket bug report', 'Arcade Cricket bug report');
  assert.match(old, /^Arcade Cricket bug report/);
  const r = await parseReport(old);
  assert.equal(r.ok, true, r.error);
  assert.deepEqual(r.log, log);
});
