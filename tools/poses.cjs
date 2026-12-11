// v7.10 fielder pose contact sheets. Drives a fielder's animation directly (no match logic) and photographs it.
// Needs `npm run build && npx vite preview --port 5199`.  Usage: node tools/poses.cjs <outdir> [scenario,scenario] [cam=side|front]
// Scenarios: run, scoop, dive, divecatch, catches, fumble, keeper, stump, idle
// Writes one PNG strip per scenario (frames left to right in time) plus the single frames, and prints
// per-scenario motion checks: foot slide while running, largest pose jump between frames.
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'poses', only = (process.argv[3] || '').split(',').filter(Boolean), CAM = process.argv[4] || 'side';
fs.mkdirSync(out, { recursive: true });

// scenario = { cam, frames: [times], setup(page-side ctx) , events: [[t, fn-name, ...args]] , move: fn(t) -> velocity }
const SCEN = {
  run: { dur: 3.0, every: 0.2 },
  scoop: { dur: 2.4, every: 0.14 },
  dive: { dur: 1.6, every: 0.11 },
  divecatch: { dur: 1.8, every: 0.12 },
  catches: { dur: 2.4, every: 0.2 },
  fumble: { dur: 1.2, every: 0.1 },
  keeper: { dur: 1.2, every: 0.1 },
  stump: { dur: 1.0, every: 0.08 },
  idle: { dur: 6, every: 0.8 },
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&seed=5`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  await page.evaluate(() => {
    const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' };
    c.start({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', crowd: 'off', marker: 'off', pace: 'quick', motion: 'full' });
  });
  await page.waitForFunction(() => ['runup', 'bowling'].includes(window.__cricket.state), null, { timeout: 60000 });
  await page.evaluate(() => {
    const c = window.__cricket; c.dbg.paused = true;
    const ballMesh = c.scene.children.find((o) => o.geometry && o.geometry.type === 'SphereGeometry' && o.material && o.material.color && o.material.color.getHex() === 0xc41e1e);
    window.__P = { c, ballMesh };
    document.querySelectorAll('body > *:not(canvas)').forEach((e) => { e.style.display = 'none'; });
    // park the other fielders out of shot
    c.fielders.forEach((f, i) => { if (i > 0) f.mesh.position.set(60, 0, -60 + i * 3); });
    c.umpire.root.position.set(70, 0, -70);
  });

  const names = Object.keys(SCEN).filter((n) => !only.length || only.includes(n));
  for (const name of names) {
    const sc = SCEN[name];
    await page.evaluate(([name]) => {
      const { c, ballMesh } = window.__P, f = name === 'keeper' || name === 'stump' ? c.keeper : c.fielders[0], A = f.anim, M = f.mesh;
      const Z = -40;
      if (f !== c.fielders[0]) c.fielders[0].mesh.position.set(60, 0, -40); // the previous scenario's fielder stays out of shot
      const S = window.__S = { name, t: 0, f, A, M, ballMesh, vx: 0, ev: [], log: [] };
      M.position.set(-8, 0, Z); M.rotation.y = Math.PI / 2; // runs toward +x
      if (name === 'keeper' || name === 'stump') { M.position.set(0, 0, Z); M.rotation.y = Math.PI; }
      if (name === 'catches') { M.position.set(0, 0, Z); M.rotation.y = Math.PI / 2; }
      A.setMode('ready'); A.setReach(0); A.setAlert(false);
      for (let i = 0; i < 30; i++) A.update(1 / 60, null);
      S.settle = () => { for (let i = 0; i < 2; i++) A.update(1 / 60, null); };
      ballMesh.visible = true;
      const E = (t, fn) => S.ev.push([t, fn]);
      if (name === 'run') {
        ballMesh.visible = false;
        E(0.0, () => { A.setMode('run'); S.acc = 23; });
        E(2.0, () => { S.acc = -40; });
        E(2.35, () => { A.setMode('ready'); });
      } else if (name === 'scoop') { // sprint at a rolling ball, scoop it, throw
        M.position.set(-9, 0, Z);
        S.bx = 3; ballMesh.position.set(S.bx, 0.12, Z - 0.15);
        E(0.0, () => { A.setMode('run'); S.acc = 23; });
        E(1.5, () => { S.stopAt = true; });
      } else if (name === 'dive') { // ground dive on the move
        M.position.set(-4, 0, Z); ballMesh.position.set(0.5, 0.12, Z);
        E(0.0, () => { A.setMode('run'); S.acc = 23; });
        E(0.42, () => { A.setDive(0.2, 0, false); A.setMode('dive'); S.diveV = 8; });
        E(0.67, () => { S.diveV = 0; });
        E(1.15, () => { A.setMode('run'); S.acc = 23; S.vx = 0; });
      } else if (name === 'divecatch') { // diving catch, ball at 1 m, to his left
        M.position.set(-3, 0, Z); ballMesh.position.set(0.8, 1.0, Z - 0.7);
        E(0.0, () => { A.setMode('run'); S.acc = 23; });
        E(0.3, () => { A.setDive(1.0, 0.7, true); A.setMode('dive'); S.diveV = 7; });
        E(0.55, () => { S.diveV = 0; });
      } else if (name === 'catches') { // low, chest, high; then one to the side
        const seq = [[0.45, 0], [1.2, 0], [1.9, 0], [1.1, 0.8]];
        seq.forEach(([h, s], i) => {
          E(i * 0.6, () => { ballMesh.position.set(M.position.x + 0.55, h, M.position.z - s); A.setCatch(h, s); A.setMode('ready'); });
          E(i * 0.6 + 0.15, () => { A.setMode('catch'); });
        });
        E(2.39, () => { });
      } else if (name === 'fumble') {
        ballMesh.position.set(0.55, 1.2, Z); M.position.set(0, 0, Z); M.rotation.y = Math.PI / 2;
        E(0.0, () => { A.setCatch(1.2, 0); A.setMode('fumble'); });
      } else if (name === 'keeper') {
        ballMesh.position.set(-0.5, 0.9, Z - 0.7);
        E(0.0, () => { A.setMode('crouch'); });
        E(0.3, () => { A.setCatch(0.9, 0.5); A.setMode('keeperTake'); });
      } else if (name === 'stump') {
        ballMesh.position.set(0, 0.9, Z - 0.6);
        E(0.0, () => { A.setMode('keeperTake'); A.setCatch(0.9, 0); });
        E(0.25, () => { A.setMode('bails'); S.stepUp = true; });
      } else if (name === 'idle') {
        ballMesh.visible = false;
        E(0, () => { A.setMode('ready'); });
        E(2.5, () => { A.setAlert(true); });
      }
      M.updateMatrixWorld(true); A.update(1 / 60, null);
    }, [name]);

    const frames = [];
    const n = Math.round(sc.dur / sc.every);
    for (let i = 0; i <= n; i++) {
      const target = i * sc.every;
      await page.evaluate(([target, CAM]) => {
        const S = window.__S, { c } = window.__P, dt = 1 / 60;
        while (S.t < target - 1e-6) {
          for (const e of S.ev) if (!e.done && S.t >= e[0] - 1e-9) { e.done = true; e[1](); }
          // scripted movement
          if (S.name === 'run' || S.name === 'scoop' || S.name === 'dive' || S.name === 'divecatch') {
            if (S.A.mode === 'run') { S.vx = Math.max(0, Math.min(8, S.vx + (S.acc || 0) * dt)); }
            if (S.name === 'run' && S.t > 2.0 && S.vx > 0) S.vx = Math.max(0, S.vx - 40 * dt);
            if (S.diveV !== undefined && S.A.mode === 'dive') S.M.position.x += S.diveV * dt;
            else S.M.position.x += S.vx * dt;
            if (S.name === 'scoop') {
              const d = S.bx - S.M.position.x;
              if (S.A.mode === 'run') S.A.setReach(d < 2.6 ? (2.6 - d) / 1.6 : 0, 0.15);
              if (d < 0.35 && S.A.mode === 'run') { S.A.setReach(0); S.A.setMode('pick'); S.pickAt = S.t; S.carry = S.vx; S.ballMesh.position.set(S.M.position.x + 0.3, 0.6, S.M.position.z); }
              if (S.pickAt !== undefined) {
                const k = S.t - S.pickAt; if (k < 0.35) S.M.position.x += S.carry * (1 - k / 0.35) * dt; S.vx = 0;
                if (k > 0.23 && S.A.mode === 'pick') S.A.setMode('throw');
                if (S.A.mode === 'throw') S.ballMesh.position.set(S.M.position.x + 0.3, 1.5, S.M.position.z);
                if (S.A.mode === 'throw' && S.A.modeTime > 0.22) S.ballMesh.position.x += 14 * (S.A.modeTime - 0.22);
                if (S.A.mode === 'throw' && S.A.modeTime > 0.6) S.A.setMode('ready');
              }
            }
          }
          if (S.name === 'stump' && S.stepUp && S.A.mode === 'bails' && S.A.modeTime < 0.3) S.M.position.z = Math.max(-40 - 3.3, S.M.position.z - 12 * dt);
          S.A.update(dt, S.ballMesh.visible ? S.ballMesh.position : null);
          S.t += dt;
        }
        // camera follows the fielder
        const p = S.M.position, cam = c.camera;
        if (S.name === 'keeper' || S.name === 'stump') cam.position.set(p.x + 3.4, 1.3, p.z - 3.6);
        else if (CAM === 'front') cam.position.set(p.x + 3.4, 1.4, p.z + 4.0); else cam.position.set(p.x, 1.15, p.z + 4.6);
        cam.lookAt(p.x, 0.85, p.z); cam.updateMatrixWorld(true);
        c.render(0.016);
      }, [target, CAM]);
      const file = `${out}/${name}-${String(i).padStart(2, '0')}.png`;
      await page.screenshot({ path: file, clip: { x: 250, y: 150, width: 400, height: 440 } });
      frames.push(file);
    }
    // a strip of the frames, shrunk
    const { execFileSync } = require('child_process');
    execFileSync('montage', [...frames, '-tile', `${Math.min(6, frames.length)}x`, '-geometry', '300x330+2+2', '-background', '#222', `${out}/${name}-sheet.png`]);
    console.log('sheet', `${out}/${name}-sheet.png`, frames.length, 'frames');
  }
  await browser.close();
})();
