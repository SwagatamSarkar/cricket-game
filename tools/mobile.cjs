// Mobile-emulated pass (v8.34): a touch phone (hasTouch, isMobile, 3x pixels) at 844x390 and 390x844. Walks the menu screens, starts a match, bowls,
// plays to the result card and the nets, checks that nothing throws, that the rotate card appears in portrait play (and stops the game) but not in the
// menu, that the title says touch controls are coming, and that the main panels fit the screen. Writes a screenshot per step.
// It does NOT cover touch feel, real frame rate, memory or a real phone's browser chrome. Needs `npm run build && npx vite preview --port 5199`.
// Usage: OUT=dir node tools/mobile.cjs   (env PORT, ONLY=landscape|portrait|touch|overlap)
const { chromium } = require('playwright');
const path = require('path');
const BASE = `http://localhost:${process.env.PORT || 5199}/?quality=low&seed=7&notutorial`;
const OUT = process.env.OUT || '.';
const SIZES = [{ name: 'landscape', width: 844, height: 390 }, { name: 'portrait', width: 390, height: 844 }].filter((s) => !process.env.ONLY || s.name === process.env.ONLY); // ONLY=touch runs just the v8.36 touch pass
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const problems = [];
const note = (size, what) => { problems.push(`${size}: ${what}`); console.log('PROBLEM', size, what); };

