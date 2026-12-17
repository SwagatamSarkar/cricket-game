import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mulberry32, toSeed, forkRng, rand, seedRandom, unseedRandom, getSeed, drawCount, randomSeed } from '../src/core/rng.js';
import { EventLog, parseLog, Replayer, fingerprint, saveLog, loadLog, describeLog, LOG_VERSION, MAX_INPUTS } from '../src/core/eventlog.js';
import { isMobileUa, startsLowUa, MOBILE_LOW_CAP, TIERS, QUALITY, normalizeQuality, normalizeTier, pixelRatioFor, autoPick, autoStep, newAutoState, AUTO } from '../src/render/quality.js';
import { FrameStats, LatencyTracker, overlayLines, holds60 } from '../src/render/perf.js';
import { VENUES, VENUE_IDS, venueById, validateVenue, normalizeVenue, resolveVenue, DEFAULT_VENUE } from '../src/stadium/venues.js';
import { WEATHER, WEATHER_IDS, normalizeWeather } from '../src/weather/weather.js';

// ------------------------------------------------------------ rng
test('mulberry32: same seed, same sequence; different seed, different', () => {
  const a = mulberry32(42), b = mulberry32(42), c = mulberry32(43);
  const sa = Array.from({ length: 50 }, a), sb = Array.from({ length: 50 }, b), sc = Array.from({ length: 50 }, c);
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
  assert.ok(sa.every((x) => x >= 0 && x < 1));
});
test('mulberry32 is roughly uniform', () => {
  const r = mulberry32(7); let s = 0; const N = 20000;
  for (let i = 0; i < N; i++) s += r();
  assert.ok(Math.abs(s / N - 0.5) < 0.01);
});
test('toSeed accepts numbers and strings stably', () => {
  assert.equal(toSeed(12), 12);
  assert.equal(toSeed('12'), 12);
  assert.equal(toSeed('abc'), toSeed('abc'));
  assert.notEqual(toSeed('abc'), toSeed('abd'));
  assert.equal(toSeed(-1), 4294967295);
});
test('shared rand repeats after seedRandom and is unaffected by forks', () => {
  seedRandom(99);
  const a = [rand(), rand(), rand()];
  assert.equal(getSeed(), 99);
  seedRandom(99);
  const fork = forkRng(99, 'bot');
  fork(); fork();
  const b = [rand(), rand(), rand()];
  assert.deepEqual(a, b);
  assert.equal(drawCount(), 3);
  unseedRandom();
  assert.equal(getSeed(), null);
  const r = randomSeed();
  assert.ok(Number.isInteger(r) && r >= 0 && r < 2 ** 32);
});
test('forkRng streams differ by salt', () => {
  assert.notEqual(forkRng(5, 'a')(), forkRng(5, 'b')());
});

// ------------------------------------------------------------ event log
test('EventLog round-trips through JSON and validates', () => {
  const log = new EventLog({ seed: 5, cfg: { user: 'IND', overs: 2 }, build: 'v7.0' });
  log.input(3, 'kd', 'd'); log.input(10, 'ku', 'd'); log.input(10, 'pd', 0); log.input(40, 'ck', '#x > button:nth-child(2)');
  log.ball({ over: 0, ball: 1, runs: 4 });
  log.finish({ text: 'IND won by 3 wickets' }, 1234);
  const p = parseLog(log.serialize());
  assert.ok(p.ok);
  assert.equal(p.log.seed, 5);
  assert.equal(p.log.v, LOG_VERSION);
  assert.equal(p.log.balls[0].n, 1);
  assert.equal(p.log.ticks, 1234);
});
test('EventLog rejects unknown kinds and a missing seed, and caps size', () => {
  assert.throws(() => new EventLog({ cfg: {} }));
  const log = new EventLog({ seed: 1 });
  assert.equal(log.input(0, 'zz', 1), false);
  for (let i = 0; i < MAX_INPUTS + 5; i++) log.input(i, 'kd', 'a');
  assert.equal(log.inputs.length, MAX_INPUTS);
  assert.ok(log.truncated);
});
test('parseLog refuses bad, old and out-of-order logs without throwing', () => {
  assert.equal(parseLog('nope').ok, false);
  assert.equal(parseLog('[]').ok, false);
  assert.equal(parseLog({ v: 99, seed: 1, cfg: {}, env: {}, inputs: [], balls: [] }).ok, false);
  assert.equal(parseLog({ v: 1, seed: 1, cfg: {}, env: {}, inputs: [[5, 'kd', 'a'], [2, 'ku', 'a']], balls: [] }).ok, false);
  assert.equal(parseLog({ v: 1, seed: 1, cfg: {}, env: {}, inputs: [[1, 'bad', 'a']], balls: [] }).ok, false);
  assert.equal(parseLog({ v: 1, seed: 1, cfg: {}, env: {}, inputs: [], balls: [] }).ok, true);
});
test('Replayer hands each input back once, at or after its tick', () => {
  const r = new Replayer({ inputs: [[2, 'kd', 'a'], [2, 'pd', 0], [5, 'ku', 'a']] });
  assert.deepEqual(r.due(1), []);
  assert.equal(r.due(2).length, 2);
  assert.equal(r.remaining, 1);
  assert.equal(r.due(100).length, 1);
  assert.ok(r.done);
});
test('fingerprint changes when a ball changes', () => {
  const a = new EventLog({ seed: 1 }); a.ball({ runs: 1 });
  const b = new EventLog({ seed: 1 }); b.ball({ runs: 2 });
  assert.notEqual(fingerprint(a.toJSON()), fingerprint(b.toJSON()));
  const c = new EventLog({ seed: 9 }); c.ball({ runs: 1 });
  assert.equal(fingerprint(a.toJSON()), fingerprint(c.toJSON()));
});
test('saveLog/loadLog use the storage given and survive failures', () => {
  const mem = new Map();
  const ok = { setItem: (k, v) => mem.set(k, v), getItem: (k) => mem.get(k) ?? null };
  const log = new EventLog({ seed: 3 }); log.ball({ runs: 6 }); log.finish({ text: 'Tie' }, 10);
  assert.ok(saveLog(ok, log));
  const l = loadLog(ok);
  assert.ok(l.ok);
  assert.match(describeLog(l.log), /1 ball · Tie · seed 3/);
  const full = { setItem() { throw new Error('quota'); }, getItem() { throw new Error('denied'); } };
  assert.equal(saveLog(full, log), false);
  assert.equal(loadLog(full).ok, false);
  assert.equal(loadLog({ getItem: () => null }).ok, false);
});

