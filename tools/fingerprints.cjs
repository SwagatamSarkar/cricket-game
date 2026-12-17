// v8.24 safety net (roadmap item 5): plays a fixed set of seeded scenarios headless and compares a fingerprint of each with
// tools/fingerprints.json. A pure refactor must leave every one identical. Exits 1 on any difference or page error.
// Needs `npm run build && npx vite preview --port 5199` (never rebuild dist while this runs).
// Usage: node tools/fingerprints.cjs            compare with tools/fingerprints.json
//        WRITE=1 node tools/fingerprints.cjs    record the current build as the reference
//        ONLY=name[,name] node tools/fingerprints.cjs   run some scenarios (never combined with WRITE)
// A fingerprint is a hash of the run log (every ball, the result, the tick count, every logged input) plus per-scenario extras
// (the DRS log, the sim bar's totals, the nets deliveries). Same build and seed give the same value.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, 'fingerprints.json');
const BASE = `http://localhost:${process.env.PORT || 5199}/?nosplash`;
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
if (process.env.WRITE && ONLY) throw new Error('WRITE needs every scenario: do not set ONLY');

const CFG = { user: 'IND', opp: 'AUS', overs: 3, time: 'day', difficulty: 'medium', crowd: 'off', marker: 'auto', pace: 'quick', motion: 'full' };
// kind: match (autoplay bots) | human (scripted key and pointer events) | sim | drs | series | tournament | nets-bat | nets-bowl | challenge
const SCENARIOS = [
  { name: 'quick-bat-classic', seed: 101, kind: 'match', decision: 'bat', cam: 'classic', cfg: {} },
  { name: 'quick-bowl-classic', seed: 102, kind: 'match', decision: 'bowl', cam: 'classic', cfg: {} },
  { name: 'broadcast-bat-broadcast', seed: 103, kind: 'match', decision: 'bat', cam: 'broadcast', cfg: { pace: 'broadcast' } },
  { name: 'broadcast-bowl-broadcast', seed: 104, kind: 'match', decision: 'bowl', cam: 'broadcast', cfg: { pace: 'broadcast' } },
  { name: 'chase-hard', seed: 105, kind: 'match', decision: 'bowl', cam: 'classic', cfg: { difficulty: 'hard', overs: 4 } },
  { name: 'lefties-eng-pak', seed: 106, kind: 'match', decision: 'bat', cam: 'classic', cfg: { user: 'ENG', opp: 'PAK' } },
  { name: 'human-keys-classic', seed: 107, kind: 'human', cam: 'classic', cfg: { overs: 2 } },
  { name: 'human-keys-broadcast', seed: 108, kind: 'human', cam: 'broadcast', cfg: { overs: 2, pace: 'broadcast' } },
  { name: 'drs-review', seed: 209, kind: 'drs', decision: 'bat', cam: 'classic', cfg: { overs: 5, drs: 'on' } },
  { name: 'sim-over-and-innings', seed: 110, kind: 'sim', decision: 'bat', cam: 'classic', cfg: { overs: 4 } },
  { name: 'series-match', seed: 111, kind: 'series', decision: 'bat', cam: 'classic', cfg: {} },
  { name: 'tournament-match', seed: 115, kind: 'tournament', decision: 'bat', cam: 'classic', cfg: {} },
  { name: 'nets-bat', seed: 112, kind: 'nets-bat', cam: 'classic', cfg: {} },
  { name: 'nets-bowl', seed: 113, kind: 'nets-bowl', cam: 'classic', cfg: {} },
  { name: 'challenge', seed: 114, kind: 'challenge', cam: 'classic', cfg: {} },
].filter((s) => !ONLY || ONLY.includes(s.name));

