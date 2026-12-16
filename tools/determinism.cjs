// Records a match driven by scripted inputs, replays the log in a fresh page and compares the two. Exits 1 when the replay
// differs, the match or replay does not finish, the page throws, or the game reports an unlisted state change.
// Needs `npm run build && npx vite preview --port 5199`. Usage: node tools/determinism.cjs [seed] ; env OVERS, PORT, CAM, PACE, RENDER,
// REC (where the recorded log is written; default the system temp folder)
const { chromium } = require('playwright');
const problems = [];
const URL = `http://localhost:${process.env.PORT || 5199}/?nosplash`;
const CFG = { user: 'IND', opp: 'AUS', overs: +process.env.OVERS || 2, time: 'day', difficulty: 'medium', crowd: 'off', marker: 'auto', pace: process.env.PACE || 'quick', motion: 'full' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage();
  page.on('pageerror', (e) => { console.log('PAGEERROR', e.message); problems.push('page error while recording: ' + e.message); });
  await page.goto(URL + '&seed=' + (process.argv[2] || 12345));
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  // human driver: dispatches real DOM events from its own random stream
  const rec = await page.evaluate(async ([cfg, renderMode, cam]) => {
    const c = window.__cricket, d = c.dbg;
    if (!renderMode) { d.noRender = true; d.fixedDt = 1 / 60; d.stepsPerTick = 60; d.fx = true; } d.skipIntro = true; d.skipOutro = true;
    let h = 99; const hr = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    const key = (t, k) => window.dispatchEvent(new KeyboardEvent(t, { key: k }));
    let held = null, next = 0, swung = false;
    d.afterTick = () => {
      const tk = c.simTick, st = c.state;
      if (cam === 'switch' && tk === 1500) c.setCamera('broadcast'); // v7.4: a mid-match camera change must replay identically
      if (tk < next) return;
      if (st === 'toss') { key('keydown', '1'); key('keyup', '1'); key('keydown', ' '); key('keyup', ' '); next = tk + 20; return; }
      if (c.match && c.match.isOver && st === 'finished') return;
      if (st === 'pick' || st === 'aim' || st === 'finished') { key('keydown', ' '); key('keyup', ' '); next = tk + 15 + Math.floor(hr() * 10); return; }
      if (st === 'bowling' && c.userBatting) {
        if (!held && hr() < 0.3) { held = hr() < 0.5 ? 'd' : 'a'; key('keydown', held); }
        const b = c.ball;
        if (!swung && b.z > -2.2 + hr() * 0.6 - 3) { swung = true; window.dispatchEvent(new PointerEvent('pointerdown', { button: 0 })); }
      } else { swung = false; if (held) { key('keyup', held); held = null; } }
    };
    if (cam === 'broadcast') c.setCamera('broadcast'); else c.setCamera('classic');
    c.start(cfg);
    const t0 = Date.now();
    while (Date.now() - t0 < 600000) {
      await new Promise((r) => setTimeout(r, 200));
      if (c.match && c.match.isOver && c.state === 'finished') break;
    }
    d.afterTick = null;
    const log = c.lastLog;
    return { log, state: c.state, over: !!(c.match && c.match.isOver), bad: c.badChanges };
  }, [CFG, !!process.env.RENDER, process.env.CAM || 'classic']);
  console.log('recorded: over', rec.over, 'seed', rec.log && rec.log.seed, 'balls', rec.log && rec.log.balls.length, 'inputs', rec.log && rec.log.inputs.length, 'ticks', rec.log && rec.log.ticks);
  for (const b of rec.bad) problems.push(`unlisted state change while recording: ${b.from} -> ${b.to} at tick ${b.tick}`);
  if (!rec.over) problems.push(`the recorded match did not finish (state ${rec.state})`);
  if (!rec.log) { problems.push('no log was recorded'); await browser.close(); return report(); }
  require('fs').writeFileSync(process.env.REC || require('path').join(require('os').tmpdir(), 'cricket-rec.json'), JSON.stringify(rec.log));
  // replay in a fresh page
  const p2 = await browser.newPage();
  p2.on('pageerror', (e) => { console.log('PAGEERROR2', e.message); problems.push('page error while replaying: ' + e.message); });
  await p2.goto(URL);
  await p2.waitForFunction(() => window.__cricket && window.__cricket.menu);
  const rep = await p2.evaluate(async (log) => {
    const c = window.__cricket, d = c.dbg;
    d.noRender = true; d.stepsPerTick = 60;
    const r = c.startReplay(log);
    const t0 = Date.now();
    while (Date.now() - t0 < 120000 && !c.replayDone) await new Promise((r) => setTimeout(r, 200));
    return { r, done: c.replayDone ? { fp: c.replayDone.fingerprint, balls: c.replayDone.balls, ticks: c.replayDone.ticks } : null, log: c.replayDone ? c.replayDone.log : (c.lastLog), bad: c.badChanges };
  }, rec.log);
  const fpMod = await import('' + require('path').resolve(__dirname, '..') + '/src/core/eventlog.js');
  console.log('original fp', fpMod.fingerprint(rec.log), 'ticks', rec.log.ticks);
  console.log('replay', JSON.stringify(rep.done), rep.r);
  const a=rec.log.balls,b=rep.log.balls;let d=-1;for(let i=0;i<Math.max(a.length,b.length);i++){if(JSON.stringify(a[i])!==JSON.stringify(b[i])){d=i;break;}}
  console.log('first diverging ball',d,d>=0?JSON.stringify(a[d])+' VS '+JSON.stringify(b[d]):'none');
  for (const x of rep.bad) problems.push(`unlisted state change while replaying: ${x.from} -> ${x.to} at tick ${x.tick}`);
  if (!rep.done) problems.push('the replay did not finish');
  else if (rep.done.fp !== fpMod.fingerprint(rec.log) || rep.done.ticks !== rec.log.ticks) problems.push('the replay differs from the recording');
  if (d >= 0) problems.push('ball ' + d + ' differs');
  await browser.close();
  report();
})().catch((e) => { console.error(e); process.exit(1); });

function report() {
  if (!problems.length) return console.log('PASS');
  for (const p of problems) console.log('FAIL', p);
  process.exitCode = 1;
}
