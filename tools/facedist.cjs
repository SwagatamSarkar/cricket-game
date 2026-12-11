// v8.6 face readability at broadcast distance: full frames from the Broadcast camera at the run-up and at the shot, plus 3x crops of the
// batter's and the bowler's heads. Needs `npx vite preview --port 5199`. Usage: PORT=5199 node tools/facedist.cjs <outdir> [time=day]
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'facedist', time = process.argv[3] || 'day';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&quality=standard&seed=5`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  await page.evaluate((time) => {
    const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' };
    c.start({ user: 'IND', opp: 'AUS', overs: 2, time, difficulty: 'medium', crowd: 'off', marker: 'off', pace: 'quick', motion: 'full', camera: 'broadcast' });
  }, time);
  await page.waitForFunction(() => window.__cricket.state === 'runup', null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/broadcast-runup.png` });
  const pts = await page.evaluate(() => {
    const c = window.__cricket, cam = c.camera, W = innerWidth, H = innerHeight;
    const proj = (o, dy) => { const v = o.root.position.clone(); v.y += dy; v.project(cam); return [Math.round((v.x * 0.5 + 0.5) * W), Math.round((-v.y * 0.5 + 0.5) * H)]; };
    return { bat: proj(c.strikerRig, 1.62), bowl: proj(c.bowlerAnim, 1.62) };
  });
  console.log(JSON.stringify(pts));
  for (const [k, [x, y]] of Object.entries(pts)) {
    const w = 120, h = 100, cx = Math.max(0, Math.min(1280 - w, x - w / 2)), cy = Math.max(0, Math.min(720 - h, y - h / 2));
    await page.screenshot({ path: `${out}/crop-${k}.png`, clip: { x: cx, y: cy, width: w, height: h } });
  }
  await browser.close();
})();
