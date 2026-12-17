// Mobile-emulated pass (v8.34): a touch phone (hasTouch, isMobile, 3x pixels) at 844x390 and 390x844. Walks the menu screens, starts a match, bowls,
// plays to the result card and the nets, checks that nothing throws, that the rotate card appears in portrait play (and stops the game) but not in the
// menu, that the title says touch controls are coming, and that the main panels fit the screen. Writes a screenshot per step.
// It does NOT cover touch feel, real frame rate, memory or a real phone's browser chrome. Needs `npm run build && npx vite preview --port 5199`.
// Usage: OUT=dir node tools/mobile.cjs   (env PORT, ONLY=landscape|portrait)
const { chromium } = require('playwright');
const path = require('path');
const BASE = `http://localhost:${process.env.PORT || 5199}/?quality=low&seed=7&notutorial`;
const OUT = process.env.OUT || '.';
const SIZES = [{ name: 'landscape', width: 844, height: 390 }, { name: 'portrait', width: 390, height: 844 }].filter((s) => !process.env.ONLY || s.name === process.env.ONLY);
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
  if (!(await page.locator('.sp-touch').isVisible())) note(sz.name, 'title: the touch note is not visible'); else if (!/coming soon/.test(await page.locator('.sp-touch').innerText())) note(sz.name, 'title: wrong touch note text');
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

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  for (const sz of SIZES) { try { await run(browser, sz); } catch (e) { note(sz.name, 'crashed: ' + e.message.split('\n')[0]); } }
  await browser.close();
  console.log(problems.length ? `${problems.length} problem(s)` : 'PASS: nothing threw, the rotate card and touch note behave, the checked panels fit');
  process.exit(problems.length ? 1 : 0);
})();