// ------------------------------------------------------------ quality
test('tier table: Standard is the v6.6.2 look, tiers never exceed pixel ratio 2, Low is lighter', () => {
  assert.deepEqual(TIERS, ['low', 'standard', 'high']);
  assert.equal(QUALITY.standard.pixelRatioCap, 2);
  assert.equal(QUALITY.standard.shadowMap, 2048);
  assert.equal(QUALITY.standard.crowd, 1);
  for (const t of TIERS) { assert.ok(QUALITY[t].pixelRatioCap <= 2); assert.ok(QUALITY[t].crowd > 0 && QUALITY[t].crowd <= 1); }
  assert.ok(QUALITY.low.shadowMap < QUALITY.standard.shadowMap);
  assert.ok(QUALITY.low.crowd < QUALITY.standard.crowd);
});
test('normalise and pixelRatioFor', () => {
  assert.equal(normalizeQuality('nonsense'), 'auto');
  assert.equal(normalizeQuality('low'), 'low');
  assert.equal(normalizeTier('auto'), 'standard');
  assert.equal(pixelRatioFor('standard', 3), 2);
  assert.equal(pixelRatioFor('low', 2), 1);
  assert.equal(pixelRatioFor('standard', 1.25), 1.25);
  assert.equal(pixelRatioFor('standard', NaN), 1);
  assert.equal(pixelRatioFor('standard', 0.5), 1);
});
test('autoPick: M-series Standard, software renderer or phone Low, unknown Standard', () => {
  assert.equal(autoPick({ renderer: 'ANGLE (Apple, Apple M2, OpenGL 4.1)' }), 'standard');
  assert.equal(autoPick({ renderer: 'Google SwiftShader' }), 'low');
  assert.equal(autoPick({ mobile: true, renderer: 'Apple GPU' }), 'low');
  assert.equal(autoPick({}), 'standard');
  assert.equal(autoPick({ renderer: 'Intel(R) UHD Graphics 620' }), 'low');
  assert.equal(autoPick({ cores: 2 }), 'low');
});
function run(state, tier, ms, seconds, ceiling = 'standard', dt = 0.5) {
  const log = [];
  for (let t = 0; t < seconds; t += dt) {
    const r = autoStep(state, { dt, ms, tier, ceiling });
    state = r.state; tier = r.tier; if (r.changed) log.push([t, r.changed, tier]);
  }
  return { state, tier, log };
}
test('autoStep lowers after sustained slow frames, not after a short hiccup', () => {
  let r = run(newAutoState(), 'standard', 30, 2); // 2 s slow: no change
  assert.equal(r.tier, 'standard');
  r = run(newAutoState(), 'standard', 30, 6);
  assert.equal(r.tier, 'low');
  assert.equal(r.log.length, 1);
});
test('autoStep hysteresis: a flapping series never changes more than the cooldown allows', () => {
  let state = newAutoState(), tier = 'standard', changes = 0;
  for (let i = 0; i < 400; i++) { // 0.5 s steps, 100 s, alternating 4 s slow / 4 s fast
    const ms = Math.floor(i / 8) % 2 === 0 ? 30 : 10;
    const r = autoStep(state, { dt: 0.5, ms, tier, ceiling: 'standard' });
    state = r.state; tier = r.tier; if (r.changed) changes++;
  }
  assert.ok(changes <= 100 / AUTO.cooldownS + 1);
});
test('autoStep raises only after a long calm, once, and never above the ceiling', () => {
  let r = run(newAutoState(), 'low', 12, 20);
  assert.equal(r.tier, 'low');
  r = run(newAutoState(), 'low', 12, 40);
  assert.equal(r.tier, 'standard');
  r = run(r.state, 'standard', 12, 200, 'standard');
  assert.equal(r.tier, 'standard'); // ceiling
  // once raised and then slow again, it comes back down and will not be raised a second time
  let s = run(newAutoState(), 'low', 12, 40);
  s = run(s.state, 'standard', 30, 10);
  assert.equal(s.tier, 'low');
  s = run(s.state, 'low', 12, 200);
  assert.equal(s.tier, 'low');
});
test('autoStep never goes below low', () => {
  const r = run(newAutoState(), 'low', 60, 100);
  assert.equal(r.tier, 'low');
});

