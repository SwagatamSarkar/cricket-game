// Usage: node tools/venues.cjs <outdir>   (needs a running vite preview on 5199). One screenshot per ground.
const { chromium } = require('playwright');
const IDS = (process.env.IDS || 'kolkata,london,melbourne,sydney,capetown,christchurch,barbados,mumbai,manchester,colombo').split(',');
(async () => {
  const out = process.argv[2] || 'docs/venues';
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  let errs = 0;
  page.on('pageerror', (e) => { errs++; console.log('PAGEERROR', e.message); });
  await page.goto('http://localhost:5199/?nosplash&seed=5');
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  for (const id of IDS) {
    await page.evaluate((id) => {
      const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' };
      c.start({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', crowd: 'off', marker: 'off', pace: 'quick', motion: 'full', venue: id });
    }, id);
    await page.waitForFunction(() => ['runup', 'bowling'].includes(window.__cricket.state), null, { timeout: 60000 });
    await page.waitForTimeout(600);
    await page.evaluate(() => { window.__cricket.camOverride = { pos: [-60, 40, 70], look: [0, 6, 0] }; });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/${id}.png` });
    await page.evaluate(() => { window.__cricket.camOverride = null; window.__cricket.menu && 0; });
    await page.reload(); await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  }
  console.log('errors', errs);
  await browser.close();
})();
