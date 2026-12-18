// v9.3: what covers the pitch view at the start of each over on a phone? Plays a match at a phone size with the bot batting (or bowling) and, at the start of every
// over, steps the game in slices and lists every HUD card that is showing and how much of the screen it covers; writes a screenshot per slice.
// Needs `npm run build && npx vite preview --port 5199`. Usage: OUT=dir node tools/overstart.cjs   env: PORT, SIDE=bat|bowl (default bat), W, H, OVERS
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const OUT = process.env.OUT || 'overstart'; fs.mkdirSync(OUT, { recursive: true });
const W = +process.env.W || 844, H = +process.env.H || 390, SIDE = process.env.SIDE || 'bat';
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const CARDS = ['#intro', '#overcard', '#splash2', '#lower', '#cards', '#bowlcard', '#banner', '#score', '#bowlpanel', '#delivery', '#venuesplash', '#tCoach'];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?quality=low&seed=7&notutorial&nosplash`);
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu, null, { timeout: 120000 });
  await page.waitForTimeout(500);
  if (!(await page.evaluate(() => document.body.classList.contains('touch-only')))) { console.log('body.touch-only is not set: these frames are not a phone view'); process.exit(1); }
  await page.evaluate(([side, overs]) => {
    const d = window.__cricket.dbg; d.paused = true; d.fx = false; d.autoplay = true; d.toss = { userWins: true, decision: side };
    window.__cricket.start({ user: 'IND', opp: 'AUS', overs, time: 'day', difficulty: 'medium', venue: 'london', weather: 'clear', camera: 'broadcast', pace: 'broadcast', crowd: 'off', marker: 'auto', motion: 'full' }, { seed: 41 });
  }, [SIDE, +process.env.OVERS || 3]);
  const step = (n) => page.evaluate((k) => window.__cricket.stepTicks(k), n);
  const probe = () => page.evaluate((sels) => {
    const vw = innerWidth, vh = innerHeight;
    const shown = sels.map((s) => { const e = document.querySelector(s); if (!e || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) || +getComputedStyle(e).opacity < 0.05) return null; const b = e.getBoundingClientRect(); if (!b.width || !b.height) return null; const w = Math.max(0, Math.min(b.right, vw) - Math.max(b.left, 0)), h = Math.max(0, Math.min(b.bottom, vh) - Math.max(b.top, 0)); return `${s} ${Math.round(w)}x${Math.round(h)} (${Math.round(100 * w * h / (vw * vh))}%)`; }).filter(Boolean);
    const c = window.__cricket; return { st: c.state, balls: c.match && c.match.innings ? undefined : undefined, shown };
  }, CARDS);
  let lastOver = -1, shots = 0;
  for (let guard = 0; guard < 4000 && shots < 14; guard++) {
    const info = await page.evaluate(() => { const c = window.__cricket; const i = c.innings || (c.match && c.match.innings && c.match.innings[c.match.innings.length - 1]); return { st: c.state, over: i ? Math.floor((i.legalBalls || 0) / 6) : -1, balls: i ? i.legalBalls : -1, done: !!(c.match && c.match.isOver) }; });
    if (info.done) break;
    if (['toss', 'intro', 'pick', 'finished'].includes(info.st)) await page.keyboard.press(' ');
    if (info.balls > 0 && info.balls % 6 === 0 && info.over !== lastOver && ['result', 'aim', 'runup', 'pick', 'intro'].includes(info.st)) {
      lastOver = info.over;
      for (const k of [0, 1, 2, 3]) {
        const p = await probe();
        console.log(`over ${info.over} +${k * 90} ticks, state ${p.st}: ${p.shown.join(' | ')}`);
        await page.screenshot({ path: path.join(OUT, `${SIDE}-over${info.over}-${k}.png`) }); shots++;
        await step(90);
      }
    }
    await step(20);
  }
  await browser.close();
})();
