// v7.12 bowler action contact sheets. Drives the bowler rig directly and photographs it.
// Needs `npm run build && npx vite preview --port 5199`.  Usage: node tools/bowlshots.cjs <outdir> [fast,medium,...] [side|front]
// Sheets: one per action (run-up into release into follow-through), plus left-arm, quirks and reactions.
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'bowlshots', only = (process.argv[3] || '').split(',').filter(Boolean), CAM = process.argv[4] || 'side';
fs.mkdirSync(out, { recursive: true });
const D = (id, o = {}) => ({ act: { id, left: false, quirk: null, ...o }, kind: id === 'offspin' || id === 'legspin' ? 'spin' : 'pace' });
const SHEETS = {
  fast: D('fast'), medium: D('medium'), slinger: D('slinger'), offspin: D('offspin'), legspin: D('legspin'),
  fastLeft: D('fast', { left: true }), legspinLeft: D('legspin', { left: true }), slingerLeft: D('slinger', { left: true }),
  hop: D('medium', { quirk: 'hop' }), pause: D('offspin', { quirk: 'pause' }), wide: D('fast', { quirk: 'wide' }),
  rWicket: { ...D('fast', { left: false }), round: true },
  rWicketCheer: { ...D('fast'), react: 'wicket', celeb: 'fist', after: true }, rArms: { ...D('fast'), react: 'wicket', celeb: 'arms', after: true },
  rSky: { ...D('medium'), react: 'wicket', celeb: 'sky', after: true }, rPoint: { ...D('offspin'), react: 'wicket', celeb: 'point', after: true },
  rFour: { ...D('fast'), react: 'four', after: true }, rSix: { ...D('legspin'), react: 'six', after: true },
  rMiss: { ...D('fast'), react: 'miss', after: true }, rDrop: { ...D('medium'), react: 'drop', after: true },
};
const N = +process.env.N || 10, T0 = process.env.T0 ? +process.env.T0 : 0, T1 = process.env.T1 ? +process.env.T1 : 0, W = +process.env.W || 190; // v8.6: T0..T1 zoom the sheet on a time range (release is near 1.0 s)
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&seed=5`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  await page.evaluate(() => {
    const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' };
    c.start({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', crowd: 'off', marker: 'off', pace: 'quick', motion: 'full' });
  });
  await page.waitForFunction(() => ['runup', 'bowling'].includes(window.__cricket.state), null, { timeout: 60000 });
  await page.evaluate(() => {
    const c = window.__cricket; c.dbg.paused = true; window.__P = { c };
    document.querySelectorAll('body > *:not(canvas)').forEach((e) => { e.style.display = 'none'; });
    c.fielders.forEach((f, i) => { f.mesh.position.set(60, 0, -60 + i * 3); });
    c.keeper.mesh.position.set(60, 0, -80); c.umpire.root.position.set(70, 0, -70);
    c.batters.forEach((b) => { b.root.visible = false; });
  });
  const names = Object.keys(SHEETS).filter((n) => !only.length || only.includes(n));
  const sheets = [];
  for (const name of names) {
    const frames = [];
    for (let i = 0; i < N; i++) {
      await page.evaluate(([name, S, i, N, CAM, T0, T1]) => {
        const { c } = window.__P, B = c.bowlerAnim, R = B.root;
        const NT = { crouch: 0, open: 0, width: 0, tapRate: 7, tapAmp: 1, lift: 0, trigger: 0.04, habit: 'still', habitEvery: 4, runRate: 1, strideScale: 1, boundScale: 1, armOut: 0, followLean: 1, celebration: S.celeb || 'arms', energy: 1 };
        // run-up spans 1.0 s of sim time then 1.2 s of follow-through; the sheet shows N frames across both (or only after, for reactions)
        const total = S.after ? 3.0 : 1.75, t = T1 > T0 ? T0 + (i / (N - 1)) * (T1 - T0) : (i / (N - 1)) * total;
        if (i === 0) {
          B.setTraits(NT); B.setAction(S.act, !!S.round);
          B.update(0, { state: 'after', tAfter: 5, kind: S.kind }); // settle, then reset to the start
          window.__run = { S, t: 0 };
        }
        const rn = window.__run;
        const RUN = 1.0;
        const step = 1 / 60;
        if (i === 0) B.update(0, { state: 'runup', p: 0, kind: S.kind });
        const p = Math.min(1, t / RUN), sgn = S.act.left ? -1 : 1;
        const rx = (S.round ? -0.25 : 0.2) * sgn, sx = rx + 0.4 * sgn;
        const pz = S.after ? 0 : (S.kind === 'pace' ? -7 : -3.4) * (1 - p);
        R.position.set(-60, 0, -10 + pz); // off the pitch, away from the stumps and the striker's bat // the shot is relative; keep the figure at a fixed place near the camera frame centre
        R.position.x = -60 + (S.after ? 0 : sx + (rx - sx) * p);
        R.updateMatrixWorld(true);
        while (rn.t < t - 1e-6) {
          rn.t += step;
          if (S.after) {
            if (!rn.reacted && rn.t > 0.4) { rn.reacted = true; B.react(S.react); }
            B.update(step, { state: 'after', tAfter: rn.t, kind: S.kind });
          } else if (rn.t < RUN) B.update(step, { state: 'runup', p: rn.t / RUN, kind: S.kind });
          else B.update(step, { state: 'after', tAfter: rn.t - RUN, kind: S.kind });
        }
        const cam = c.camera, bz = R.position.z;
        const cx = R.position.x, cz = R.position.z; // the camera follows the figure
        if (CAM === 'front') { cam.position.set(cx + 0.2, 1.3, cz + 4.5); cam.lookAt(cx, 1.0, cz); }
        else { cam.position.set(cx + 4.6, 1.1, cz); cam.lookAt(cx, 1.0, cz); }
        cam.updateMatrixWorld(true); c.render(0.016);
      }, [name, SHEETS[name], i, N, CAM, T0, T1]);
      if (i === 0) await page.waitForTimeout(250);
      frames.push('data:image/png;base64,' + (await page.screenshot({ clip: { x: 250, y: 100, width: 400, height: 500 } })).toString('base64'));
    }
    sheets.push({ name, frames });
  }
  const html = (s) => `<body style="margin:0;background:#222;color:#fff;font:12px sans-serif">${s.frames.map((f) => `<img src="${f}" style="width:${W}px;height:${Math.round(W * 1.25)}px;margin:1px">`).join('')}<div>${s.name}</div></body>`;
  const sp = await browser.newPage({ viewport: { width: Math.max(1930, 0) , height: Math.ceil(N * (W + 2) / 1930) * (Math.round(W * 1.25) + 30) } });
  for (const s of sheets) {
    await sp.setContent(html(s)); await sp.waitForTimeout(150);
    await sp.screenshot({ path: `${out}/${s.name}-${CAM}.png` }); console.log('sheet', `${out}/${s.name}-${CAM}.png`);
  }
  await browser.close();
})();
