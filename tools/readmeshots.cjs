// The four README pictures. Usage: node tools/readmeshots.cjs [outdir]   (needs `npm run build && npx vite preview --port 5199`)
// Software graphics, so they can differ a little from what a real GPU draws. Set ONLY=menu (or a name below) for one.
const path = require('path');
const { chromium } = require('playwright');
const OUT = process.argv[2] || path.resolve(__dirname, '..', 'docs', 'screenshots');
const CFG = { user: 'IND', opp: 'AUS', overs: 5, difficulty: 'medium', crowd: 'full', marker: 'on', pace: 'quick', motion: 'full' };
const SHOTS = [
  { name: 'menu' },
  { name: 'london-day', cfg: { venue: 'london', time: 'day' }, decision: 'bat', state: 'bowling' },
  { name: 'kolkata-night', cfg: { venue: 'kolkata', time: 'night' }, decision: 'bat', state: 'bowling', cam: { pos: [-14, 9, 30], look: [30, 9, -65] } }, // the ground, HUD hidden
  { name: 'bowling', cfg: { venue: 'london', time: 'dusk' }, decision: 'bowl', state: 'aim' },
];

(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  for (const s of SHOTS.filter((x) => !process.env.ONLY || x.name === process.env.ONLY)) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => { console.log('PAGEERROR', e.message); process.exitCode = 1; });
    if (s.cam) await page.addInitScript(() => localStorage.setItem('cricket-camera', 'classic')); // the override does not move Broadcast
    await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&notutorial&quality=standard&seed=5`);
    await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
    if (s.cfg) {
      await page.evaluate(([cfg, decision]) => {
        const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision };
        c.start(cfg);
      }, [{ ...CFG, ...s.cfg }, s.decision]);
      if (s.decision === 'bowl') { // confirm the bowler, then aim
        await page.waitForFunction(() => ['pick', 'aim'].includes(window.__cricket.state), null, { timeout: 90000 });
        if (await page.evaluate(() => window.__cricket.state === 'pick')) await page.keyboard.press('Space');
      }
      await page.waitForFunction((state) => window.__cricket.state === state, s.state, { timeout: 90000, polling: 'raf' });
      if (s.state === 'bowling') await page.evaluate(() => { window.__cricket.dbg.paused = true; }); // hold the ball in the air
    }
    if (s.cam) await page.evaluate((cam) => {
      document.querySelectorAll('#hud, #topright, #hintkey').forEach((e) => { e.style.display = 'none'; });
      window.__cricket.dbg.paused = false; window.__cricket.camOverride = cam;
    }, s.cam);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, `${s.name}.jpg`), type: 'jpeg', quality: 85 });
    console.log('wrote', s.name);
    await page.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