async function run(browser, sz) {
  const ctx = await browser.newContext({ viewport: { width: sz.width, height: sz.height }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text() + (m.location().url || ''))) errors.push('console error: ' + m.text()); });
  const shot = (n) => page.screenshot({ path: path.join(OUT, `${sz.name}-${n}.png`) });
  // which visible elements of this selector list run off the screen (px, with 1px of slack)
  const fits = async (label, sels) => {
    const bad = await page.evaluate((list) => list.flatMap((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map((e) => {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const out = r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1;
      // a scrollable container may be taller than the screen on purpose
      const scrolls = e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY);
      return out && !scrolls ? `${s} ${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)}` : null;
    }).filter(Boolean)), sels);
    for (const b of bad) note(sz.name, `${label}: ${b} is outside ${sz.width}x${sz.height}`);
  };
  const state = () => page.evaluate(() => window.__cricket.state);
  const tickN = () => page.evaluate(() => window.__cricket.simTick);
  const step = (n) => page.evaluate((k) => window.__cricket.stepTicks(k), n);
  const until = async (pred, what, n = 30, limit = 4000) => { for (let i = 0; i < limit; i++) { await step(n); if (await page.evaluate(pred)) return; } note(sz.name, `timed out: ${what}`); };

  await page.goto(BASE);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu, null, { timeout: 120000 });
  // viewport and gesture settings
  const meta = await page.evaluate(() => document.querySelector('meta[name=viewport]').content);
  if (!/viewport-fit=cover/.test(meta) || !/user-scalable=no/.test(meta)) note(sz.name, `viewport meta: ${meta}`);
  const css = await page.evaluate(() => ({ ob: getComputedStyle(document.body).overscrollBehaviorY, canvas: getComputedStyle(document.querySelector('canvas')).touchAction, menu: getComputedStyle(document.getElementById('menu')).touchAction }));
  if (css.ob !== 'none' || css.canvas !== 'none' || css.menu !== 'pan-y') note(sz.name, `gesture css ${JSON.stringify(css)}`);
  // the title
  await page.evaluate(() => window.__cricket.menu.go('splash')); await page.waitForTimeout(2500);
  await shot('title');
  if (!(await page.locator('.sp-touch').isVisible())) note(sz.name, 'title: the touch note is not visible'); else if (!/Casual/.test(await page.locator('.sp-touch').innerText())) note(sz.name, 'title: wrong touch note text');
  // a real touch scroll of the home screen must move it (a touch-action mistake would block it)
  await page.evaluate(() => window.__cricket.menu.go('home')); await page.waitForTimeout(400);
  const cdp = await ctx.newCDPSession(page);
  const room = await page.evaluate(() => { const m = document.getElementById('menu'); return m.scrollHeight - m.clientHeight; });
  if (room > 20) {
    await cdp.send('Input.synthesizeScrollGesture', { x: sz.width / 2, y: sz.height * 0.7, yDistance: -150, speed: 600, gestureSourceType: 'touch' });
    await page.waitForTimeout(500);
    if (!(await page.evaluate(() => document.getElementById('menu').scrollTop > 0))) note(sz.name, 'the home screen does not scroll by touch');
  } else console.log(sz.name, 'home screen fits without scrolling');
  // menu screens, portrait included: the card must not show over them
  for (const s of ['home', 'setup', 'settings', 'challenges', 'series', 'tournament', 'leagues']) {
    await page.evaluate((n) => window.__cricket.menu.go(n), s); await page.waitForTimeout(350);
    await shot('menu-' + s);
    if (await page.locator('#rotate').isVisible()) note(sz.name, `menu ${s}: the rotate card covers the menu`);
    await fits('menu ' + s, ['#menu .mwrap', '#menu .splash']);
  }
  // a match: batting first, to the first ball, the toss and the bowling panel
  await page.evaluate(() => { const d = window.__cricket.dbg; d.paused = true; d.fx = true; d.toss = { userWins: true, decision: 'bowl' }; window.__cricket.start({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', crowd: 'normal', marker: 'auto', pace: 'quick', motion: 'full' }); });
  if (sz.name === 'portrait') {
    await until(() => window.__cricket.state !== 'menu', 'the toss (portrait)', 5, 600);
    await page.waitForTimeout(900); // the layout check runs twice a second
    if (!(await page.locator('#rotate').isVisible())) note(sz.name, 'play: no rotate card in portrait');
    const t0 = await tickN(); await step(120); const t1 = await tickN();
    if (t1 !== t0) note(sz.name, 'play: the game kept running behind the rotate card');
    await shot('play-rotate');
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(800);
    if (await page.locator('#rotate').isVisible()) note(sz.name, 'play: the rotate card stayed after turning to landscape');
    await shot('play-after-turn');
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(800);
    if (!(await page.locator('#rotate').isVisible())) note(sz.name, 'play: the rotate card did not return');
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(800);
  }
  await until(() => ['toss', 'intro'].includes(window.__cricket.state), 'the toss', 5, 400);
  await page.waitForTimeout(600); await shot('toss');
  await fits('toss', ['#tossCard']);
  await until(() => window.__cricket.state === 'intro', 'the intro');
  await page.keyboard.press(' '); await page.keyboard.press(' ');
  await until(() => ['aim', 'pick'].includes(window.__cricket.state), 'bowler pick or aim');
  await page.waitForTimeout(300); await shot('bowl-pick'); await fits('bowler list', ['#bowlpanel']);
  if ((await state()) === 'pick') { await page.keyboard.press(' '); }
  await until(() => window.__cricket.state === 'aim', 'aim', 10, 800);
  await step(5); await page.waitForTimeout(300); await shot('bowl-panel');
  await fits('bowl panel', ['#bowlpanel', '#score', '#bowlcard', '#cards']);
  // play on to the result with the bot, then the result card
  await page.evaluate(() => { window.__cricket.dbg.autoplay = true; window.__cricket.dbg.holdBreak = false; });
  await until(() => window.__cricket.state === 'finished', 'the match', 60, 6000);
  await step(30); await page.waitForTimeout(1200); await shot('result');
  if (!(await page.locator('#result.show').count())) note(sz.name, 'result card is not showing');
  await fits('result card', ['#rcard']);
  // the nets
  await page.evaluate(() => { window.__cricket.dbg.autoplay = false; window.__cricket.menu.go('home'); window.__cricket.menu.show(); });
  await page.waitForTimeout(500);
  // home: every card on one row, and the Nets card opens a choice of batting or bowling
  const rows = await page.evaluate(() => new Set([...document.querySelectorAll('.modes .mode:not(.quick)')].map((e) => Math.round(e.getBoundingClientRect().top))).size);
  if (sz.name === 'landscape' && rows !== 1) note(sz.name, `home: the mode cards sit on ${rows} rows`);
  await page.evaluate(() => document.getElementById('m-nets').click()); await page.waitForTimeout(300); await shot('nets-choice');
  if (!(await page.locator('#netspick.open').count())) note(sz.name, 'the Nets card did not open the choice');
  else { await fits('nets choice', ['#netspick .np-box']); await page.locator('#netspick .np-btn[data-mode=bat]').click(); await step(90); await page.waitForTimeout(300); if (!(await page.evaluate(() => window.__cricket.practice.on))) note(sz.name, 'Batting in the choice did not start the nets'); }
  if ((await page.evaluate(() => window.__cricket.practice.on)) !== true) await page.evaluate(() => { window.__cricket.startPractice({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', crowd: 'normal', marker: 'auto', pace: 'quick', motion: 'full' }, 'bat'); });
  await page.waitForTimeout(1500); await step(120); await page.waitForTimeout(500);
  await shot('nets');
  await fits('nets', ['#nets', '#nethint']);
  if (errors.length) for (const e of errors.slice(0, 5)) note(sz.name, e);
  await ctx.close();
}

// v8.36: the touch pass. Real touches (CDP) at 844x390: taps, swipes, a held Defend, the pitch strip and the buttons, then the recorded log is
// replayed in the page and must give the same fingerprint. Skipped with ONLY=portrait. Touch FEEL and frame rate are still a real phone's job.
async function touchPass(browser) {
  const name = 'touch';
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA });
  // v9.3: every pointer press is traced (target, game state, whether the touch layer took it) so a stray 'pd' names its cause
  await ctx.addInitScript(() => { window.__pdTrace = []; window.addEventListener('pointerdown', (e) => { const c = window.__cricket, t = e.target; window.__pdTrace.push({ tag: t && t.tagName, id: t && (t.id || String(t.className || '').slice(0, 30)), type: e.pointerType, x: Math.round(e.clientX), y: Math.round(e.clientY), st: c && c.state, bat: c && c.userBatting, tick: c && c.simTick, stopped: false }); if (window.__pdTrace.length > 400) window.__pdTrace.shift(); }, true); });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text() + (m.location().url || ''))) errors.push('console error: ' + m.text()); });
  const shot = (n) => page.screenshot({ path: path.join(OUT, `touch-${n}.png`) });
  const cdp = await ctx.newCDPSession(page);
  const pt = (x, y, id = 1) => ({ x, y, id });
  const touch = (type, pts = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const wait = (ms) => page.waitForTimeout(ms);
  const tap = async (x, y) => { await touch('touchStart', [pt(x, y)]); await wait(25); await touch('touchEnd'); };
  const swipe = async (x, y, dx, dy) => { await touch('touchStart', [pt(x, y)]); await wait(15); await touch('touchMove', [pt(x + dx * 0.4, y + dy * 0.4)]); await wait(15); await touch('touchMove', [pt(x + dx, y + dy)]); await wait(15); await touch('touchEnd'); };
  const centre = (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  const tapSel = async (sel) => { const [x, y] = await centre(sel); await tap(x, y); };
  const step = (n) => page.evaluate((k) => window.__cricket.stepTicks(k), n);
  const st = () => page.evaluate(() => window.__cricket.state);
  const bodyHas = (c) => page.evaluate((k) => document.body.classList.contains(k), c);
  const visible = (sel) => page.locator(sel).isVisible();
  const fpMod = await import('file://' + path.resolve(__dirname, '..') + '/src/core/eventlog.js');
  const bad = (what) => note(name, what);
  const until = async (pred, what, n = 5, limit = 3000) => { for (let i = 0; i < limit; i++) { if (await page.evaluate(pred)) return true; await step(n); } bad(`timed out: ${what}`); return false; };
  const fit = async (label, sels) => { const out = await page.evaluate((l) => l.flatMap((s) => [...document.querySelectorAll(s)].filter((e) => getComputedStyle(e).display !== 'none').map((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 ? `${s} ${Math.round(r.left)},${Math.round(r.top)}-${Math.round(r.right)},${Math.round(r.bottom)}` : null; }).filter(Boolean)), sels); for (const o of out) bad(`${label}: ${o} is off the 844x390 screen`); };
  // fresh page, one match: returns the log
  const playMatch = async (decision, body) => {
    await page.goto(BASE); await page.waitForFunction(() => window.__cricket && window.__cricket.menu, null, { timeout: 120000 }); await wait(500);
    if (!(await bodyHas('touch-only'))) bad('body.touch-only is not set on the emulated phone');
    await page.evaluate((dec) => { const d = window.__cricket.dbg; d.paused = true; d.fx = false; d.toss = { userWins: true, decision: dec }; window.__cricket.start({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', venue: 'london', weather: 'clear', camera: 'classic' }, { seed: 41 }); }, decision);
    await until(() => ['toss', 'intro'].includes(window.__cricket.state), 'the toss', 5, 400);
    await body();
    return page.evaluate(() => window.__cricket.lastLog);
  };
  const toLive = async () => { // pass the toss and intro with the keyboard (the same Space a laptop uses)
    for (let i = 0; i < 40 && !['bowling', 'runup', 'aim', 'pick'].includes(await st()); i++) { const s = await st(); if (s === 'toss' || s === 'intro') await page.keyboard.press(' '); await step(30); }
  };

  // ---- one full match: bat two overs by touch (tap, swipe right, swipe left, swipe up, a held Defend), then bowl two overs by touch (strip, pace, Release)
  const countOf = (log, t) => (log.inputs || []).filter((e) => e[1] === 'tch' && e[2][0] === t).length;
  const log = await playMatch('bat', async () => {
    await toLive();
    let swings = 0, releases = 0, shotsDone = {};
    const seq = ['tap', 'right', 'left', 'up', 'defend', 'tap', 'upright', 'left'];
    for (let guard = 0; guard < 6000; guard++) {
      const s = await st();
      if (await page.evaluate(() => window.__cricket.match && window.__cricket.match.isOver && window.__cricket.state === 'finished')) break;
      if (s === 'pick' || s === 'toss' || s === 'intro' || s === 'finished') { await page.keyboard.press(' '); await step(20); continue; }
      if (s === 'review') { await page.keyboard.press('r'); await step(10); continue; }
      if (s === 'aim') {
        await wait(160); // the layer syncs its buttons ten times a second
        if (!shotsDone.aim) {
          shotsDone.aim = true; await shot('bowl-aim');
          for (const [sel, label] of [['#tRelease', 'Release'], ['#tStrip', 'pitch strip']]) if (!(await visible(sel))) bad(`bowl: the ${label} is not showing`);
          if (!(await visible('#tPace')) && !(await visible('#tSpin'))) bad('bowl: no pace or spin button is showing');
          for (const sel of ['#cue', '#hintkey', '#bowlpanel .bp-bar']) if (await visible(sel)) bad(`bowl: ${sel} still shows on a phone`);
          await fit('bowl controls', ['#tRelease', '#tStrip', '#tPace', '#tSpin', '#bowlpanel', '#tCoach']);
          const ph = await page.evaluate(() => document.getElementById('bowlpanel').getBoundingClientRect().height);
          if (ph > 60) bad(`bowl: the release meter panel is ${Math.round(ph)} px tall`);
          await tap(420, 200); await step(5); if ((await st()) !== 'aim') bad('bowl: a tap on the pitch view released the ball');
        }
        // v9.3: the layer syncs its buttons ten times a second, so right after a Release the next ball is in 'aim' before the strip is laid out; its centre is then (0,0) and the tap landed off the pitch view (the old flaky 'pd')
        for (let k = 0; k < 30 && !(await page.evaluate(() => { const r = document.getElementById('tStrip').getBoundingClientRect(); return r.width > 20 && r.height > 20; })); k++) await wait(100);
        const [sx, sy] = await centre('#tStrip');
        if (sx < 10 || sy < 10) { bad(`bowl: the pitch strip never laid out (centre ${Math.round(sx)},${Math.round(sy)})`); break; }
        await tap(sx + ((releases * 37) % 60) - 30, sy + ((releases * 53) % 100) - 50); await step(2);
        if (releases % 2 === 0) { if (await visible('#tPace')) await tapSel('#tPace'); else if (await visible('#tSpin')) await tapSel('#tSpin'); }
        await step(3 + (releases * 7) % 40); if (releases === 1) await shot('bowl-set');
        await tapSel('#tRelease'); releases++; await step(5);
        if ((await st()) === 'aim') bad('bowl: Release did not bowl');
        continue;
      }
      const live = await page.evaluate(() => ({ ok: window.__cricket.state === 'bowling' && !document.body.classList.contains('user-bowling') && window.__cricket.ball.z > -5.4 }));
      if (s === 'bowling' && live.ok) {
        await wait(0);
        const g = seq[swings % seq.length]; swings++;
        if (swings === 1) { await wait(160); await shot('bat-ready'); const v = { defend: await visible('#tDefend'), cue: await visible('#cue'), rel: await visible('#tRelease'), hint: await visible('#hintkey') }; if (!v.defend) bad('bat: the Defend button is not showing'); if (v.cue) bad('bat: the batting timing cue still covers the screen'); if (v.rel) bad('bat: the Release button shows while batting'); if (v.hint) bad('bat: the keyboard hint shows on a phone'); await fit('bat controls', ['#tDefend', '#tCoach']); }
        if (g === 'tap') await tap(420, 250);
        else if (g === 'right') await swipe(380, 250, 90, 10);
        else if (g === 'left') await swipe(460, 250, -90, 10);
        else if (g === 'up') await swipe(420, 280, 5, -90);
        else if (g === 'upright') await swipe(380, 280, 70, -70);
        else if (g === 'defend') { const [dx, dy] = await centre('#tDefend'); await touch('touchStart', [pt(dx, dy, 2)]); await wait(30); await touch('touchStart', [pt(dx, dy, 2), pt(420, 250, 1)]); await wait(120); await touch('touchEnd'); }
        await step(30); continue;
      }
      await step(s === 'bowling' ? 3 : 15);
    }
    console.log('swings', swings, 'releases', releases);
    if (swings < 6) bad(`bat: only ${swings} balls were swung at`);
    if (releases < 3) bad(`bowl: only ${releases} balls were released`); // the chase can end early
  });
  await shot('end');
  for (const t of ['down', 'up', 'tap', 'swipe', 'strip', 'btn']) if (!countOf(log, t)) bad(`log: no '${t}' touch entries`);
  console.log('log touch entries:', ['down', 'up', 'tap', 'swipe', 'strip', 'btn'].map((t) => `${t} ${countOf(log, t)}`).join(', '), '· balls', log.balls.length, '· inputs', log.inputs.length, '· result', log.result && log.result.text);
  { const i = (log.inputs || []).findIndex((e) => e[1] === 'pd'); if (i >= 0) { console.log('first pd at input', i, 'of', log.inputs.length, JSON.stringify(log.inputs.slice(Math.max(0, i - 3), i + 3))); bad('log: a plain pointer press was logged, so a touch took the old swing path'); const pdTicks = (log.inputs || []).filter((e) => e[1] === 'pd').map((e) => e[0]); const tr = await page.evaluate((ts) => window.__pdTrace.filter((p) => ts.some((t) => Math.abs(p.tick - t) <= 8)), pdTicks); console.log('pd ticks', JSON.stringify(pdTicks), 'pointer presses at those ticks:', JSON.stringify(tr)); } }
  await replayCheck(page, log, fpMod, 'touch match', bad, wait);
  if (errors.length) for (const e of errors.slice(0, 5)) bad(e);
  await ctx.close();
}
// Replay a recorded touch log in the page; the per-ball records and result must give the same fingerprint, as for the keyboard.
async function replayCheck(page, log, fpMod, label, bad, wait) {
  const want = fpMod.fingerprint(log);
  const got = await page.evaluate(async (l) => { const c = window.__cricket, d = c.dbg; d.noRender = true; d.stepsPerTick = 60; d.paused = false; const r = c.startReplay(l); const t0 = Date.now(); while (Date.now() - t0 < 120000 && !c.replayDone) await new Promise((x) => setTimeout(x, 200)); return { r, done: c.replayDone ? { fp: c.replayDone.fingerprint, ticks: c.replayDone.ticks } : null }; }, log);
  if (!got.done) { bad(`${label}: the replay did not finish ${JSON.stringify(got.r)}`); return; }
  console.log(`${label} replay: ${got.done.fp === want ? 'same' : 'DIFFERENT'} fingerprint (${want}), ticks ${got.done.ticks} v ${log.ticks}${got.done.ticks === log.ticks ? '' : ' (the live match renders and the replay does not; the fingerprint is the gate)'}`);
  if (got.done.fp !== want) bad(`${label}: the replayed touch match differs from the live one`);
}

// v9.2.1: the overlap pass. At three phone sizes, in the batting view (a ball live) and the bowling view (aiming), every visible touch button and HUD card
// is measured: no two may intersect, the top-right buttons must be the topmost thing under their own centre (a tap reaches them), be at least 44 px
// tall and stay 12 px off the screen's right and top edges. Layout only: it does not prove a real thumb or Safari's edge gestures.
const OVERLAP_SIZES = [[844, 390], [932, 430], [667, 375]];
// elements that may legitimately sit on one another: the radar and the coach tip are short-lived hints, #lower is a transient card
const OVERLAP_SELS = ['#score', '#cards #bat1', '#cards #bat2', '#bowlcard', '#lower', '#tDefend', '#tStance', '#tField', '#tMenu', '#tPause', '#tFull', '#tPace', '#tSpin', '#tRelease', '#tStrip', '#bowlpanel', '#delivery', '#radar', '#tCoach', '#simbar'];
async function overlapPass(browser) {
  for (const [w, h] of OVERLAP_SIZES) for (const side of ['bat', 'bowl']) {
    const name = `overlap ${w}x${h} ${side}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA });
    const page = await ctx.newPage();
    const step = (n) => page.evaluate((k) => window.__cricket.stepTicks(k), n);
    await page.goto(BASE); await page.waitForFunction(() => window.__cricket && window.__cricket.menu, null, { timeout: 120000 });
    await page.evaluate((dec) => { const d = window.__cricket.dbg; d.paused = true; d.fx = false; d.toss = { userWins: true, decision: dec }; window.__cricket.start({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', venue: 'london', weather: 'clear', camera: 'classic' }, { seed: 41 }); }, side);
    const want = side === 'bat' ? ['runup'] : ['aim'];
    let at = '';
    for (let i = 0; i < 80 && !want.includes(at); i++) { at = await page.evaluate(() => window.__cricket.state); if (at === 'toss' || at === 'intro' || at === 'pick') await page.keyboard.press(' '); await step(30); }
    await page.waitForTimeout(900);
    at = await page.evaluate(() => window.__cricket.state);
    if (!want.includes(at)) { note(name, `never reached ${want[0]} (at ${at})`); await ctx.close(); continue; }
    // v9.3: the lower-third card lives on a wall-clock timer, so a slow CI runner had it on screen and a laptop did not (the check failed only on GitHub). Show the worst case, a bowler card with stat chips, so every run measures it.
    await page.evaluate(() => { const l = document.getElementById('lower'); l.className = 'show'; l.style.transition = 'none'; l.style.transform = 'none'; /* the slide-in is frame-bound: a slow runner measured it at x=-87 even after a 0.9 s wait */ l.querySelector('.k').textContent = 'Bowler'; l.querySelector('.t').textContent = 'Someone Longname'; l.querySelector('.s').textContent = 'Right-arm fast · swing and a very good yorker'; l.querySelector('.c').innerHTML = ['PACE 88', 'SWING 70', 'ACC 80'].map((x) => `<span>${x}<b>9</b></span>`).join(''); });
    await page.waitForTimeout(200);
    const r = await page.evaluate((sels) => {
      const els = sels.map((s) => { const e = document.querySelector(s); if (!e) return null; if (!e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) || +getComputedStyle(e).opacity < 0.05) return null; const b = e.getBoundingClientRect(); return b.width && b.height ? { s, l: b.left, t: b.top, r: b.right, b: b.bottom } : null; }).filter(Boolean);
      const hits = [];
      for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i], c = els[j]; if (a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1) hits.push(`${a.s} x ${c.s}`); }
      const row = ['#tMenu', '#tPause', '#tFull'].map((s) => els.find((e) => e.s === s)).filter(Boolean).map((e) => { const node = document.querySelector(e.s), top = document.elementFromPoint((e.l + e.r) / 2, (e.t + e.b) / 2); return { s: e.s, h: e.b - e.t, right: innerWidth - e.r, top: e.t, ok: top === node }; });
      return { hits, row, strip: els.find((e) => e.s === '#score') };
    }, OVERLAP_SELS);
    for (const x of r.hits) note(name, `${x} intersect`);
    if (r.hits.length) console.log(name, 'boxes', JSON.stringify(await page.evaluate((hs) => hs.join(' x ').split(' x ').filter((v, i, a) => a.indexOf(v) === i).map((sel) => { const e = document.querySelector(sel), b = e.getBoundingClientRect(); return [sel, Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom), (e.textContent || '').trim().slice(0, 50)]; }), r.hits)));
    for (const b of r.row) { if (!b.ok) note(name, `${b.s} is covered: a tap would not reach it`); if (b.h < 43.5) note(name, `${b.s} is ${Math.round(b.h)} px tall (44 minimum)`); if (b.right < 12 || b.top < 12) note(name, `${b.s} is ${Math.round(b.right)} px from the right and ${Math.round(b.top)} px from the top edge (12 minimum)`); }
    if (side === 'bat' && r.strip && r.strip.b - r.strip.t > 40) note(name, `the scoreboard is ${Math.round(r.strip.b - r.strip.t)} px tall while batting (the strip should be about 36)`);
    console.log(`${name}: ${r.hits.length ? r.hits.join('; ') : 'no overlaps'}`);
    await page.screenshot({ path: path.join(OUT, `overlap-${w}-${side}.png`) });
    await ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  for (const sz of SIZES) { try { await run(browser, sz); } catch (e) { note(sz.name, 'crashed: ' + e.message.split('\n')[0]); } }
  if (!process.env.ONLY || process.env.ONLY === 'overlap') { try { await overlapPass(browser); } catch (e) { note('overlap', 'crashed: ' + e.message.split('\n')[0]); } }
  if (!process.env.ONLY || process.env.ONLY === 'touch') { try { await touchPass(browser); } catch (e) { note('touch', 'crashed: ' + e.message.split('\n')[0]); } }
  await browser.close();
  console.log(problems.length ? `${problems.length} problem(s)` : 'PASS: nothing threw, the rotate card and touch note behave, the checked panels fit');
  process.exit(problems.length ? 1 : 0);
})();
