// v9.3 contact sheet: every figure at its REAL Broadcast size (a 1440x900 window, the camera Sego plays on), cropped 1:1 and doubled, for several
// moments of a ball and each time of day. This is the look gate for player work: judge motion and colour blocking here, not in a close-up.
// Needs `npm run build && npx vite preview --port 5199`.
// Usage: node tools/playersheet.cjs <outdir>   env: PORT, VENUE, TIMES (default day,night), W, H, TOON=1 (outline pass on), SEED
// Writes <time>-<moment>.png (the whole frame, UI hidden) and sheet-<time>.png (crops per figure per moment, 1:1 then 2x), and prints each figure's pixel height.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const out = process.argv[2] || 'playersheet';
fs.mkdirSync(out, { recursive: true });
const W = +process.env.W || 1440, H = +process.env.H || 900;
// [name, state to wait for, extra wait in ms once there, figures to crop]. The game runs at real speed (software GL is slow), so the moments are close, not exact.
const MOMENTS = [
  ['runup', 'runup', 700, ['bowler', 'batter', 'keeper']],
  ['release', 'bowling', 60, ['bowler', 'batter', 'keeper']],
  ['contact', 'hit', 40, ['batter', 'keeper', 'fielder']],
  ['fielding', 'hit', 900, ['fielder', 'batter']],
  ['aftermath', 'result', 500, ['batter', 'bowler', 'fielder', 'keeper']],
];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  for (const time of (process.env.TIMES || 'day,night').split(',')) {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
    await page.addInitScript(() => { try { localStorage.setItem('cricket-camera', 'broadcast'); } catch {} });
    await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&notutorial&quality=standard&seed=${process.env.SEED || 5}${process.env.TOON ? '&toon' : ''}`);
    await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
    await page.evaluate(([venue, time]) => {
      const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.autoplay = true; c.dbg.toss = { userWins: true, decision: 'bat' };
      c.start({ user: 'IND', opp: 'AUS', overs: 3, time, difficulty: 'medium', crowd: 'low', marker: 'off', pace: 'normal', motion: 'full', venue });
    }, [process.env.VENUE || 'london', time]);
    const rows = [];
    for (const [name, state, wait, who] of MOMENTS) {
      // wait for the state to begin; for the second ball on, so each moment is a different delivery and nothing is cut short
      await page.waitForFunction((s) => window.__cricket.state === s, state, { timeout: 240000, polling: 'raf' });
      await page.waitForTimeout(wait);
      await page.evaluate(() => { window.__cricket.dbg.paused = true; });
      await page.waitForTimeout(300);
      const boxes = await page.evaluate((who) => {
        const c = window.__cricket, cam = c.camera, V = cam.position.constructor;
        const at = (o, y) => { const v = new V(); o.getWorldPosition(v); v.y = y; v.project(cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, z: v.z }; };
        const onScreen = (p) => p.z < 1 && p.x > 0 && p.x < innerWidth && p.y > 0 && p.y < innerHeight;
        const roots = { batter: [c.strikerRig.root], bowler: [c.bowlerAnim.root], keeper: [c.keeper.mesh], fielder: c.fielders.map((f) => f.mesh) };
        return who.map((w) => {
          const seen = roots[w].map((o) => ({ foot: at(o, 0), head: at(o, 1.95) })).filter((b) => onScreen(b.foot) && onScreen(b.head))
            .sort((a, b) => (b.foot.y - b.head.y) - (a.foot.y - a.head.y));
          return seen.length ? { who: w, ...seen[0] } : { who: w };
        });
      }, who);
      await page.screenshot({ path: path.join(out, `${time}-${name}-ui.png`) });
      const hidden = await page.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important }' });
      await page.evaluate(() => window.__cricket.render(0));
      await page.screenshot({ path: path.join(out, `${time}-${name}.png`) });
      for (const b of boxes) {
        if (!b.foot) { console.log('not on screen:', time, name, b.who); continue; }
        const tall = b.foot.y - b.head.y, ch = Math.round(Math.max(90, tall * 1.45)), cw = Math.round(ch * 1.1);
        const clip = { x: Math.max(0, Math.min(W - cw, Math.round(b.foot.x - cw / 2))), y: Math.max(0, Math.min(H - ch, Math.round((b.foot.y + b.head.y) / 2 - ch / 2))), width: cw, height: ch };
        rows.push({ key: `${name} ${b.who}`, tall: Math.round(tall), cw, ch, png: (await page.screenshot({ clip })).toString('base64') });
      }
      await hidden.evaluate((e) => e.remove());
      await page.evaluate(() => { window.__cricket.dbg.paused = false; });
      // the next moment must come from a later ball: let this one pass
      if (state === 'result' || name === 'fielding') await page.waitForFunction(() => ['runup', 'pick', 'aim', 'finished'].includes(window.__cricket.state), null, { timeout: 120000, polling: 'raf' });
      else if (name === 'contact') await page.waitForFunction(() => window.__cricket.state !== 'hit', null, { timeout: 60000, polling: 'raf' }).catch(() => {});
    }
    await page.close(); // the game page keeps rendering and starved the sheet's screenshot (Unable to capture screenshot)
    const sheet = await browser.newPage({ viewport: { width: 1100, height: 800 } });
    const img = (r, k) => `<td><img width="${r.cw * k}" height="${r.ch * k}" style="image-rendering:pixelated" src="data:image/png;base64,${r.png}"></td>`;
    await sheet.setContent(`<body style="margin:12px;background:#222;color:#eee;font:14px sans-serif"><h3>${time} · ${W}x${H} · Broadcast · real size, then 2x</h3><table>`
      + rows.map((r) => `<tr><td>${r.key}<br>${r.tall} px tall</td>${img(r, 1)}${img(r, 2)}</tr>`).join('') + '</table></body>');
    await sheet.waitForTimeout(300);
    await sheet.screenshot({ path: path.join(out, `sheet-${time}.png`), fullPage: true });
    console.log(time + '\n' + rows.map((r) => `  ${r.key}: ${r.tall} px`).join('\n'));
    await sheet.close();
  }
  await browser.close();
})();
