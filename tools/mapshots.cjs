// v8.4: screenshots of the ground picker and the map fly-down, driven through the real menu. Needs `npx vite preview --port 5199`.
// Usage: OUT=dir IDS=chennai,perth,antigua node tools/mapshots.cjs
const { chromium } = require('playwright');
const OUT = process.env.OUT || '.', IDS = (process.env.IDS || 'chennai,perth,antigua').split(',');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await b.newPage({ viewport: { width: 1100, height: 700 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  await page.waitForTimeout(800);
  // a picker shot through the real menu, then exact frames of the animation drawn at fixed progress values
  await page.locator('.venue-btn:visible').first().click();
  await page.waitForSelector('#vp.open');
  await page.screenshot({ path: `${OUT}/picker.png` });
  await page.evaluate(() => document.querySelector('#vp .vp-card[data-id="chennai"]').click());
  await page.waitForSelector('#mz.open');
  await page.keyboard.press('Space'); // skip it
  for (const id of IDS) {
    for (const t of [0, 0.3, 0.5, 0.75, 1]) {
      await page.evaluate(([id, t]) => {
        const { drawMapFrame, VENUES } = window.__mapzoom;
        let c = document.getElementById('mzt');
        if (!c) { c = document.createElement('canvas'); c.id = 'mzt'; c.width = 960; c.height = 540; c.style.cssText = 'position:fixed;left:0;top:0;z-index:999'; document.body.appendChild(c); }
        drawMapFrame(c.getContext('2d'), 960, 540, VENUES.find((v) => v.id === id), t);
      }, [id, t]);
      await page.screenshot({ path: `${OUT}/map-${id}-${t}.png`, clip: { x: 0, y: 0, width: 960, height: 540 } });
    }
    console.log(id, 'ok');
  }
  await b.close();
})();