// ------------------------------------------------------------ perf overlay maths
test('FrameStats average, worst and percentile over a rolling window', () => {
  const s = new FrameStats(5);
  [10, 10, 10, 10, 50].forEach((x) => s.push(x));
  assert.equal(s.avg, 18);
  assert.equal(s.worst, 50);
  assert.equal(s.percentile(50), 10);
  assert.equal(s.percentile(100), 50);
  s.push(10); // window of 5: the first 10 drops out
  assert.equal(s.count, 5);
  s.push(NaN); s.push(-3);
  assert.equal(s.count, 5);
  assert.equal(new FrameStats().avg, 0);
  assert.equal(new FrameStats().fps, 0);
});
test('holds60', () => {
  const ok = new FrameStats(); for (let i = 0; i < 100; i++) ok.push(16.6);
  assert.ok(holds60(ok));
  const bad = new FrameStats(); for (let i = 0; i < 100; i++) bad.push(i % 10 === 0 ? 60 : 16);
  assert.equal(holds60(bad), false);
  assert.equal(holds60(new FrameStats()), false);
});
test('LatencyTracker: first mark wins, resolve gives ms and clears', () => {
  const l = new LatencyTracker();
  l.mark('swing', 100); l.mark('swing', 105);
  assert.equal(l.resolve('swing', 120), 20);
  assert.equal(l.resolve('swing', 130), null);
  l.mark('swing', 200); l.resolve('swing', 240);
  assert.equal(l.avg('swing'), 30);
  assert.equal(l.worst('swing'), 40);
  assert.equal(l.last('release'), null);
});
test('overlayLines includes fps, tier and latencies', () => {
  const s = new FrameStats(); s.push(16); s.push(18);
  const lines = overlayLines(s, new LatencyTracker(), { tier: 'standard', setting: 'auto', pixelRatio: 2, dprRaw: 2, seed: 7, tick: 99 });
  assert.match(lines[0], /fps/);
  assert.match(lines[1], /tier standard \(setting auto\)/);
  assert.match(lines[4], /seed 7 {3}tick 99/);
});

