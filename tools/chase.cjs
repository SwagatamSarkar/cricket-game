// v8.4: how the AI slogs at the end of a chase. AI chases (user bats first); buckets every AI ball by balls left and required rate.
// Usage: PORT=5199 DIFFS=medium SEED=3 OVERS=5 node tools/chase.cjs 30   (needs `npx vite preview --port 5199`)
const { chromium } = require('playwright');
const M = +process.argv[2] || 30, OVERS = +process.env.OVERS || 5, SEED = +process.env.SEED || 1;
const DIFFS = (process.env.DIFFS || 'medium').split(',');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  for (const diff of DIFFS) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&seed=${SEED}`);
    await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
    const rows = await page.evaluate(async ([diff, M, OVERS, V8OFF, TUNE]) => {
      const c = window.__cricket, d = c.dbg;
      d.noRender = true; d.fixedDt = 1 / 60; d.stepsPerTick = 120; d.fx = false; d.skipIntro = true; d.skipOutro = true; d.autoplay = true;
      d.botSigma = 0.045; d.botBias = 0.0; d.pDefend = 0.15;
      if (V8OFF) d.v8off = Object.fromEntries(V8OFF.split(',').map((k) => [k, true]));
      if (TUNE) d.aiTune = TUNE;
      const out = [];
      for (let m = 0; m < M; m++) {
        d.toss = { userWins: true, decision: 'bat' }; d.log.length = 0;
        c.start({ user: 'IND', opp: 'AUS', overs: OVERS, time: 'day', difficulty: diff, crowd: 'off', marker: 'auto', pace: 'quick', motion: 'full' });
        const t0 = Date.now();
        while (Date.now() - t0 < 240000) { await new Promise((r) => setTimeout(r, 100)); if (c.match && c.match.isOver && c.state === 'finished') break; }
        const bs = d.log.filter((b) => b.ctx);
        out.push({ balls: bs, won: c.match && c.match.result ? c.match.result.winner : null });
      }
      return out;
    }, [diff, M, OVERS, process.env.V8OFF || '', process.env.TUNE ? JSON.parse(process.env.TUNE) : null]);
    const all = rows.flatMap((r) => r.balls).filter((b) => b.extra !== 'wide' && b.extra !== 'noball');
    const buckets = {
      'all balls': () => true,
      'last 12, req>=12': (b) => b.ctx.left <= 12 && b.ctx.need / b.ctx.left * 6 >= 12,
      'last 12, req>=15': (b) => b.ctx.left <= 12 && b.ctx.need / b.ctx.left * 6 >= 15,
      'last 6, req>=12': (b) => b.ctx.left <= 6 && b.ctx.need / b.ctx.left * 6 >= 12,
      'last 12, req<8': (b) => b.ctx.left <= 12 && b.ctx.need / b.ctx.left * 6 < 8,
    };
    console.log(`\n== ${diff} seed ${SEED}  ${M} matches, AI won ${rows.filter((r) => r.won === 'opp').length}`);
    for (const [k, f] of Object.entries(buckets)) {
      const b = all.filter(f), n = b.length || 1, pc = (x) => (x / n * 100).toFixed(1).padStart(5) + '%';
      const cnt = (g) => b.filter(g).length;
      console.log(`  ${k.padEnd(18)} n ${String(b.length).padStart(4)}  swing ${pc(cnt((x) => x.ctx.swing))} loft ${pc(cnt((x) => x.ctx.loft))} defend ${pc(cnt((x) => x.ctx.defend))}  bdry ${pc(cnt((x) => x.runs >= 4 && !x.extra))} dots ${pc(cnt((x) => x.runs === 0 && !x.wicket))} wkt ${pc(cnt((x) => x.wicket))}  RR ${(b.reduce((a, x) => a + x.runs, 0) / n * 6).toFixed(1)}`);
    }
    await page.close();
  }
  await browser.close();
})();