// Runs in the page. Returns { log, extra, state, over, bad, lefties } or { error }.
async function inPage([sc, base, v8off]) {
  const c = window.__cricket, d = c.dbg;
  if (v8off) d.v8off = Object.fromEntries(v8off.split(',').map((k) => [k, true])); // V8OFF=learn: prove a switch restores the reference
  const cfg = { ...base, ...sc.cfg };
  const render = false;
  d.noRender = !render; d.fixedDt = 1 / 60; d.stepsPerTick = 60; d.fx = false; d.skipIntro = true; d.skipOutro = true;
  d.botSigma = 0.045; d.botBias = 0.0; d.pDefend = 0.15;
  d.log.length = 0;
  c.setCamera(sc.cam);
  const wait = async (ok, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { await new Promise((r) => setTimeout(r, 100)); if (ok()) return true; } return false; };
  const key = (t, k) => window.dispatchEvent(new KeyboardEvent(t, { key: k }));
  const done = () => c.match && c.match.isOver && c.state === 'finished';
  const extra = {};
  let lefties = 0;
  const seeLefty = () => { try { const b = c.batter; if (b && (b.hand === 'L' || b.left === true)) lefties++; } catch { /* hook is best effort */ } };

  if (sc.kind === 'human') {
    d.autoplay = false;
    let h = 99; const hr = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    let held = null, next = 0, swung = false;
    d.afterTick = () => {
      const tk = c.simTick, st = c.state;
      if (tk < next) return;
      if (st === 'toss') { key('keydown', '1'); key('keyup', '1'); key('keydown', ' '); key('keyup', ' '); next = tk + 20; return; }
      if (c.match && c.match.isOver && st === 'finished') return;
      if (st === 'pick' || st === 'aim' || st === 'finished') { key('keydown', ' '); key('keyup', ' '); next = tk + 15 + Math.floor(hr() * 10); return; }
      if (st === 'review') { key('keydown', 'r'); key('keyup', 'r'); next = tk + 10; return; }
      if (st === 'bowling' && c.userBatting) {
        if (!held && hr() < 0.3) { held = ['d', 'a', 'w', 's'][Math.floor(hr() * 4)]; key('keydown', held); }
        const b = c.ball;
        if (!swung && b.z > -2.2 + hr() * 0.6 - 3) { swung = true; window.dispatchEvent(new PointerEvent('pointerdown', { button: 0 })); }
      } else { swung = false; if (held) { key('keyup', held); held = null; } }
    };
    c.start(cfg, { seed: sc.seed });
    await wait(done, 600000);
  } else if (sc.kind === 'nets-bat' || sc.kind === 'nets-bowl') {
    d.autoplay = true;
    c.menu.config; // touch: the nets read the menu's own settings
    const bowl = sc.kind === 'nets-bowl';
    let balls = 0;
    let left = false;
    d.afterTick = () => { balls = d.log.length; if (balls >= 18 && !left) { left = true; key('keydown', 'Escape'); key('keyup', 'Escape'); } }; // once, on a tick: the harness's polling must not change the log
    // nets take a seed through their own options
    const startNets = c.startPractice;
    startNets(cfg, bowl ? 'bowl' : 'bat', { seed: sc.seed });
    await wait(() => d.log.length >= 18, 300000);
    extra.netsBalls = d.log.length;
  } else if (sc.kind === 'challenge') {
    d.autoplay = true;
    const ok = c.startChallenge('bat-start', { seed: sc.seed });
    if (ok === false) return { error: 'no challenge bat-start' };
    await wait(() => c.challengeResult, 120000);
    extra.result = c.challengeResult && JSON.stringify(c.challengeResult);
  } else {
    d.autoplay = true;
    d.toss = { userWins: true, decision: sc.decision };
    if (sc.kind === 'drs') {
      d.drsLog = [];
      d.afterTick = () => { if (c.state === 'review') { key('keydown', 'r'); key('keyup', 'r'); } };
    }
    if (sc.kind === 'sim') {
      let o = false, i = false;
      d.afterTick = () => {
        const tk = c.simTick;
        if (!o && tk >= 400 && c.state === 'runup') { o = true; key('keydown', 'o'); key('keyup', 'o'); }
        if (!i && tk >= 3000 && c.state === 'runup') { i = true; key('keydown', 'i'); key('keyup', 'i'); }
      };
    }
    if (sc.kind === 'series') {
      c.menu.go('series');
      const btn = document.getElementById('m-sr-play');
      btn.click();           // creates the series
      btn.click();           // plays match 1 with the menu's settings
      // the menu's own config applies here, so overwrite what matters through a dedicated start below if the series did not start
      await new Promise((r) => setTimeout(r, 200));
      extra.seriesStarted = !!(c.series && c.series.id);
    } else if (sc.kind === 'tournament') {
      c.menu.go('tournament');
      const btn = document.getElementById('m-tn-play');
      btn.click();           // creates the tournament (the page's ?seed= fixes the draw)
      btn.click();           // plays its first match with the menu's settings
      await new Promise((r) => setTimeout(r, 200));
      extra.tournamentStarted = !!(c.tournament && c.cfg && c.cfg.tournament === c.tournament.id);
      extra.fixture = c.cfg && c.cfg.fixture;
    } else {
      c.start(cfg, { seed: sc.seed });
    }
    await wait(done, 600000);
    if (sc.kind === 'drs') extra.drs = d.drsLog.slice();
    if (sc.kind === 'series') extra.series = c.series ? JSON.stringify(c.series.matches) : null;
    if (sc.kind === 'tournament') extra.tournament = c.tournament ? JSON.stringify([c.tournament.fixtures.filter((f) => f.result).map((f) => [f.id, f.venue, f.result.winner]), c.tournament.userResults]) : null;
  }
  d.afterTick = null;
  return { log: c.lastLog, extra, state: c.state, over: !!(c.match && c.match.isOver), bad: c.badChanges, lefties, dbgLen: d.log.length, drsN: sc.kind === 'drs' ? (d.drsLog || []).length : 0 };
}

