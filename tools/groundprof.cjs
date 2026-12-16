// v8.27 (roadmap item 6): draw calls and triangles for every ground, so a stadium upgrade has a budget to hold. One fresh page per
// ground, Standard quality, the home camera at the start of a ball; counts every pass (shadows, scene, post) like tools/hitprof.cjs.
// Needs `npm run build && npx vite preview --port 5199`. Usage: node tools/groundprof.cjs [out.json]
//   env PORT, FRAMES=10 (frames sampled per ground), IDS=a,b (some grounds), TIME=day|dusk|night, QUALITY=standard, CAM=classic|broadcast
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const { VENUES } = await import('../src/stadium/venues.js');
  const ids = process.env.IDS ? process.env.IDS.split(',') : VENUES.map((v) => v.id);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const rows = [];
  for (const id of ids) {
    const v = VENUES.find((x) => x.id === id);
    if (!v) { console.log('unknown ground', id); continue; }
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    let errs = 0; page.on('pageerror', () => { errs++; });
    try {
      await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&notutorial&seed=5&quality=${process.env.QUALITY || 'standard'}`);
      await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
      const r = await page.evaluate(async ([id, TIME, CAM, FRAMES]) => {
        const c = window.__cricket, d = c.dbg;
        d.skipIntro = true; d.toss = { userWins: true, decision: 'bat' }; d.prof = [];
        c.start({ user: 'IND', opp: 'AUS', overs: 2, time: TIME, difficulty: 'medium', crowd: 'normal', marker: 'off', pace: 'quick', motion: 'full', venue: id, ...(CAM ? { camera: CAM } : {}) });
        const t0 = Date.now();
        while (!['runup', 'bowling'].includes(c.state) && Date.now() - t0 < 90000) await new Promise((r) => setTimeout(r, 100));
        await new Promise((r) => setTimeout(r, 800));
        d.prof.length = 0;
        const t1 = Date.now();
        while (d.prof.filter((f) => f.calls > 0).length < FRAMES && Date.now() - t1 < 30000) await new Promise((r) => setTimeout(r, 100));
        const f = d.prof.filter((x) => x.calls > 0), med = (k) => { const a = f.map((x) => x[k]).sort((p, q) => p - q); return a[a.length >> 1]; };
        return { frames: f.length, calls: med('calls'), tris: med('tris'), geo: med('geo'), tex: med('tex'), ms: +med('ms').toFixed(1), time: c.cfg.time };
      }, [id, process.env.TIME || v.defaultTime || 'day', process.env.CAM || '', +process.env.FRAMES || 10]);
      rows.push({ id, city: v.city, bowl: v.stadium.bowl, cap: v.stadium.capacity, roof: v.stadium.roof, feature: v.stadium.feature, landmarks: (v.skyline.landmarks || []).length, ...r, errs });
      console.log(`${id.padEnd(16)} calls ${String(r.calls).padStart(5)} tris ${String(r.tris).padStart(8)} geo ${String(r.geo).padStart(5)} js ${r.ms} ms ${v.stadium.capacity}/${v.stadium.roof}${errs ? ' ERRORS ' + errs : ''}`);
    } catch (e) { console.log(id, 'FAILED', e.message); rows.push({ id, error: e.message }); }
    await page.close();
  }
  await browser.close();
  const ok = rows.filter((r) => r.calls);
  const by = (k) => [...ok].sort((a, b) => b[k] - a[k]);
  console.log('\nmost draw calls:', by('calls').slice(0, 5).map((r) => `${r.id} ${r.calls}`).join(', '));
  console.log('fewest draw calls:', by('calls').slice(-5).map((r) => `${r.id} ${r.calls}`).join(', '));
  console.log('most triangles:', by('tris').slice(0, 5).map((r) => `${r.id} ${r.tris}`).join(', '));
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(rows, null, 1));
  console.log('DONE');
})();
