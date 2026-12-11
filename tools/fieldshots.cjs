// v7.10: photographs real in-match fielding (not scripted poses). Plays a seeded match with the test bot at normal speed,
// and whenever a ball is hit, follows the chaser with a camera and saves frames until the delivery ends.
// Needs `npm run build && npx vite preview --port 5199`.  Usage: node tools/fieldshots.cjs <outdir> [classic|broadcast] [maxHits=4]
const { chromium } = require('playwright');
const fs = require('fs');
const { execFileSync } = require('child_process');
const out = process.argv[2] || 'fieldshots', CAM = process.argv[3] || 'classic', MAXH = +process.argv[4] || 4;
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&seed=11`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  await page.evaluate((CAM) => {
    const c = window.__cricket, d = c.dbg;
    d.skipIntro = true; d.autoplay = true; d.botSigma = 0.045; d.botBias = 0; d.pDefend = 0.1; d.fx = false;
    d.toss = { userWins: true, decision: 'bat' };
    c.start({ user: 'IND', opp: 'AUS', overs: 3, time: 'day', difficulty: 'medium', crowd: 'off', marker: 'off', pace: 'quick', motion: 'full' });
    c.setCamera(CAM === 'broadcast' ? 'broadcast' : 'classic');
    document.querySelectorAll('body > *:not(canvas)').forEach((e) => { e.style.display = 'none'; });
    window.__FS = { hits: 0, frames: [] };
  }, CAM);
  let hit = 0, shot = 0, lastState = '';
  const t0 = Date.now();
  while (hit < MAXH && Date.now() - t0 < 240000) {
    const st = await page.evaluate(() => {
      const c = window.__cricket;
      let who = null;
      if (c.state === 'hit' || c.state === 'run') {
        // the fielder nearest the ball
        let best = null, bd = 1e9;
        for (const f of [...c.fielders, c.keeper]) { const d = Math.hypot(f.mesh.position.x - c.ball.x, f.mesh.position.z - c.ball.z); if (d < bd) { bd = d; best = f; } }
        who = best && { x: best.mesh.position.x, z: best.mesh.position.z, mode: best.anim.mode, d: bd };
      }
      return { state: c.state, who, bx: c.ball.x, bz: c.ball.z };
    });
    if ((st.state === 'hit' || st.state === 'run') && st.who) {
      if (lastState !== 'hit' && lastState !== 'run') { hit++; shot = 0; }
      if (shot < 40) {
        await page.evaluate(() => { window.__cricket.dbg.paused = true; });
        await page.evaluate(([who, cam]) => {
          const c = window.__cricket;
          const px = who.x, pz = who.z, a = Math.atan2(px, pz);
          const camp = cam === 'broadcast' ? [px - 6, 2.2, pz + 9] : [px + 5, 1.5, pz + 6];
          c.camOverride = { pos: camp, look: [px, 0.9, pz] };
          c.camera.position.set(...camp); c.camera.lookAt(px, 0.9, pz); c.camera.updateMatrixWorld(true);
          c.render(0.016);
        }, [st.who, CAM]);
        const f = `${out}/${CAM}-h${hit}-${String(shot).padStart(2, '0')}-${st.who.mode}.png`;
        await page.screenshot({ path: f, clip: { x: 150, y: 100, width: 600, height: 500 } });
        await page.evaluate(() => { window.__cricket.dbg.paused = false; });
        shot++;
        await page.waitForTimeout(120);
      }
    } else {
      await page.waitForTimeout(80);
    }
    lastState = st.state;
  }
  await page.evaluate(() => { window.__cricket.camOverride = null; });
  console.log('hits captured', hit);
  await browser.close();
  for (let h = 1; h <= hit; h++) {
    const files = fs.readdirSync(out).filter((n) => n.startsWith(`${CAM}-h${h}-`)).sort().map((n) => `${out}/${n}`);
    if (files.length) {
      const pick = files.filter((_, i) => i % Math.max(1, Math.ceil(files.length / 12)) === 0).slice(0, 12);
      execFileSync('montage', [...pick, '-tile', '4x', '-geometry', '300x250+2+2', '-background', '#222', `${out}/${CAM}-hit${h}-sheet.png`]);
      console.log('sheet', `${out}/${CAM}-hit${h}-sheet.png`, pick.length);
    }
  }
})();
