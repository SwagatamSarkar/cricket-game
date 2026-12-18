// v7.8 balance tool. Plays whole matches headless (noRender, fixed step, seeded) with the test bots and reports
// boundary share, run rate, wickets and dots per side. Needs `npm run build && npx vite preview --port 5199`.
// Usage: node tools/balance.cjs [matches=20] ; env DIFFS=easy,medium,hard OVERS=5 PLAN=loose|tight|both SEED=1 JSON=out.json
// PLAN sets the test bot's line and length (loose: picks its own; tight: always off stump, good length). METER sets its
// release apart from that: a meter position 0..1 (0.72 is the sweet spot) or `random`. Default: random when loose, 0.72
// when tight.
// Match m is seeded SEED*1000+m, so the same build gives the same numbers. BASELINE=tools/balance-baseline.json warns where
// they moved (it never fails the run for that); WRITE_BASELINE=1 with BASELINE saves this run as the new baseline.
const { chromium } = require('playwright');
const M = +process.argv[2] || 20, OVERS = +process.env.OVERS || 5;
const DIFFS = (process.env.DIFFS || 'easy,medium,hard').split(',');
const PLANS = process.env.PLAN === 'both' ? ['loose', 'tight'] : [process.env.PLAN || 'loose'];
const SEED = +process.env.SEED || 1;
const METER = process.env.METER || '';
if (METER && METER !== 'random' && !(+METER >= 0 && +METER <= 1)) throw new Error('METER must be random or 0..1');
// a fixed rotation, not a random ground, so adding grounds to the game does not move the baseline; each gets both batting orders
const GROUNDS = ['kolkata', 'london', 'melbourne', 'sydney', 'capetown', 'christchurch', 'barbados', 'mumbai', 'manchester', 'colombo'];

