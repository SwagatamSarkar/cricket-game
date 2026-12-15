// Players at their real Broadcast size, the plain look beside the `?toon` outline, from the same frozen frame.
// Needs `npm run build && npx vite preview --port 5199`. Usage: node tools/playercompare.cjs <outdir>   env: PORT, VENUE, TIME
// Writes full frames (<moment>-plain.png / -toon.png) and sheet.png: 1:1 crops of each figure, then the same crops doubled.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const out = process.argv[2] || 'playercompare';
fs.mkdirSync(out, { recursive: true });
const W = 1440, H = 900; // a MacBook Air window; the game draws at most one pixel per CSS pixel
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
  await page.addInitScript(() => { try { localStorage.setItem('cricket-camera', 'broadcast'); } catch {} });
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&notutorial&quality=standard&seed=5&toon`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  await page.evaluate(([venue, time]) => {
    const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.autoplay = true; c.dbg.toss = { userWins: true, decision: 'bat' };
    c.start({ user: 'IND', opp: 'AUS', overs: 2, time, difficulty: 'medium', crowd: 'low', marker: 'off', pace: 'normal', motion: 'full', venue });
  }, [process.env.VENUE || 'london', process.env.TIME || 'day']);
  const rows = [];
  // [moment, the state to wait for, extra wait in ms, the figures to crop]
  const moments = [
    ['delivery', 'bowling', 250, ['batter', 'bowler', 'keeper']],
    ['fielding', 'hit', 900, ['batter', 'fielder']],
  ];
  for (const [name, state, wait, who] of moments) {
    await page.waitForFunction((s) => window.__cricket.state === s, state, { timeout: 180000, polling: 'raf' });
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
    for (const look of ['plain', 'toon']) {
      await page.evaluate((look) => { window.__toon.visible = look === 'toon'; window.__cricket.render(0); }, look);
      const file = path.join(out, `${name}-${look}.png`);
      await page.screenshot({ path: file });
      const hidden = await page.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important }' });
      await page.evaluate(() => window.__cricket.render(0));
      for (const b of boxes) {
        if (!b.foot) continue;
        const tall = b.foot.y - b.head.y, ch = Math.round(Math.max(90, tall * 1.45)), cw = Math.round(ch * 1.1);
        const clip = { x: Math.max(0, Math.min(W - cw, Math.round(b.foot.x - cw / 2))), y: Math.max(0, Math.min(H - ch, Math.round((b.foot.y + b.head.y) / 2 - ch / 2))), width: cw, height: ch };
        const png = (await page.screenshot({ clip })).toString('base64');
        let row = rows.find((r) => r.key === `${name} ${b.who}`);
        if (!row) rows.push(row = { key: `${name} ${b.who}`, tall: Math.round(tall), cw, ch });
        row[look] = png;
      }
      await hidden.evaluate((e) => e.remove());
    }
    for (const b of boxes) if (!b.foot) console.log('not on screen:', name, b.who);
    await page.evaluate(() => { window.__toon.visible = true; window.__cricket.dbg.paused = false; });
  }
  const hulls = await page.evaluate(() => { let n = 0; window.__cricket.strikerRig.root.parent.traverseVisible((o) => { if (o.isMesh && o.material === window.__toon) n++; }); return n; });
  console.log('outline meshes (extra draw calls when on):', hulls);
  const sheet = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const img = (png, r, k) => `<td><img width="${r.cw * k}" height="${r.ch * k}" style="image-rendering:pixelated" src="data:image/png;base64,${png}"></td>`;
  await sheet.setContent('<body style="margin:12px;background:#222;color:#eee;font:14px sans-serif"><table><tr><th></th><th>now, real size</th><th>outline, real size</th><th>now, 2x</th><th>outline, 2x</th></tr>'
    + rows.map((r) => `<tr><td>${r.key}<br>${r.tall} px tall</td>${img(r.plain, r, 1)}${img(r.toon, r, 1)}${img(r.plain, r, 2)}${img(r.toon, r, 2)}</tr>`).join('') + '</table></body>');
  await sheet.screenshot({ path: path.join(out, 'sheet.png'), fullPage: true });
  console.log(rows.map((r) => `${r.key}: ${r.tall} px`).join('\n'));
  await browser.close();
})();
