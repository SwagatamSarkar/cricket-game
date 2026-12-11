// v8.6 motion smoothness tool. Plays a short autoplay match headless, records every joint of the batters, the bowler, the keeper and the
// fielders at every rig update, and reports the biggest frame-to-frame jumps in speed (second differences of position), by rig,
// joint and mode. A hand or foot that is driven at a contact or release moment is expected to move fast; an elbow or a knee that
// jumps while its hand or foot is steady is a bend that pops. Needs `npx vite preview --port 5199`.
// Usage: PORT=5199 OVERS=2 node tools/jitter.cjs [outfile.json]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&seed=${process.env.SEED || 7}`);
  let got = null; // the page reloads after a match, so the logs are sent out as soon as it finishes
  await page.exposeFunction('__sink', (j) => { got = j; });
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  await page.evaluate((overs) => {
    const c = window.__cricket, d = c.dbg;
    d.noRender = true; d.fixedDt = 1 / 60; d.stepsPerTick = 20; d.skipIntro = true; d.autoplay = true; d.skipOutro = true;
    d.toss = { userWins: true, decision: 'bat' };
    const logs = window.__LOG = {};
    const hook = (name, rigObj, modeOf) => {
      const rig = rigObj.rig || rigObj, orig = rig.update;
      logs[name] = [];
      rig.update = function (...a) {
        const r = orig.apply(this, a);
        if (!window.__sent && (c.state === 'finished' || c.state === 'result')) { window.__sent = true; window.__sink(JSON.stringify(logs)); }
        const j = rig.joints, rp = rig.root.position, v = (p) => [p.x - rp.x, p.y, p.z - rp.z]; // relative to the figure's root, so running and teleports do not count
        logs[name].push({ ry: rig.root.rotation.y, rx: rig.root.position.x, rz: rig.root.position.z, s: c.state, m: modeOf ? modeOf() : '', aR: v(j.armR.b), hR: v(j.armR.c), aL: v(j.armL.b), hL: v(j.armL.c), kR: v(j.legR.b), fR: v(j.legR.c), kL: v(j.legL.b), fL: v(j.legL.c) });
        return r;
      };
    };
    c.batters.forEach((b, i) => hook('batter' + i, b, () => b.mode));
    hook('bowler', c.bowlerAnim, () => 'bowl');
    hook('keeper', c.keeper.anim, () => c.keeper.anim.mode);
    c.fielders.slice(0, 6).forEach((f, i) => hook('fielder' + i, f.anim, () => f.anim.mode));
    c.start({ user: 'IND', opp: 'AUS', overs, time: 'day', difficulty: 'medium', crowd: 'off', marker: 'off', pace: 'quick', motion: 'full' });
  }, +process.env.OVERS || 2);
  for (let i = 0; i < 600 && !got; i++) await new Promise((r) => setTimeout(r, 1000));
  if (!got) { console.log('no logs'); process.exit(1); }
  const logs = JSON.parse(got);
  if (process.env.RAW) fs.writeFileSync(process.env.RAW, got);
  await browser.close();
  const J = ['aR', 'hR', 'aL', 'hL', 'kR', 'fR', 'kL', 'fL'], NAME = { aR: 'elbowR', hR: 'handR', aL: 'elbowL', hL: 'handL', kR: 'kneeR', fR: 'footR', kL: 'kneeL', fL: 'footL' };
  const rows = [];
  for (const [rig, L] of Object.entries(logs)) {
    for (const k of J) {
      for (let i = 1; i < L.length - 1; i++) {
        const p = L[i - 1][k], q = L[i][k], r = L[i + 1][k];
        const d2 = Math.hypot(p[0] - 2 * q[0] + r[0], p[1] - 2 * q[1] + r[1], p[2] - 2 * q[2] + r[2]);
        const v = Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]), v0 = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        if (v > 0.5 || v0 > 0.5 || Math.hypot(L[i + 1].rx - L[i].rx, L[i + 1].rz - L[i].rz) > 0.3 || Math.hypot(L[i].rx - L[i - 1].rx, L[i].rz - L[i - 1].rz) > 0.3) continue; // teleports (a figure reset to a spot, 30 m/s or more) are not animation
        rows.push({ rig: rig.replace(/\d+$/, ''), id: rig, joint: NAME[k], d2, mode: L[i].m, state: L[i].s, i });
      }
    }
  }
  // whole-figure snaps: the heading turning, or the figure jumping, in one frame (these also show up above as every joint jumping at once)
  const snaps = {};
  for (const [rig, L] of Object.entries(logs)) {
    for (let i = 1; i < L.length; i++) {
      let dy = L[i].ry - L[i - 1].ry; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const dp = Math.hypot(L[i].rx - L[i - 1].rx, L[i].rz - L[i - 1].rz);
      const kinds = [];
      if (Math.abs(dy) > 0.35) kinds.push('turn');
      if (dp > 0.3) kinds.push('jump');
      for (const kd of kinds) { const key = `${rig.replace(/\d+$/, '')}/${kd}/${L[i - 1].m || '-'}->${L[i].m || '-'}`; (snaps[key] = snaps[key] || []).push(kd === 'turn' ? +dy.toFixed(2) : +dp.toFixed(2)); }
    }
  }
  console.log('\nwhole-figure snaps in one frame (turn > 0.35 rad or jump > 0.3 m), count and example sizes:');
  for (const [k, a] of Object.entries(snaps).sort((x, y) => y[1].length - x[1].length).slice(0, 25)) console.log(String(a.length).padStart(5), k, a.slice(0, 3).join(' '));
  const group = {};
  for (const r of rows) { const key = `${r.rig}/${r.mode || '-'}/${r.joint}`; (group[key] = group[key] || []).push(r.d2); }
  const stat = Object.entries(group).map(([k, a]) => { a.sort((x, y) => x - y); return { k, n: a.length, p99: a[Math.floor(a.length * 0.99)], max: a[a.length - 1] }; });
  stat.sort((a, b) => b.max - a.max);
  console.log('worst frame-to-frame jumps (second difference of position, metres per frame squared; 0.05 is a hard hit):');
  for (const s of stat.slice(0, 25)) console.log(s.max.toFixed(3).padStart(7), 'p99', s.p99.toFixed(3).padStart(6), String(s.n).padStart(6), s.k);
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(stat, null, 1));
})();