// ------------------------------------------------------------ registries
test('venue registry: eighty unique, complete venues', () => {
  assert.equal(VENUES.length, 80);
  assert.equal(new Set(VENUE_IDS).size, 80);
  for (const city of ['Dharamsala', 'Durham', 'Galle', 'Mount Maunganui', 'Adelaide', 'Hobart', 'Gwadar', 'Sylhet', 'Malahide', 'Queenstown', 'Bulawayo', 'Gros Islet', 'Kingstown', 'Dubai']) assert.ok(VENUES.some((v) => v.city === city), city);
  for (const city of ['Kolkata', 'London', 'Melbourne', 'Sydney', 'Cape Town', 'Christchurch', 'Manchester', 'Colombo']) assert.ok(VENUES.some((v) => v.city === city), city);
  assert.ok(VENUES.some((v) => v.country === 'Barbados'));
  assert.ok(VENUES.some((v) => v.city === 'Mumbai'));
  for (const v of VENUES) assert.deepEqual(validateVenue(v), [], v.id);
});
test('validateVenue catches broken entries', () => {
  const v = structuredClone(VENUES[0]);
  v.conditions.pace = 2; v.defaultTime = 'noon'; v.weather = ['hail'];
  const bad = validateVenue(v);
  assert.ok(bad.length >= 3);
  assert.ok(validateVenue(null).length > 0);
});
test('venue helpers: normalise, resolve random, lookup', () => {
  assert.equal(normalizeVenue('xx'), DEFAULT_VENUE);
  assert.equal(normalizeVenue('random'), 'random');
  assert.equal(normalizeVenue('mumbai'), 'mumbai');
  assert.equal(resolveVenue('mumbai'), 'mumbai');
  assert.equal(resolveVenue('random', () => 0), VENUES[0].id);
  assert.equal(resolveVenue('random', () => 0.9999), VENUES[VENUES.length - 1].id);
  assert.equal(venueById('colombo').city, 'Colombo');
  assert.equal(venueById('nope'), null);
});
test('venue pitch character is plausible (Barbados quick, Colombo slow and turning, Christchurch swings)', () => {
  const g = (id) => venueById(id).conditions;
  assert.ok(g('barbados').pace > g('colombo').pace);
  assert.ok(g('colombo').turn > g('barbados').turn);
  assert.ok(g('christchurch').swing > g('melbourne').swing);
});
test('weather registry: clear matches the v6.6.2 scene, every entry complete, every venue weather valid', () => {
  assert.deepEqual(WEATHER.clear.fog, { near: 90, far: 220 });
  assert.equal(WEATHER.clear.light.sun, 1);
  for (const id of WEATHER_IDS) {
    const w = WEATHER[id];
    assert.equal(w.id, id);
    assert.ok(w.label && w.light.sun > 0 && w.light.hemi > 0 && w.fog.far > w.fog.near && w.rain >= 0 && w.rain <= 1);
  }
  assert.equal(normalizeWeather('hail'), 'clear');
  assert.equal(normalizeWeather('fog'), 'fog');
  assert.equal(normalizeWeather('fog', ['clear']), 'clear');
});

// ------------------------------------------------------------ asset manifest
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}
test('ASSET_MANIFEST.md lists every file in public/ and nothing that is missing', () => {
  const root = path.resolve(import.meta.dirname, '..');
  const pub = path.join(root, 'public'); // git does not keep an empty folder, so a fresh checkout has no public/
  const files = (fs.existsSync(pub) ? walk(pub) : []).map((f) => path.relative(root, f).split(path.sep).join('/'));
  const md = fs.readFileSync(path.join(root, 'ASSET_MANIFEST.md'), 'utf8');
  const listed = [...md.matchAll(/^\|\s*`(public\/[^`]+)`/gm)].map((m) => m[1]);
  for (const f of files) assert.ok(listed.includes(f), `${f} is not in ASSET_MANIFEST.md`);
  for (const f of listed) assert.ok(files.includes(f), `${f} is in the manifest but not in public/`);
  assert.equal(files.length, 0, 'v8.6: no third-party asset ships; add a manifest row (and licence) before adding one');
});

test('v8.34: Xbox, phones and tablets start Low; a desktop does not', () => {
  const xbox = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox One) AppleWebKit/537.36 Edge/44.18363';
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';
  assert.equal(startsLowUa(xbox), true);
  assert.equal(isMobileUa(xbox), false);
  assert.equal(startsLowUa(iphone), true);
  assert.equal(startsLowUa(mac), false);
  assert.equal(startsLowUa(undefined), false);
  assert.equal(autoPick({ xbox: true, renderer: 'AMD Radeon' }), 'low');
  assert.equal(autoPick({ xbox: false, renderer: 'AMD Radeon' }), 'standard');
});

test('v8.34: Low renders at 1.0 normally and up to 1.5 on a phone; Standard is unchanged', () => {
  assert.equal(pixelRatioFor('low', 3), 1);
  assert.equal(pixelRatioFor('low', 3, true), MOBILE_LOW_CAP);
  assert.equal(pixelRatioFor('low', 1.25, true), 1.25);
  assert.equal(pixelRatioFor('standard', 3, true), 2);
  assert.equal(pixelRatioFor('standard', 3), 2);
});

test('v8.34: a device that starts Low is still lowered by slow frames (nowhere to go) and raised by fast ones, once', () => {
  let st = newAutoState(), tier = 'low', raised = 0;
  for (let i = 0; i < 40; i++) { const r = autoStep(st, { dt: 1, ms: 8, tier }); st = r.state; tier = r.tier; if (r.changed === 'raise') raised++; }
  assert.equal(tier, 'standard');
  assert.equal(raised, 1);
  for (let i = 0; i < 40; i++) { const r = autoStep(st, { dt: 1, ms: 30, tier }); st = r.state; tier = r.tier; }
  assert.equal(tier, 'low');
  assert.equal(autoStep(newAutoState(), { dt: 10, ms: 40, tier: 'low' }).changed, null);
});
