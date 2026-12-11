// Usage: node tools/lookshots.cjs <outdir>   (needs vite preview on 5199). Close and mid shots of the pitch and players, day and night (v8.10 look pass).
// Env: QS=&flat for the old look, TIMES=day,night, VENUE=london.
const { chromium } = require('playwright');
const TIMES = (process.env.TIMES || 'day,night').split(',');
const VENUE = process.env.VENUE || 'london';
const SIG = { london: { pos: [14, 7, 24], look: [-48, 7, -57] }, kolkata: { pos: [-14, 7, 24], look: [37, 7, -65] } };
const CAMS = { sig: SIG[VENUE] || SIG.london, wide: { pos: [0, 16, 55], look: [0, 6, -60] }, close: { pos: [-5, 2.6, 16], look: [0, 1, 9] }, mid: { pos: [-14, 5, 20], look: [0, 0.5, 2] }, rope: { pos: [10, 4, 44], look: [-20, 0.5, 40] } };
(async () => {
  const out = process.argv[2];
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.text().slice(0, 160)); });
  for (const time of TIMES) {
    await page.goto('http://localhost:5199/?nosplash&seed=5&quality=standard' + (process.env.QS || ''));
    await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
    await page.evaluate(([time, venue]) => {
      const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' };
      c.start({ user: 'IND', opp: 'AUS', overs: 2, time, difficulty: 'medium', crowd: 'on', marker: 'off', pace: 'quick', motion: 'full', venue });
    }, [time, VENUE]);
    await page.waitForFunction(() => ['runup', 'bowling'].includes(window.__cricket.state), null, { timeout: 60000 });
    await page.evaluate(() => { document.querySelectorAll('#hud, #score, .lower, #bcards').forEach((e) => e.style.display = 'none'); });
    for (const [name, cam] of Object.entries(CAMS)) {
      await page.evaluate((c) => { window.__cricket.camOverride = c; }, cam);
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${out}/${time}-${name}.png` });
    }
  }
  await browser.close();
})();