const stat = (balls) => {
  const n = balls.length, legal = balls.filter((b) => b.extra !== 'wide' && b.extra !== 'noball').length || 1;
  const runs = balls.reduce((a, b) => a + b.runs, 0);
  const four = balls.filter((b) => b.runs === 4 && !b.extra).length, six = balls.filter((b) => b.runs === 6 && !b.extra).length;
  const hows = {}; balls.filter((b) => b.wicket).forEach((b) => { const h = String(b.how || '?').split(' ')[0]; hows[h] = (hows[h] || 0) + 1; });
  const wk = balls.filter((b) => b.wicket).length, dots = balls.filter((b) => b.runs === 0 && !b.wicket && !b.extra).length;
  const edges = balls.filter((b) => b.shot === 'edge').length, edgeOut = balls.filter((b) => b.shot === 'edge' && b.wicket).length;
  const turned = balls.filter((b) => b.res && b.res.tb).length, risky = balls.filter((b) => b.res && b.res.a > b.res.s).length; // v8.3
  return { turned, risky, edges: edges / n, edgeOut, balls: n, runs, rr: runs / legal * 6, bdry: (four + six) / n, sixes: six / n, dots: dots / n, hows, wk, ballsPerWk: wk ? n / wk : null };
};
const merge = (arrs) => stat(arrs.flat());

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const out = {};
  for (const plan of PLANS) for (const diff of DIFFS) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&seed=${SEED}`);
    await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
    const res = await page.evaluate(async ([diff, plan, M, OVERS, TUNE, V8OFF, NOSPREAD, SEED, GROUNDS, METER]) => {
      const c = window.__cricket, d = c.dbg;
      c.setCamera('classic'); // the camera changes the timing window, so it is fixed here whatever the game's default is
      d.noRender = true; d.fixedDt = 1 / 60; d.stepsPerTick = 120; d.fx = false; d.skipIntro = true; d.skipOutro = true; d.autoplay = true;
      d.botSigma = 0.045; d.botBias = 0.0; d.pDefend = 0.15;
      if (TUNE) d.aiTune = TUNE;
      if (NOSPREAD) d.noSpread = true;   // v8.0.1 A/B: the old per-style table, no spread
      if (V8OFF) d.v8off = Object.fromEntries(V8OFF.split(',').map((k) => [k, true])); // v8.0 A/B: fit, timing, mishit
      d.bowlPlan = plan === 'tight' ? { line: 'off', length: 'good' } : null;
      const meter = METER || (plan === 'tight' ? '0.72' : 'random');
      d.meterPos = meter === 'random' ? undefined : +meter;
      const rows = [];
      for (let m = 0; m < M; m++) {
        // first half of the matches: user bats first (AI bowls first); second half: user bowls first
        const userBatFirst = m % 2 === 0;
        d.toss = { userWins: true, decision: userBatFirst ? 'bat' : 'bowl' };
        d.log.length = 0;
        let split = null; const prev = c.match, t0 = Date.now();
        d.afterTick = () => { if (split === null && c.match !== prev && c.match && c.match.isChase) split = d.log.length; }; // on the tick, so no chase ball is counted in the first innings
        c.start({ user: 'IND', opp: 'AUS', overs: OVERS, time: 'day', difficulty: diff, crowd: 'off', marker: 'auto', pace: 'quick', motion: 'full', venue: GROUNDS[Math.floor(m / 2) % GROUNDS.length] }, { seed: SEED * 1000 + m });
        while (Date.now() - t0 < 240000) {
          await new Promise((r) => setTimeout(r, 100));
          if (c.match !== prev && c.match && c.match.isOver && c.state === 'finished') break;
        }
        const log = d.log.slice();
        const inn1 = log.slice(0, split === null ? log.length : split), inn2 = split === null ? [] : log.slice(split);
        rows.push({ userBatFirst, userBat: userBatFirst ? inn1 : inn2, aiBat: userBatFirst ? inn2 : inn1, over: !!(c.match && c.match.isOver), result: c.match && c.match.result ? String(c.match.result.outcome || c.match.result.winner || '') : '' });
      }
      return rows;
    }, [diff, plan, M, OVERS, process.env.TUNE ? JSON.parse(process.env.TUNE) : null, process.env.V8OFF || '', !!process.env.NOSPREAD, SEED, GROUNDS, METER]);
    const done = res.filter((r) => r.over);
    const chaseRows = res.filter((r) => r.userBatFirst === false); // user bowls first, so the AI sets, user chases: not the case we want
    out[`${plan}/${diff}`] = {
      matches: res.length, finished: done.length,
      userBatting: merge(res.map((r) => r.userBat)), aiBatting: merge(res.map((r) => r.aiBat)),
      aiBattingChasing: merge(res.filter((r) => r.userBatFirst).map((r) => r.aiBat)),   // AI chases (user bowls second)
      aiBattingFirst: merge(res.filter((r) => !r.userBatFirst).map((r) => r.aiBat)),
      // v9.3: pace against spin (the log carries the bowler's kind)
      userBatPace: merge(res.map((r) => r.userBat.filter((b) => b.kind === 'pace'))), userBatSpin: merge(res.map((r) => r.userBat.filter((b) => b.kind === 'spin'))),
      aiBatPace: merge(res.map((r) => r.aiBat.filter((b) => b.kind === 'pace'))), aiBatSpin: merge(res.map((r) => r.aiBat.filter((b) => b.kind === 'spin'))),
    };
    await page.close();
  }
  const f = (x) => (x == null ? '-' : typeof x === 'number' ? (x < 3 && x % 1 ? x.toFixed(3) : x.toFixed(1)) : x);
  for (const [k, v] of Object.entries(out)) {
    console.log(`\n== ${k}  (${v.matches} matches, ${v.finished} finished)`);
    for (const side of ['userBatting', 'aiBatting', 'aiBattingChasing', 'aiBattingFirst', 'userBatPace', 'userBatSpin', 'aiBatPace', 'aiBatSpin']) {
      const s = v[side];
      console.log(`  ${side.padEnd(17)} balls ${String(s.balls).padStart(4)}  RR ${f(s.rr).padStart(5)}  boundary ${(s.bdry * 100).toFixed(1).padStart(5)}%  sixes ${(s.sixes * 100).toFixed(1).padStart(4)}%  dots ${(s.dots * 100).toFixed(1).padStart(5)}%  wk ${String(s.wk).padStart(3)}  balls/wk ${f(s.ballsPerWk).padStart(5)}  edges ${(s.edges * 100).toFixed(1).padStart(4)}% (${s.edgeOut} out)  risky ${s.risky} turned ${s.turned}  ${JSON.stringify(s.hows)}`);
    }
  }
  if (process.env.JSON) require('fs').writeFileSync(process.env.JSON, JSON.stringify(out, null, 1));
  await browser.close();
  if (process.env.BASELINE) compare(out, process.env.BASELINE);
})().catch((e) => { console.error(e); process.exit(1); });

// ---- drift from the saved numbers. A change to the simulation reshuffles every match, so small moves are noise; these
// limits are roughly two standard errors for 20 five-over matches.
function compare(out, file) {
  const fs = require('fs');
  const run = { matches: M, overs: OVERS, seed: SEED };
  const keep = (s) => ({ balls: s.balls, rr: s.rr, bdry: s.bdry, dots: s.dots, edges: s.edges, wk: s.wk });
  const results = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Object.fromEntries(['userBatting', 'aiBatting', 'aiBattingChasing'].map((side) => [side, keep(v[side])]))]));
  if (process.env.WRITE_BASELINE) { fs.writeFileSync(file, JSON.stringify({ run, results }, null, 1) + '\n'); return console.log(`\nbaseline written to ${file}`); }
  const base = JSON.parse(fs.readFileSync(file, 'utf8'));
  const warns = [], rows = [];
  if (JSON.stringify(base.run) !== JSON.stringify(run)) warns.push(`the baseline was made with ${JSON.stringify(base.run)}, this run used ${JSON.stringify(run)}: not comparable`);
  const pct = (x) => (x * 100).toFixed(1);
  for (const [k, sides] of Object.entries(results)) for (const [side, now] of Object.entries(sides)) {
    const was = base.results[k] && base.results[k][side];
    if (!was) { warns.push(`${k} ${side}: not in the baseline`); continue; }
    const move = (name, a, b, limit, show) => { if (Math.abs(b - a) > limit) warns.push(`${k} ${side}: ${name} ${show(a)} -> ${show(b)}`); };
    move('boundary %', was.bdry, now.bdry, 0.04, pct);
    move('dot %', was.dots, now.dots, 0.05, pct);
    move('edge %', was.edges, now.edges, 0.015, pct);
    move('run rate', was.rr, now.rr, 1, (x) => x.toFixed(2));
    move('wickets', was.wk, now.wk, Math.max(8, was.wk * 0.3), String);
    rows.push(`| ${k} | ${side} | ${pct(was.bdry)} → ${pct(now.bdry)} | ${pct(was.dots)} → ${pct(now.dots)} | ${pct(was.edges)} → ${pct(now.edges)} | ${was.rr.toFixed(2)} → ${now.rr.toFixed(2)} | ${was.wk} → ${now.wk} |`);
  }
  console.log('\nAgainst the baseline (approved target: boundaries 15 to 20% of legal balls, both sides):');
  console.log(warns.length ? warns.map((w) => (process.env.GITHUB_ACTIONS ? `::warning title=Balance drift::${w}` : 'WARN ' + w)).join('\n') : 'no drift beyond noise');
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, [
    '### Balance against the baseline', 'A test bot, so a guide only. Approved target: boundaries 15 to 20%. Baseline → this run.', '',
    '| run | side | boundary % | dot % | edge % | run rate | wickets |', '|---|---|---|---|---|---|---|', ...rows, '',
    warns.length ? warns.map((w) => '- ⚠️ ' + w).join('\n') : 'No drift beyond noise.', ''].join('\n'));
}
