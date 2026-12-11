// v8.6 expression sheet: one head (a fielder, front view) in each face, then the bowler, the striker and the keeper's mode faces.
// Needs `npx vite preview --port 5199`. Usage: PORT=5199 node tools/exprshots.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'exprshots';
fs.mkdirSync(out, { recursive: true });
const FACES = ['neutral', 'joy', 'roar', 'sad', 'focus'];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&quality=standard&seed=5`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  await page.evaluate(() => {
    const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' };
    c.start({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', crowd: 'off', marker: 'off', pace: 'quick', motion: 'full' });
  });
  await page.waitForFunction(() => ['runup', 'bowling'].includes(window.__cricket.state), null, { timeout: 90000 });
  await page.evaluate(() => { window.__cricket.dbg.paused = true; document.querySelectorAll('body > *:not(canvas)').forEach((e) => { e.style.display = 'none'; }); });
  const frames = [];
  for (const who of ['f2', 'bowler']) {
    for (const f of FACES) {
      await page.evaluate(([who, f]) => {
        const c = window.__cricket, T = c.camera.position.constructor;
        const A = who === 'bowler' ? c.bowlerAnim : c.fielders[+who.slice(1)].anim, rig = A.rig;
        rig.setFace(f);
        for (let i = 0; i < 30; i++) rig.update({ hipsY: 0.88, dt: 1 / 60, handR: new T(-0.2, 1, 0.3), handL: new T(0.2, 1, 0.3), footR: new T(-0.13, 0, 0), footL: new T(0.13, 0, 0) });
        const head = rig.head; head.updateWorldMatrix(true, false);
        const p = head.getWorldPosition(new T()), d = head.getWorldDirection(new T());
        const a = Math.atan2(d.x, d.z) + 0.2, r = 0.8, pos = [p.x + Math.sin(a) * r, p.y + 0.03, p.z + Math.cos(a) * r];
        c.camOverride = { pos, look: [p.x, p.y, p.z] };
        c.camera.position.set(...pos); c.camera.lookAt(p.x, p.y, p.z); c.camera.updateMatrixWorld(true); c.render(0.016);
      }, [who, f]);
      frames.push('data:image/png;base64,' + (await page.screenshot({ clip: { x: 250, y: 150, width: 400, height: 400 } })).toString('base64'));
    }
  }
  const sp = await browser.newPage({ viewport: { width: 1600, height: 640 } });
  await sp.setContent(`<body style="margin:0;background:#222;color:#fff;font:14px sans-serif">${frames.map((f, i) => `<div style="display:inline-block;margin:2px"><img src="${f}" width="310"><div>${i % 5 === 0 ? '' : ''}${FACES[i % 5]}</div></div>`).join('')}</body>`);
  await sp.waitForTimeout(200);
  await sp.screenshot({ path: `${out}/faces.png` });
  console.log(`${out}/faces.png`);
  await browser.close();
})();