function hash(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const got = {}, problems = [];
  for (const sc of SCENARIOS) {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push('page error: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text() + (m.location().url || ''))) errs.push('console error: ' + m.text()); });
    await page.goto(`${BASE}&seed=${sc.seed}`);
    await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
    const t0 = Date.now();
    let r;
    try { r = await page.evaluate(inPage, [sc, CFG, process.env.V8OFF || '']); } catch (e) { r = { error: e.message }; }
    await page.close();
    if (r.error) { problems.push(`${sc.name}: ${r.error}`); console.log(sc.name.padEnd(28), 'ERROR', r.error); continue; }
    for (const e of errs) problems.push(`${sc.name}: ${e}`);
    for (const b of r.bad || []) problems.push(`${sc.name}: unlisted state change ${b.from} -> ${b.to} at tick ${b.tick}`);
    const L = r.log;
    if (!L) { problems.push(`${sc.name}: no log`); continue; }
    const finished = sc.kind.startsWith('nets') || sc.kind === 'challenge' ? true : r.over;
    if (!finished) problems.push(`${sc.name}: did not finish (state ${r.state})`);
    if (sc.kind === 'tournament' && !r.extra.tournamentStarted) problems.push(`${sc.name}: the tournament did not start`);
    if (sc.kind === 'series' && !r.extra.seriesStarted) problems.push(`${sc.name}: the series did not start`);
    if (sc.kind === 'drs' && !r.drsN) problems.push(`${sc.name}: no DRS activity (the scenario no longer tests a review)`);
    const fp = hash(JSON.stringify([L.balls, L.result, L.ticks, L.inputs, r.extra, r.dbgLen]));
    got[sc.name] = { fp, balls: L.balls.length, inputs: L.inputs.length, ticks: L.ticks };
    console.log(sc.name.padEnd(28), fp, `balls ${L.balls.length} inputs ${L.inputs.length} ticks ${L.ticks}`, `(${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  await browser.close();
  if (process.env.WRITE) {
    if (problems.length) { for (const p of problems) console.log('FAIL', p); console.log('not written'); process.exit(1); }
    fs.writeFileSync(FILE, JSON.stringify(got, null, 2) + '\n');
    console.log('wrote', FILE);
    return;
  }
  const ref = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  for (const [k, v] of Object.entries(got)) {
    if (!ref[k]) problems.push(`${k}: not in the reference`);
    else if (ref[k].fp !== v.fp) problems.push(`${k}: ${ref[k].fp} -> ${v.fp} (balls ${ref[k].balls} -> ${v.balls}, inputs ${ref[k].inputs} -> ${v.inputs}, ticks ${ref[k].ticks} -> ${v.ticks})`);
  }
  if (!ONLY) for (const k of Object.keys(ref)) if (!got[k]) problems.push(`${k}: in the reference but not run`);
  if (problems.length) { for (const p of problems) console.log('FAIL', p); process.exit(1); }
  console.log('PASS: every fingerprint identical');
})().catch((e) => { console.error(e); process.exit(1); });
