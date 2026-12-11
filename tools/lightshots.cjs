// Usage: node tools/lightshots.cjs <outdir>   (needs vite preview on 5199). Day, dusk and night at the home and a high camera, for the lighting pass.
const { chromium } = require('playwright');
const TIMES = (process.env.TIMES || 'day,dusk,night').split(',');
const VENUE = process.env.VENUE || 'london';
(async () => {
  const out = process.argv[2] || 'docs/light';
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  let errs = 0;
  page.on('pageerror', (e) => { errs++; console.log('PAGEERROR', e.message); });
  for (const time of TIMES) {
    await page.goto('http://localhost:5199/?nosplash&seed=5&quality=standard' + (process.env.QS || ''));
    await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
    await page.evaluate(([time, venue]) => {
      const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' };
      c.start({ user: 'IND', opp: 'AUS', overs: 2, time, difficulty: 'medium', crowd: 'on', marker: 'off', pace: 'quick', motion: 'full', venue });
    }, [time, VENUE]);
    await page.waitForFunction(() => ['runup', 'bowling'].includes(window.__cricket.state), null, { timeout: 60000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/${time}-home.png` });
    await page.evaluate(() => { window.__cricket.camOverride = { pos: [-45, 22, 40], look: [0, 2, 0] }; });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/${time}-high.png` });
  }
  console.log('errors', errs);
  await browser.close();
})();
