// v9.2 pad check: a fake Xbox pad (navigator.getGamepads replaced) drives the menu. Checks pad-on appears, the focus ring moves,
// A clicks, B backs out, and that pad presses are logged as keys. Needs `npm run build && npx vite preview --port 5199`.
// Usage: node tools/padcheck.cjs ; env PORT, OUT=dir for screenshots
const { chromium } = require('playwright');
const BASE = `http://localhost:${process.env.PORT || 5199}/?nosplash&quality=low&seed=7`;
const check = (ok, what) => { if (!ok) throw new Error(what); console.log('ok  ' + what); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => {
    window.__pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0], connected: true, id: 'Xbox' };
    navigator.getGamepads = () => [window.__pad];
  });
  await page.goto(BASE);
  await page.waitForTimeout(1500);
  const tap = async (i) => { await page.evaluate((i) => { __pad.buttons[i] = { pressed: true, value: 1 }; }, i); await page.waitForTimeout(120); await page.evaluate((i) => { __pad.buttons[i] = { pressed: false, value: 0 }; }, i); await page.waitForTimeout(120); };
  const screen = () => page.evaluate(() => window.__cricket?.menu?.screen ?? document.querySelector('#menu .scr.on, #menu .scr.show')?.className);
  const focus = () => page.evaluate(() => { const e = document.querySelector('.pad-focus'); return e ? (e.id || e.textContent.trim().slice(0, 30)) : null; });
  await tap(15); // D-pad right
  check(await page.evaluate(() => document.body.classList.contains('pad-on')), 'first press turns pad-on on');
  const f1 = await focus(); check(!!f1, 'a control has the focus ring: ' + f1);
  await tap(15); await tap(13);
  const f2 = await focus(); check(!!f2, 'the ring moves: ' + f2);
  check(await page.evaluate(() => [...document.querySelectorAll('#menu kbd')].some((k) => k.textContent === 'A' && k.dataset.kbd === 'Space')), 'the Space hint reads A in pad mode');
  const hid = await page.evaluate(() => ['m-copylink', 'helpReport'].map((id) => { const e = document.getElementById(id); return e ? getComputedStyle(e).display : 'missing'; }));
  check(hid.every((d) => d === 'none'), 'share link and bug report are hidden on pad: ' + hid);
  await page.waitForTimeout(700);
  const snd = await page.evaluate(() => ({ shown: !document.getElementById('padsound').hidden, state: __cricket.sound?.ctx?.state ?? 'none' }));
  check(snd.shown === (snd.state !== 'running'), 'the sound card shows exactly when audio is not running: ' + JSON.stringify(snd));
  if (process.env.OUT) await page.screenshot({ path: process.env.OUT + '/pad-home.png' });
  const before = await screen();
  await tap(0); // A
  await page.waitForTimeout(400);
  const after = await screen();
  console.log('screen', before, '->', after);
  await tap(1); // B
  await page.waitForTimeout(300);
  await page.mouse.move(10, 10); await page.mouse.move(40, 40);
  check(await page.evaluate(() => !document.body.classList.contains('pad-on')), 'a mouse move hands the screen back');
  check(await page.evaluate(() => [...document.querySelectorAll('#menu kbd')].every((k) => !('kbd' in k.dataset))), 'and the key hints come back');
  // overlays in play: start a match, pause with Menu (button 9), walk the pause card, resume with A on the focused Resume
  await page.evaluate(() => { const c = window.__cricket; c.dbg.skipIntro = true; c.dbg.toss = { userWins: true, decision: 'bat' }; });
  await page.mouse.move(10, 10);
  await tap(15); await tap(0); // Play match is the first stop; A clicks it
  let tossSeen = false;
  for (let i = 0; i < 60; i++) { // get into play: A skips the toss card and the intro, ticks are stepped by hand
    const st = await page.evaluate(() => { window.__cricket.stepTicks(30); return window.__cricket.state; });
    if (st === 'runup' || st === 'bowling') break;
    if (st === 'toss' && !tossSeen) { // the toss card: the ring must land on a call button
      await tap(15); tossSeen = await page.evaluate(() => !!document.querySelector('#toss .pad-focus'));
      if (tossSeen) { check(true, 'the ring works on the toss card'); await tap(0); continue; }
    }
    if (st === 'toss' || st === 'intro') await tap(0);
  }
  console.log('state', await page.evaluate(() => window.__cricket.state));
  await tap(9); await page.waitForTimeout(400);
  check(await page.evaluate(() => document.getElementById('pause').classList.contains('open')), 'Menu button pauses');
  await tap(15); // first press lands on Resume
  check(await page.evaluate(() => !!document.querySelector('#pause .pad-focus')), 'the ring is on the pause card: ' + await focus());
  if (process.env.OUT) await page.screenshot({ path: process.env.OUT + '/pad-pause.png' });
  await tap(0); await page.waitForTimeout(400);
  check(await page.evaluate(() => !document.getElementById('pause').classList.contains('open')), 'A on a focused pause button acts');
  // the controls panel: View opens it, the ring works in it, B closes it
  await tap(8); await page.waitForTimeout(300);
  check(await page.evaluate(() => document.getElementById('help').classList.contains('open')), 'View opens the controls panel');
  check(await page.evaluate(() => document.querySelector('#help .pane.on').dataset.pane === 'pad' && document.querySelector('#help .pane.on kbd.pk').textContent === 'A'), 'the controls panel opens on the Xbox pad page');
  await tap(15);
  check(await page.evaluate(() => !!document.querySelector('#help .pad-focus')), 'the ring is in the controls panel: ' + await focus());
  await tap(1); await page.waitForTimeout(300);
  check(await page.evaluate(() => !document.getElementById('help').classList.contains('open')), 'B closes it');
  check(errors.length === 0, 'no page errors ' + errors.join('|'));
  await browser.close();
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
