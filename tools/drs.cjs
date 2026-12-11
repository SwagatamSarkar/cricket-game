// v8.4 DRS check. Plays matches headless (the test bots bat and bowl), optionally presses R in every review prompt (USER_R=1), and
// reports the reviews, the lbw and caught-behind counts and the wickets. Needs `npx vite preview --port 5199`.
// Usage: PORT=5199 DIFFS=medium SEED=3 OVERS=5 [USER_R=1] [V8OFF=drs] node tools/drs.cjs 30
const { chromium } = require('playwright');
const M = +process.argv[2] || 20, OVERS = +process.env.OVERS || 5, SEED = +process.env.SEED || 1, DIFF = process.env.DIFFS || 'medium';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&seed=${SEED}`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  const out = await page.evaluate(async ([M, OVERS, DIFF, V8OFF, USER_R]) => {
    const c = window.__cricket, d = c.dbg;
    d.noRender = true; d.fixedDt = 1 / 60; d.stepsPerTick = 120; d.fx = false; d.skipIntro = true; d.skipOutro = true; d.autoplay = true;
    d.botSigma = 0.045; d.botBias = 0.0; d.pDefend = 0.15;
    if (V8OFF) d.v8off = Object.fromEntries(V8OFF.split(',').map((k) => [k, true]));
    d.drsLog = [];
    if (USER_R) setInterval(() => { if (c.state === 'review') window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r' })); }, 20);
    const tot = { balls: 0, wk: 0, lbw: 0, cb: 0, runs: 0 };
    for (let m = 0; m < M; m++) {
      d.toss = { userWins: true, decision: m % 2 ? 'bowl' : 'bat' }; d.log.length = 0;
      c.start({ user: 'IND', opp: 'AUS', overs: OVERS, time: 'day', difficulty: DIFF, crowd: 'off', marker: 'auto', pace: 'quick', motion: 'full', drs: V8OFF && V8OFF.includes('drs') ? 'off' : 'on' });
      const t0 = Date.now();
      while (Date.now() - t0 < 240000) { await new Promise((r) => setTimeout(r, 100)); if (c.match && c.match.isOver && c.state === 'finished') break; }
      for (const b of d.log) { tot.balls++; tot.runs += b.runs; if (b.wicket) { tot.wk++; if (b.how === 'lbw') tot.lbw++; if (b.how === 'caught behind') tot.cb++; } }
    }
    return { tot, drs: d.drsLog };
  }, [M, OVERS, DIFF, process.env.V8OFF || '', !!process.env.USER_R]);
  const L = out.drs, n = (f) => L.filter(f).length;
  const begin = L.filter((x) => x.what === 'begin'), rev = L.filter((x) => x.what === 'review'), acc = n((x) => x.what === 'accept');
  const by = (k, f) => begin.filter((x) => x.kind === k && f(x)).length;
  console.log(`\n${M} matches, ${DIFF}, seed ${SEED}${process.env.V8OFF ? ', V8OFF=' + process.env.V8OFF : ''}${process.env.USER_R ? ', user presses R' : ''}`);
  console.log(`  balls ${out.tot.balls}  RR ${(out.tot.runs / out.tot.balls * 6).toFixed(2)}  wickets ${out.tot.wk}  lbw ${out.tot.lbw}  caught behind ${out.tot.cb}`);
  console.log(`  review windows ${begin.length}: lbw ${by('lbw', () => true)} (given out ${by('lbw', (x) => x.onField)}), edge ${by('edge', () => true)} (given out ${by('edge', (x) => x.onField)})`);
  console.log(`  reviews taken ${rev.length} (bat ${rev.filter((x) => x.side === 'bat').length}, field ${rev.filter((x) => x.side === 'field').length}), accepted ${acc}`);
  console.log(`  overturned ${rev.filter((x) => x.result === 'overturned').length}, stands ${rev.filter((x) => x.result === 'stands' && !x.umpiresCall).length}, umpire's call ${rev.filter((x) => x.umpiresCall).length}`);
  console.log('  errors:', errs.length ? [...new Set(errs)].slice(0, 5) : 'none');
  await browser.close();
})();
