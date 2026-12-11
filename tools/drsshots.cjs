// v8.4: stills of the DRS panel from mock reviews (prompt, lbw tracking, edge trace). Needs `npx vite preview --port 5199`.
// Usage: OUT=dir node tools/drsshots.cjs
const { chromium } = require('playwright');
const OUT = process.env.OUT || '.';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await b.newPage({ viewport: { width: 1100, height: 700 } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?nosplash`);
  await page.waitForFunction(() => window.__drsview);
  const shots = [['prompt', 'prompt', 3], ['lbw-mid', 'analyse', 2.2], ['lbw-end', 'analyse', 4.8], ['edge-mid', 'analyse', 2.0], ['edge-end', 'analyse', 4.4]];
  for (const [name, phase, t] of shots) {
    await page.evaluate(([name, phase, t]) => {
      const { drawDrs, showDrs, trackData } = window.__drsview;
      const edge = name.startsWith('edge');
      const pts = []; for (let i = 0; i <= 40; i++) { const z = -9.5 + i * 0.47; pts.push([0.2 - i * 0.004, Math.max(0.1, 2.1 - 0.012 * i * i / 4 + (i > 22 ? 0.05 * (i - 22) : 0)), z]); }
      const track = edge ? { kind: 'edge', edge: true, truthOut: true, umpiresCall: false } : { kind: 'lbw', pitching: 'in line', impact: 'in line', wickets: "umpire's call", umpiresCall: true, truthOut: false, projX: 0.2, projY: 0.5, over: 0.06 };
      const samples = Array.from({ length: 120 }, (_, i) => (i >= 74 && i < 83 ? (0.9 - 0.09 * (i - 74)) * ((i - 74) % 2 ? -0.7 : 1) : (Math.sin(i * 7.3) * 0.02)));
      const run = { kind: edge ? 'edge' : 'lbw', phase, onFieldOut: !edge, who: 'You', userCan: true, promptLeft: 3, track, trace: { samples, at: 74, spike: true },
        trackData: trackData({ pts: pts.slice(0, 40), bounce: pts[20], impactPt: pts[40], projX: 0.2, projY: 0.5 }), verdict: edge ? { head: 'OUT!', sub: 'Decision overturned: caught behind', tone: 'out' } : { head: "UMPIRE'S CALL", sub: 'Decision stays: OUT', tone: 'call' } };
      showDrs(); drawDrs(run, t);
    }, [name, phase, t]);
    await page.screenshot({ path: `${OUT}/drs-${name}.png` });
  }
  await b.close();
})();
