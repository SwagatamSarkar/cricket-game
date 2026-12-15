// Usage: node tools/venues.cjs <outdir>   (needs a running vite preview on 5199). One screenshot per ground.
// env: PORT, IDS=a,b, TIME=day|dusk|night, CAM=classic|broadcast, VIEW=over (the default overhead shot) | sky (from the pitch, up at the skyline) | home (the game camera) | side
const { chromium } = require('playwright');
const TIME = process.env.TIME || 'day', CAM = process.env.CAM || '', VIEW = process.env.VIEW || 'over';
const IDS = (process.env.IDS || 'kolkata,london,melbourne,sydney,capetown,christchurch,barbados,mumbai,manchester,colombo').split(',');
(async () => {
  const out = process.argv[2] || 'docs/venues';
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  let errs = 0;
  if (CAM) await page.addInitScript((m) => { try { localStorage.setItem('cricket-camera', m); } catch {} }, CAM); // the game's default is Broadcast
  page.on('pageerror', (e) => { errs++; console.log('PAGEERROR', e.message); });
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&notutorial&seed=5`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  for (const id of IDS) {
    await page.evaluate(([id, TIME, CAM]) => {
      const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' };
      c.start({ user: 'IND', opp: 'AUS', overs: 2, time: TIME, difficulty: 'medium', crowd: 'off', marker: 'off', pace: 'quick', motion: 'full', venue: id});
    }, [id, TIME, CAM]);
    await page.waitForFunction(() => ['runup', 'bowling'].includes(window.__cricket.state), null, { timeout: 60000 });
    await page.waitForTimeout(600);
    if (VIEW !== 'home') await page.evaluate((v) => { window.__cricket.camOverride = v === 'sky' ? { pos: [0, 40, 70], look: [0, 30, -200] } : v === 'side' ? { pos: [-95, 22, 0], look: [0, 8, 0] } : { pos: [-60, 40, 70], look: [0, 6, 0] }; }, VIEW);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/${id}.png` });
    await page.evaluate(() => { window.__cricket.camOverride = null; window.__cricket.menu && 0; });
    await page.reload(); await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  }
  console.log('errors', errs);
  await browser.close();
})();
