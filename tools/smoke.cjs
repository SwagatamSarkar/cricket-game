// Smoke run: a real, rendered match start through the intro, batting and bowling first, in both cameras, plus a WebGL
// context loss and restore, and the H panel's bug report. Exits 1 on a page error, a console error, an error toast, an unlisted state change, or a
// match that stops moving. The game is stepped by hand (stepTicks), so it does not depend on the frame rate of a
// machine with no GPU. Needs `npm run build && npx vite preview --port 5199`.
// Usage: node tools/smoke.cjs ; env PORT, ONLY=name, SHOTS=dir (screenshot of a failed scenario), LIMIT=ms per scenario
const { chromium } = require('playwright');
const BASE = `http://localhost:${process.env.PORT || 5199}/?nosplash&quality=low&seed=7`;
const SCENARIOS = [
  { name: 'bat-classic', decision: 'bat', cam: 'classic', skip: false, whole: true },    // the whole match, to the result card
  { name: 'bowl-classic', decision: 'bowl', cam: 'classic', skip: true },
  { name: 'bat-broadcast', decision: 'bat', cam: 'broadcast', skip: true },
  { name: 'bowl-broadcast', decision: 'bowl', cam: 'broadcast', skip: false, lose: true },
].filter((s) => !process.env.ONLY || s.name === process.env.ONLY);
const STEP = 30;          // ticks per drawn frame (half a second of game time)
const BALLS = 8;          // enough to pass an over change
const LIMIT = +process.env.LIMIT || 300000; // wall-clock ms per scenario
const readReport = async (text) => (await import(require('url').pathToFileURL(require('path').join(__dirname, '..', 'src', 'core', 'bugreport.js')))).parseReport(text);

function check(ok, what) { if (!ok) throw new Error(what); }

async function run(browser, sc) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text() + (m.location().url || ''))) errors.push('console error: ' + m.text()); });
  const t0 = Date.now();
  const seen = new Set();
  const info = () => page.evaluate(() => {
    const c = window.__cricket, t = document.getElementById('errtoast');
    return { state: c.state, tick: c.simTick, balls: c.dbg.log.length, over: !!(c.match && c.match.isOver), bad: c.badChanges, toast: t && t.style.display !== 'none' ? t.textContent : '' };
  });
  // step until `done`, failing on anything wrong along the way
  const until = async (done, what, step = STEP) => {
    for (;;) {
      const s = await page.evaluate((n) => { window.__cricket.stepTicks(n); }, step).then(info);
      seen.add(s.state);
      check(!errors.length, errors[0]);
      check(!s.toast, 'error shown on screen: ' + s.toast);
      check(!s.bad.length, `unlisted state change ${s.bad[0]?.from} -> ${s.bad[0]?.to} (tick ${s.bad[0]?.tick})`);
      if (done(s)) return s;
      check(Date.now() - t0 < LIMIT, `timed out waiting for ${what} (state ${s.state}, tick ${s.tick}, ${s.balls} balls)`);
    }
  };
  try {
    await page.goto(BASE);
    await page.waitForFunction(() => window.__cricket && window.__cricket.menu, null, { timeout: 120000 });
    await page.evaluate(({ decision, cam }) => {
      const c = window.__cricket, d = c.dbg;
      d.paused = true;            // only stepTicks moves the game
      d.autoplay = true; d.fx = true; d.toss = { userWins: true, decision };
      c.setCamera(cam);
      c.start({ user: 'IND', opp: 'AUS', overs: 2, time: 'day', difficulty: 'medium', crowd: 'normal', marker: 'auto', pace: 'quick', motion: 'full' });
    }, sc);

    await until((s) => s.state === 'intro', 'the intro');
    if (sc.skip) await page.keyboard.press(' ');
    await until((s) => s.state !== 'intro', 'the intro to end');
    await until((s) => s.balls >= (sc.lose ? 2 : BALLS), 'balls to be bowled');

    if (sc.lose) {
      await page.evaluate(() => { window.__ext = window.__cricket.glContext.getExtension('WEBGL_lose_context'); window.__ext.loseContext(); });
      await page.waitForFunction(() => window.__cricket.glStatus === 'lost', null, { timeout: 30000 });
      const before = (await info()).tick;
      await page.keyboard.press(' ');
      await page.evaluate(() => window.__cricket.stepTicks(60));
      check((await info()).tick === before, 'the game kept running without graphics');
      check(await page.locator('#glpanel').isVisible(), 'no message while the graphics were lost');
      await page.evaluate(() => window.__ext.restoreContext());
      await page.waitForFunction(() => window.__cricket.glStatus === 'restored', null, { timeout: 30000 });
      await page.keyboard.press(' ');
      check(await page.evaluate(() => window.__cricket.glStatus === 'ok'), 'Space did not continue after the restore');
      check(!(await page.locator('#glpanel').isVisible()), 'the message stayed up after continuing');
      await until((s) => s.balls >= BALLS, 'play to carry on after the restore');
      const colours = await page.evaluate(() => { // the frame just drawn, read before the browser clears it
        window.__cricket.stepTicks(1);
        const gl = window.__cricket.glContext, k = document.createElement('canvas'); k.width = 64; k.height = 36;
        const g = k.getContext('2d'); g.drawImage(gl.canvas, 0, 0, 64, 36);
        const d = g.getImageData(0, 0, 64, 36).data, set = new Set();
        for (let i = 0; i < d.length; i += 4) set.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4));
        return set.size;
      });
      check(colours > 20, `the picture is blank after the restore (${colours} colours)`);
    }

    if (sc.whole) {
      await until((s) => s.over && s.state === 'finished', 'the match to finish');
      check(seen.has('outro'), 'no innings break or result cutscene was seen');
    }
    // the bug report: open the H panel, press the button, and read the report back
    await page.keyboard.press('h');
    await page.locator('#helpReportBtn').click();
    await page.waitForFunction(() => /^(Copied|The browser)/.test(document.getElementById('helpReportNote').textContent), null, { timeout: 30000 });
    const report = await readReport(await page.evaluate(() => window.__cricket.reportText()));
    check(report.ok, 'the bug report does not read back: ' + report.error);
    check(report.log.balls.length >= BALLS, `the bug report holds ${report.log.balls.length} balls`);
    check(!report.log.inputs.some((i) => String(i[2]).includes('helpReport')), 'the report button was logged as a game input');
    check(!errors.length, errors[0]);

    const end = await info();
    console.log(`PASS ${sc.name}: ${end.balls} balls, ${end.tick} ticks, ${((Date.now() - t0) / 1000).toFixed(0)} s, states ${[...seen].join(' ')}`);
    return true;
  } catch (err) {
    console.log(`FAIL ${sc.name}: ${err.message.split('\n')[0]}`);
    for (const e of errors.slice(0, 5)) console.log('  ' + e);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${sc.name}.png`, timeout: 30000 }).catch(() => {});
    return false;
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  let ok = SCENARIOS.length > 0;
  for (const sc of SCENARIOS) ok = (await run(browser, sc)) && ok;
  await browser.close();
  process.exitCode = ok ? 0 : 1;
})().catch((e) => { console.error(e); process.exit(1); });
