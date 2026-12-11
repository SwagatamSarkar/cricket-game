// v8.6 player look sheets: close shots of striker, bowler, a fielder, keeper and umpire, plus a wide shot,
// for the code-made figures (the Xbot variant was removed in v8.6). Needs `npx vite preview --port 5199`.
// Usage: node tools/playershots.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'playershots';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  for (const variant of (process.argv[3] || 'lowpoly').split(',')) {
    const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&quality=standard&seed=5`);
    await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' };
      c.start({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', crowd: 'off', marker: 'off', pace: 'quick', motion: 'full' });
    });
    await page.waitForFunction(() => ['runup', 'bowling'].includes(window.__cricket.state), null, { timeout: 90000 });
    await page.evaluate(() => {
      const c = window.__cricket; c.dbg.paused = true;
      document.querySelectorAll('body > *:not(canvas)').forEach((e) => { e.style.display = 'none'; });
    });
    const who = ['striker', 'bowler', 'fielder', 'keeper', 'umpire'];
    for (const w of who) {
      for (const view of ['front', 'side']) {
        const ok = await page.evaluate(([w, view]) => {
          const c = window.__cricket, V = new c.camera.position.constructor();
          const o = { striker: c.strikerRig && (c.strikerRig.root || c.strikerRig.mesh), bowler: c.bowlerAnim && c.bowlerAnim.root, fielder: c.fielders[0].mesh, keeper: c.keeper.mesh, umpire: c.umpire.root }[w];
          if (!o) return false;
          o.updateWorldMatrix(true, false); o.getWorldPosition(V);
          const a = o.getWorldDirection ? o.getWorldDirection(new c.camera.position.constructor()) : null;
          const fx = a ? a.x : 0, fz = a ? a.z : 1;
          const d = 3.2, [dx, dz] = view === 'front' ? [fx * d, fz * d] : [fz * d, -fx * d];
          const pos = [V.x + dx, 1.5, V.z + dz];
          c.camOverride = { pos, look: [V.x, 1.0, V.z] };
          c.camera.position.set(...pos); c.camera.lookAt(V.x, 1.0, V.z); c.camera.updateMatrixWorld(true);
          c.render(0.016);
          return true;
        }, [w, view]);
        if (ok) await page.screenshot({ path: `${out}/${variant}-${w}-${view}.png`, clip: { x: 150, y: 100, width: 600, height: 500 } });
        else console.log('no object for', w);
      }
    }
    await page.evaluate(() => { const c = window.__cricket; c.camOverride = null; c.render(0.016); });
    await page.screenshot({ path: `${out}/${variant}-wide.png` });
    await page.close();
  }
  await browser.close();
})();
