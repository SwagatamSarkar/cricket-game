// v7.11 batter shot contact sheets. Drives the striker's rig directly (no match logic) and photographs it.
// Needs `npm run build && npx vite preview --port 5199`.  Usage: node tools/batshots.cjs <outdir> [shot,shot] [cam=side|front|top]
// Writes one PNG strip per shot (frames left to right in time) and prints the largest pose jump between frames.
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'batshots', only = (process.argv[3] || '').split(',').filter(Boolean), CAM = process.argv[4] || 'side';
fs.mkdirSync(out, { recursive: true });
// contact: bx metres toward the bowler from the batter's z, bz metres to the off side, y height, theta shot azimuth (+ off)
const SHOTS = {
  defence: { bx: 0.75, bz: 0.35, y: 0.3, th: 0 },
  drive: { bx: 0.8, bz: 0.35, y: 0.45, th: 0.05 },
  cover: { bx: 0.8, bz: 0.6, y: 0.45, th: 0.55 },
  onDrive: { bx: 0.8, bz: 0.2, y: 0.5, th: -0.55 },
  flick: { bx: 0.55, bz: 0.15, y: 0.4, th: -0.9 },
  lofted: { bx: 0.85, bz: 0.4, y: 0.4, th: 0.1 },
  slog: { bx: 0.6, bz: 0.1, y: 0.7, th: -0.9 },
  cut: { bx: 0.25, bz: 0.95, y: 0.9, th: 1.25 },
  lateCut: { bx: -0.1, bz: 0.85, y: 0.8, th: 1.9 },
  upperCut: { bx: 0.2, bz: 0.9, y: 1.4, th: 1.4 },
  pull: { bx: 0.35, bz: 0.2, y: 1.0, th: -1.2 },
  hook: { bx: 0.2, bz: 0.15, y: 1.5, th: -1.5 },
  sweep: { bx: 0.65, bz: 0.15, y: 0.2, th: -1.1 },
  reverseSweep: { bx: 0.65, bz: 0.5, y: 0.2, th: 1.3 },
  edge: { bx: 0.5, bz: 0.3, y: 0.7, th: 0 },
  leave: { bx: 0.3, bz: 1.0, y: 1.0, th: 0 },
  outBowled: { mode: 'out', kind: 'bowled', every: 0.3 },
  outLbw: { mode: 'out', kind: 'lbw', every: 0.3 },
  outCaught: { mode: 'out', kind: 'caught', every: 0.3 },
  outRun: { mode: 'out', kind: 'run out', every: 0.3 },
  milestone: { mode: 'milestone', every: 0.25 },
  miss: { bx: 0.8, bz: 0.35, y: 0.45, th: 0, miss: true },
  // v8.0.3: footwork (front foot, back foot, stepping out) and dismissal moods
  driveFront: { type: 'drive', foot: 'front', bx: 0.8, bz: 0.35, y: 0.45, th: 0.05 },
  driveOut: { type: 'drive', foot: 'out', bx: 0.8, bz: 0.35, y: 0.45, th: 0.05 },
  defBack: { type: 'defence', foot: 'back', bx: 0.75, bz: 0.35, y: 0.3, th: 0 },
  pullBack: { type: 'pull', foot: 'back', bx: 0.35, bz: 0.2, y: 1.0, th: -1.2 },
  cutBack: { type: 'cut', foot: 'back', bx: 0.25, bz: 0.95, y: 0.9, th: 1.25 },
  outDejected: { mode: 'out', kind: 'bowled', mood: 'dejected', every: 0.3 },
  outAngry: { mode: 'out', kind: 'caught', mood: 'angry', every: 0.3 },
  outStunned: { mode: 'out', kind: 'lbw', mood: 'stunned', every: 0.3 },
  outSporting: { mode: 'out', kind: 'caught', mood: 'sporting', every: 0.3 },
  walkBat: { mode: 'out', kind: 'caught', mood: 'sporting', walk: 'bat', every: 0.55 },
  // v8.2: badly timed shots (the flaw rides on the contact; a miss sets it at the moment of impact)
  driveEarly: { type: 'drive', bx: 0.8, bz: 0.35, y: 0.45, th: 0.05, flaw: { kind: 'early', sev: 1 } },
  driveLate: { type: 'drive', bx: 0.8, bz: 0.35, y: 0.45, th: 0.05, flaw: { kind: 'late', sev: 1 } },
  leadingEdge: { type: 'drive', bx: 0.8, bz: 0.35, y: 0.45, th: 0.05, flaw: { kind: 'leading edge', sev: 1 } },
  insideEdge: { type: 'drive', bx: 0.7, bz: 0.15, y: 0.4, th: -0.4, flaw: { kind: 'inside edge', sev: 1 } },
  topEdge: { type: 'pull', bx: 0.35, bz: 0.2, y: 1.0, th: -1.2, flaw: { kind: 'top edge', sev: 1 } },
  toeEnd: { type: 'drive', bx: 0.8, bz: 0.35, y: 0.3, th: 0.05, flaw: { kind: 'toe end', sev: 1 } },
  edgeOut: { type: 'cut', bx: 0.25, bz: 0.95, y: 0.9, th: 0, flaw: { kind: 'edge', sev: 1 } },
  missEarly: { type: 'drive', bx: 0.8, bz: 0.35, y: 0.45, th: 0, miss: true, flaw: { kind: 'miss-early', sev: 1 } },
  missLate: { type: 'drive', bx: 0.8, bz: 0.35, y: 0.45, th: 0, miss: true, flaw: { kind: 'miss-late', sev: 1 } },
};
const EVERY = 0.07, N = 9;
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
    const c = window.__cricket; c.dbg.paused = true;
    window.__P = { c };
    document.querySelectorAll('body > *:not(canvas)').forEach((e) => { e.style.display = 'none'; });
    c.fielders.forEach((f, i) => { f.mesh.position.set(60, 0, -60 + i * 3); });
    c.keeper.mesh.position.set(60, 0, -80);
    c.umpire.root.position.set(70, 0, -70);
    c.batters[1].root.visible = false;
  });
  const names = Object.keys(SHOTS).filter((n) => !only.length || only.includes(n));
  const sheets = [];
  for (const name of names) {
    const frames = [];
    await page.evaluate(([name, S]) => {
      const { c } = window.__P, R = c.strikerRig, rp = R.root.position;
      R.reset('stance'); R.setTraits(null);
      for (let i = 0; i < 40; i++) R.update(1 / 60, { runup: 1, ball: null });
      if (S.mode === 'out') { rp.set(-0.4, 0, 9.7); R.root.rotation.y = Math.PI; R.startOut(S.kind, { x: -1, z: 0 }, { mood: S.mood, walk: S.walk }); }
      else if (S.mode) { R.root.rotation.y = 0; R.setMode(S.mode); }
      else R.startSwing({ type: S.type || name, foot: S.foot });
      window.__S = { R, t: 0, fired: false, S, name };
    }, [name, SHOTS[name]]);
    for (let i = 0; i < N + 1; i++) {
      if (i === 0) { await page.evaluate(() => { const { c } = window.__P; c.render(0.016); }); await page.waitForTimeout(300); }
      await page.evaluate(([target, CAM]) => {
        const { c } = window.__P, S = window.__S, R = S.R, rp = R.root.position;
        while (S.t < target - 1e-6) {
          if (!S.fired && S.t >= 0.1 && !S.S.miss) {
            S.fired = true;
            R.setContact({ x: rp.x + S.S.bz, y: S.S.y, z: rp.z - S.S.bx, type: S.S.type || S.name, foot: S.S.foot, theta: S.S.th, flaw: S.S.flaw });
          }
          if (!S.fired && S.t >= 0.1 && S.S.miss && S.S.flaw) { S.fired = true; R.setFlaw(S.S.flaw); }
          R.update(1 / 60, { runup: 1, ball: null, look: null });
          S.t += 1 / 60;
        }
        const cam = c.camera; const p = rp;
        if (CAM === 'front') cam.position.set(p.x + 0.3, 1.4, p.z - 5); // from the bowler's end
        else if (CAM === 'top') cam.position.set(p.x + 0.2, 6, p.z + 0.1);
        else cam.position.set(p.x + 4.4, 1.0, p.z - 0.2);
        cam.lookAt(p.x + (CAM === 'front' ? 0 : 0.1), CAM === 'top' ? 0 : 0.95, p.z); cam.updateMatrixWorld(true);
        c.render(0.016);
      }, [i * (SHOTS[name].every || EVERY), CAM]);
      if (i === 0 && frames.length === 0) { await page.waitForTimeout(250); }
      frames.push('data:image/png;base64,' + (await page.screenshot({ clip: { x: 300, y: 150, width: 300, height: 400 } })).toString('base64'));
    }
    frames.shift(); sheets.push({ name, frames });
    // largest jump between successive frames (rig outputs are not exposed, so report from the pose angles instead)
  }
  const html = (s) => `<body style="margin:0;background:#222;color:#fff;font:12px sans-serif">${s.frames.map((f) => `<img src="${f}" style="width:230px;height:307px;margin:1px">`).join('')}<div>${s.name}</div></body>`;
  const sp = await browser.newPage({ viewport: { width: 2150, height: 340 } });
  for (const s of sheets) {
    await sp.setContent(html(s));
    await sp.waitForTimeout(150);
    await sp.screenshot({ path: `${out}/${s.name}-${CAM}.png` });
    console.log('sheet', `${out}/${s.name}-${CAM}.png`);
  }
  await browser.close();
})();
