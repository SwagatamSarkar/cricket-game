// v8.6 head close-ups: every fielder, the keeper, bowler, striker and umpire, from the front, plus a few from 3/4.
// Needs `npx vite preview --port 5199`.  Usage: node tools/headshots.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'headshots';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&quality=standard&seed=${process.env.SEED || 5}`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  await page.evaluate(() => {
    const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' };
    c.start({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', crowd: 'off', marker: 'off', pace: 'quick', motion: 'full' });
  });
  await page.waitForFunction(() => ['runup', 'bowling'].includes(window.__cricket.state), null, { timeout: 90000 });
  await page.evaluate(() => { window.__cricket.dbg.paused = true; document.querySelectorAll('body > *:not(canvas)').forEach((e) => { e.style.display = 'none'; }); });
  if (process.env.FORCE) await page.evaluate(() => {
    const F = window.__cricket.fielders;
    F[0].anim.setKit({ headwear: 'turban', beardStyle: 'goatee' }); F[1].anim.setKit({ beardStyle: 'moustache', hairStyle: 'long' });
    F[2].anim.setKit({ beardStyle: 'full', headwear: 'turban' }); F[3].anim.setKit({ skin: 0x4e3424, beardStyle: 'none', hairStyle: 'curly' }); F[4].anim.setKit({ skin: 0xf1c9a5, beardStyle: 'moustache' });
  });
  const n = await page.evaluate(() => window.__cricket.fielders.length);
  const targets = [...Array(n).keys()].map((i) => 'f' + i).concat(['keeper', 'bowler', 'striker', 'umpire']);
  for (const t of targets) {
    for (const ang of (process.env.ANGS || "0,0.7").split(",").map(Number)) {
      await page.evaluate(([t, ang]) => {
        const c = window.__cricket, T = c.camera.position.constructor;
        const A = t.startsWith('f') ? c.fielders[+t.slice(1)].anim : { keeper: c.keeper.anim, bowler: c.bowlerAnim, striker: c.strikerRig, umpire: c.umpire }[t];
        const head = A.rig ? A.rig.head : A.head; // the head group: its +z is the face direction
        head.updateWorldMatrix(true, false);
        const p = head.getWorldPosition(new T()), d = head.getWorldDirection(new T());
        const a = Math.atan2(d.x, d.z) + ang, r = 0.8;
        const pos = [p.x + Math.sin(a) * r, p.y + 0.03, p.z + Math.cos(a) * r];
        c.camOverride = { pos, look: [p.x, p.y, p.z] };
        c.camera.position.set(...pos); c.camera.lookAt(p.x, p.y, p.z); c.camera.updateMatrixWorld(true); c.render(0.016);
      }, [t, ang]);
      await page.screenshot({ path: `${out}/${t}-a${ang.toFixed(1)}.png`, clip: { x: 250, y: 150, width: 400, height: 400 } });
    }
  }
  await browser.close();
})();
