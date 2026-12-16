// v8.1.2: where does the frame time go around contact? Plays rendered autoplay matches and lists the slowest frames in the
// 0.6 s after each hit against the median frame. JS time only (tick + render submission); software GL is slow, so read the
// SPIKES relative to the median, not the absolute numbers. Needs `npm run build && npx vite preview --port 5199`.
// Also draw calls and triangles per drawn frame (every pass: shadows, scene, post), for comparing grounds.
// Usage: node tools/hitprof.cjs [hits=12] ; env PORT, FX=1 (force effects), SEED, VENUE=id (see src/stadium/venues.js), QUALITY=standard
const { chromium } = require('playwright');
const HITS = +process.argv[2] || 12;
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash&seed=${process.env.SEED || 4}&quality=${process.env.QUALITY || 'standard'}`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  let res = await page.evaluate(async ([HITS, FX, VENUE]) => {
    const c = window.__cricket, d = c.dbg;
    d.skipIntro = true; d.skipOutro = true; d.autoplay = true; d.fx = !!FX; d.prof = [];
    d.toss = { userWins: true, decision: 'bat' };
    c.start({ user: 'IND', opp: 'AUS', overs: 5, time: 'day', difficulty: 'medium', crowd: 'normal', marker: 'auto', pace: 'quick', motion: 'full', ...(VENUE ? { venue: VENUE } : {}) });
    while (c.state === 'menu') await new Promise((r) => setTimeout(r, 50)); // cfg is the new match's once the start fade is over
    if (VENUE && c.cfg.venue !== VENUE) return { badVenue: c.cfg.venue };
    const t0 = Date.now();
    while (Date.now() - t0 < 170000 && (d.hits ? d.hits.length : 0) < HITS) await new Promise((r) => setTimeout(r, 200));
    const outs = d.log.filter((l) => l.shot).map((l) => l.runs);
    return { prof: d.prof, outs, venue: c.cfg.venue };
  }, [HITS, !!process.env.FX, process.env.VENUE || '']);
  if (res.badVenue !== undefined) { console.log(`unknown VENUE "${process.env.VENUE}"`); process.exitCode = 1; return browser.close(); }
  console.log('venue', res.venue);
  const outs = res.outs; res = res.prof;
  const med = res.map((r) => r.ms).sort((a, b) => a - b)[Math.floor(res.length / 2)];
  console.log('frames', res.length, 'median JS ms', med.toFixed(1));
  const rows = res.map((r, i) => ({ ...r, i })).filter((r) => r.state === 'hit' && r.hit >= 0 && r.hit < 0.6);
  const worst = [...rows].sort((a, b) => b.ms - a.ms).slice(0, 12);
  for (const r of worst) console.log(`frame ${r.i} hit#${r.hits} t+${r.hit.toFixed(2)}s  js ${r.ms.toFixed(1)} ms  wall ${r.wall.toFixed(0)} ms  steps ${r.n}`);
  // first frame after each hit
  // resources created during play: shader programs, textures and geometries that appear after the first ball
  const grow = [];
  for (let i = 1; i < res.length; i++) for (const k of ['progs', 'tex', 'geo']) if (res[i][k] > res[i - 1][k] && res[i].state !== 'menu') grow.push(`${k} ${res[i - 1][k]}->${res[i][k]} at frame ${i} (${res[i].state}, hit t+${res[i].hit.toFixed(2)}s)`);
  console.log('resource growth after the menu:', grow.length ? '\n  ' + grow.slice(0, 20).join('\n  ') : 'none');
  const drawn = (list, k) => list.filter((r) => r.calls > 0 && r.state !== 'menu').map((r) => r[k]).sort((a, b) => a - b); // a frame with no sim step draws nothing
  for (const [k, label] of [['calls', 'draw calls'], ['tris', 'triangles ']]) {
    const all = drawn(res, k), hit = drawn(rows, k);
    console.log(`${label}: median ${all[all.length >> 1]} p95 ${all[Math.floor(all.length * 0.95)]} max ${all[all.length - 1]} (the max is the replay prewarm); max in the 0.6 s after a hit ${hit.length ? hit[hit.length - 1] : '-'}`);
  }
  // v8.1.3: split by what the hit was worth (hit# k is the k-th ball with a shot; boundary = 4 or 6 runs)
  const grp = (f) => { const a = res.filter((r) => r.state === 'hit' && r.hit >= 0 && r.hit < 1.5 && r.hits > 0 && f(outs[r.hits - 1])).map((r) => r.ms).sort((x, y) => x - y); return a.length ? `n=${a.length} median ${a[a.length >> 1].toFixed(1)} p95 ${a[Math.floor(a.length * 0.95)].toFixed(1)} max ${a[a.length - 1].toFixed(1)}` : 'none'; };
  console.log('fours/sixes  :', grp((r) => r === 4 || r === 6));
  console.log('other hits   :', grp((r) => r !== 4 && r !== 6));
  const worstB = res.map((r, i) => ({ ...r, i })).filter((r) => r.state === 'hit' && r.hits > 0 && (outs[r.hits - 1] === 4 || outs[r.hits - 1] === 6)).sort((a, b) => b.ms - a.ms).slice(0, 8);
  for (const r of worstB) console.log(`  boundary frame ${r.i} hit#${r.hits} (${outs[r.hits - 1]}) t+${r.hit.toFixed(2)}s js ${r.ms.toFixed(1)} ms calls ${r.calls} geo ${r.geo}`);
  const firsts = []; let last = -1;
  for (const r of res) { if (r.hits !== last && r.hit >= 0) { firsts.push(r); } last = r.hits; }
  console.log('first frame after each hit (js ms):', firsts.map((r) => r.ms.toFixed(0)).join(' '));
  await browser.close();
})();
