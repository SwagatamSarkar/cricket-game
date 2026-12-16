// Play back a pasted bug report.
// Usage: node tools/replay-report.cjs <report.txt>      opens a browser window and plays the match back at normal speed
//        CHECK=1 node tools/replay-report.cjs <file>    no window, runs fast and says whether it matches the report; exits 1 if not
// Needs `npm run build` (on the commit named in the report) and `npx playwright install chromium`. It serves dist itself.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const CHECK = !!process.env.CHECK;
const fail = (m) => { console.error(m); process.exit(1); };

(async () => {
  const file = process.argv[2];
  if (!file) fail('usage: node tools/replay-report.cjs <report.txt>');
  if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) fail('no dist/: run `npm run build` first');
  const { parseReport } = await import(path.join(ROOT, 'src', 'core', 'bugreport.js'));
  const text = fs.readFileSync(file, 'utf8');
  const r = await parseReport(text);
  if (!r.ok) fail(`could not read the report: ${r.error}`);
  const L = r.log;
  console.log(text.split('-----BEGIN')[0].trim()); // the readable part, as sent
  console.log('');

  const { preview } = await import('vite');
  const server = await preview({ root: ROOT, preview: { port: 5201 }, logLevel: 'silent' });
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch(CHECK
    ? { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }
    : { headless: false, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage(CHECK ? {} : { viewport: null });
  const errors = [];
  page.on('pageerror', (e) => { errors.push(e.message); console.log('PAGEERROR', e.message); });
  await page.goto(url + '?nosplash');
  await page.waitForFunction(() => window.__cricket && window.__cricket.menu);
  const build = await page.evaluate(() => window.__cricket.build);
  if (r.build && r.build !== build) console.log(`WARNING: the report is from build ${r.build}, dist is build ${build}. The replay may drift: check out that commit and run \`npm run build\`.`);
  const started = await page.evaluate(([log, check]) => {
    const c = window.__cricket;
    if (check) { c.dbg.noRender = true; c.dbg.stepsPerTick = 60; }
    return c.startReplay(log);
  }, [L, CHECK]);
  if (!started.ok) fail(`could not start the replay: ${started.error}`);

  // The report's last tick is the moment it was copied. A replay that stops short of it has stalled or drifted.
  const realMs = L.ticks * (L.env.step || 1 / 60) * 1000;
  const reached = await page.waitForFunction((ticks) => window.__cricket.replayDone || window.__cricket.simTick >= ticks, L.ticks, { timeout: CHECK ? 180000 : realMs * 2 + 60000, polling: 200 })
    .then(() => true, () => false);
  const now = await page.evaluate(() => ({ state: window.__cricket.state, tick: window.__cricket.simTick, balls: window.__cricket.lastLog ? window.__cricket.lastLog.balls : [], bad: window.__cricket.badChanges }));
  const n = L.balls.length;
  let diverged = -1;
  for (let i = 0; i < n; i++) if (JSON.stringify(now.balls[i]) !== JSON.stringify(L.balls[i])) { diverged = i; break; }
  console.log(reached ? `reached the moment of the report: state ${now.state}, tick ${now.tick}` : `STOPPED SHORT: state ${now.state}, tick ${now.tick} of ${L.ticks}`);
  console.log(diverged < 0 ? `all ${n} balls match the report` : `DRIFTED at ball ${diverged + 1}: report ${JSON.stringify(L.balls[diverged])} replay ${JSON.stringify(now.balls[diverged] ?? null)}`);
  for (const b of now.bad) console.log(`unlisted state change ${b.from} -> ${b.to} at tick ${b.tick}`);

  if (CHECK) {
    await browser.close();
    await server.close();
    process.exitCode = reached && diverged < 0 && !errors.length ? 0 : 1;
    return;
  }
  console.log('The game is yours from here (Esc closes the controls panel if it is up). Close the window when you are done.');
  await new Promise((done) => browser.on('disconnected', done));
  await server.close();
})().catch((e) => fail(e.stack || e.message));
