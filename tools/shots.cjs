// Usage: node tools/shots.cjs <outprefix> [query]   (needs `npm run build && npx vite preview --port 5199`)
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2], q = process.argv[3] || '';
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&seed=5${q}`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  await page.evaluate(() => {
    const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' };
    c.start({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', crowd: 'off', marker: 'off', pace: 'quick', motion: 'full' });
  });
  await page.waitForFunction(() => ['runup', 'bowling'].includes(window.__cricket.state), null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}-home.png` });
  await page.evaluate(() => { window.__cricket.camOverride = { pos: [-22, 15, 24], look: [0, 1, -8] }; });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}-field.png` });
  for (const t of ['dusk', 'night']) {
    await page.evaluate((t) => { window.__cricket.stadium.setTime ? 0 : 0; document.dispatchEvent(new Event('x')); }, t);
  }
  console.log('tier', await page.evaluate(() => window.__cricket.tier));
  await browser.close();
})();
