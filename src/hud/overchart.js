// v8.37, pure, display only: Manhattan (runs per over) and worm (running total per over) charts, drawn from an innings' delivery history.
// Every figure comes from `Innings.history` (`runs` there already includes wide and no-ball penalties), so the bars add up to the scorecard.
import { esc } from '../core/esc.js';
const f1 = (v) => (Math.round(v * 10) / 10).toString();
export const WORM_COLORS = ['#4fb3ff', '#ffd23f']; // first and second innings; blue and yellow stay apart for colour-blind readers

/** Runs and wickets for each over, from the delivery history. An over ends on its `perOver`-th legal ball; wides and no-balls belong to the over they are bowled in. */
export function overTotals(history, perOver = 6) {
  const out = [];
  let cur = { runs: 0, wickets: 0, balls: 0, legal: 0 };
  let open = false;
  for (const e of history || []) {
    open = true;
    cur.runs += e.runs || 0;
    if (e.wicket) cur.wickets++;
    cur.balls++;
    if (e.legal) cur.legal++;
    if (cur.legal >= perOver) { out.push({ runs: cur.runs, wickets: cur.wickets, balls: cur.balls }); cur = { runs: 0, wickets: 0, balls: 0, legal: 0 }; open = false; }
  }
  if (open) out.push({ runs: cur.runs, wickets: cur.wickets, balls: cur.balls });
  return out;
}

/** The running total after each over, starting from 0: [{ over, runs, wickets, wkts }]; `wickets` is the count that fell in that over, `wkts` the total so far. */
export function wormPoints(totals) {
  let runs = 0, wk = 0;
  const pts = [{ over: 0, runs: 0, wickets: 0, wkts: 0 }];
  (totals || []).forEach((t, i) => { runs += t.runs; wk += t.wickets; pts.push({ over: i + 1, runs, wickets: t.wickets, wkts: wk }); });
  return pts;
}

export const overRunsTotal = (totals) => (totals || []).reduce((a, t) => a + t.runs, 0);

/** One line of words under the chart: the best over and the quietest full one. */
export function overChartSummary(totals) {
  if (!totals || !totals.length) return 'No overs yet.';
  let best = 0;
  totals.forEach((t, i) => { if (t.runs > totals[best].runs) best = i; });
  const full = totals.filter((t) => t.balls >= 6);
  const lowest = full.length > 1 ? Math.min(...full.map((t) => t.runs)) : null;
  const w = totals.reduce((a, t) => a + t.wickets, 0);
  return `Best over: over ${best + 1} (${totals[best].runs})${lowest != null ? ` · quietest: ${lowest}` : ''} · ${w} wicket${w === 1 ? '' : 's'}`;
}

const svgOpen = (cls, w, h, label) => `<svg class="chart ${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">`;

/** Manhattan chart as SVG: one bar per over (height = runs), a red dot on top for each wicket. */
export function manhattanSVG(totals, { width = 330, height = 170, maxOvers = 0, label = 'Runs per over' } = {}) {
  const t = totals || [];
  const n = Math.max(t.length, maxOvers, 1);
  const padL = 24, padR = 6, padT = 10, padB = 20;
  const top = Math.max(10, Math.ceil(Math.max(0, ...t.map((o) => o.runs)) / 5) * 5);
  const bw = (width - padL - padR) / n;
  const Y = (r) => height - padB - (r / top) * (height - padB - padT);
  let s = svgOpen('manhattan', width, height, label);
  for (const g of [0, top / 2, top]) s += `<line x1="${padL}" y1="${f1(Y(g))}" x2="${width - padR}" y2="${f1(Y(g))}" stroke="rgba(255,255,255,.2)"/><text x="${padL - 3}" y="${f1(Y(g) + 3)}" text-anchor="end" font-size="9" fill="rgba(255,255,255,.6)">${Math.round(g)}</text>`;
  t.forEach((o, i) => {
    const x = padL + i * bw + bw * 0.12, w = bw * 0.76, y = Y(o.runs);
    s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(Math.max(0, height - padB - y))}" fill="${WORM_COLORS[0]}" opacity="0.9"/>`;
    for (let k = 0; k < o.wickets; k++) s += `<circle cx="${f1(x + w / 2)}" cy="${f1(y - 5 - k * 8)}" r="3.2" fill="#ff4d6d" stroke="rgba(0,0,0,.6)" stroke-width="0.8"/>`;
    if (n <= 20 || (i + 1) % 5 === 0) s += `<text x="${f1(x + w / 2)}" y="${height - 6}" text-anchor="middle" font-size="9" fill="rgba(255,255,255,.6)">${i + 1}</text>`;
  });
  return s + '</svg>';
}

/** Worm chart as SVG: `series` = [{ label, totals }] (one line per innings, wickets as red dots). */
export function wormSVG(series, { width = 330, height = 170, maxOvers = 0, label = 'Worm: running total by over' } = {}) {
  const list = (series || []).filter((x) => x && x.totals);
  const pts = list.map((x) => wormPoints(x.totals));
  const n = Math.max(maxOvers, ...pts.map((p) => p.length - 1), 1);
  const padL = 28, padR = 8, padT = 10, padB = 20;
  const top = Math.max(10, Math.ceil(Math.max(0, ...pts.map((p) => p[p.length - 1].runs)) / 10) * 10);
  const X = (o) => padL + (o / n) * (width - padL - padR);
  const Y = (r) => height - padB - (r / top) * (height - padB - padT);
  let s = svgOpen('worm', width, height, label);
  for (const g of [0, top / 2, top]) s += `<line x1="${padL}" y1="${f1(Y(g))}" x2="${width - padR}" y2="${f1(Y(g))}" stroke="rgba(255,255,255,.2)"/><text x="${padL - 3}" y="${f1(Y(g) + 3)}" text-anchor="end" font-size="9" fill="rgba(255,255,255,.6)">${Math.round(g)}</text>`;
  for (let o = 5; o <= n; o += 5) s += `<text x="${f1(X(o))}" y="${height - 6}" text-anchor="middle" font-size="9" fill="rgba(255,255,255,.6)">${o}</text>`;
  pts.forEach((p, k) => {
    const col = WORM_COLORS[k % WORM_COLORS.length];
    s += `<polyline points="${p.map((q) => `${f1(X(q.over))},${f1(Y(q.runs))}`).join(' ')}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
    for (const q of p) for (let j = 0; j < q.wickets; j++) s += `<circle cx="${f1(X(q.over))}" cy="${f1(Y(q.runs))}" r="3.4" fill="#ff4d6d" stroke="rgba(0,0,0,.6)" stroke-width="0.8"/>`;
  });
  return s + '</svg>';
}

/** The key under the worm: one swatch per line. */
export function wormLegend(series) {
  return `<div class="clegend">${(series || []).map((x, k) => `<span><i style="background:${WORM_COLORS[k % WORM_COLORS.length]}"></i>${esc(x.label)}</span>`).join('')}<span><i style="background:#ff4d6d"></i>Wicket</span></div>`;
}
