// v8.4: the DOM side of the wagon wheel and pitch map. Draws into an element and wires its drop-downs; all numbers come from charts.js.
import { handOfBalls, wheelPoints, pitchPoints, wheelSVG, pitchSVG, wheelSummary, pitchSummary, indicesOf, legendHTML } from './charts.js';

import { esc } from '../core/esc.js';
import { manhattanSVG, wormSVG, wormLegend, overChartSummary } from './overchart.js';

/**
 * Mount a chart panel in `el`.
 * `sources`: [{ label, balls, batNames, bowlNames }]; one entry per innings (the first is shown). `batNames[i]` / `bowlNames[i]`
 * are roster names. Calling it again on the same element replaces the panel (it keeps the chosen innings when `keep` is set).
 */
export function mountCharts(el, sources, { keep = false } = {}) {
  if (!el) return;
  const list = (sources || []).filter((s) => s && s.balls);
  if (!list.length) { el.innerHTML = '<p class="cnone">No balls yet.</p>'; return; }
  let inn = keep && el._inn != null && el._inn < list.length ? el._inn : list.length - 1;
  let bat = 'all', bowl = 'all';
  const hasOvers = list.some((s) => s.overs && s.overs.length); // v8.37: a second tab with the Manhattan and worm charts
  let tab = keep && el._tab === 'overs' && hasOvers ? 'overs' : 'shots';
  const draw = () => {
    el._tab = tab;
    el._inn = inn;
    const src = list[inn];
    const bi = indicesOf(src.balls, 'bat'), wi = indicesOf(src.balls, 'bowl');
    if (bat !== 'all' && !bi.includes(bat)) bat = 'all';
    if (bowl !== 'all' && !wi.includes(bowl)) bowl = 'all';
    const bSel = bat === 'all' ? null : bat, wSel = bowl === 'all' ? null : bowl;
    const tabs = hasOvers ? `<div class="ctabs ctab2"><button type="button" data-tab="shots" class="${tab === 'shots' ? 'on' : ''}">Shots</button><button type="button" data-tab="overs" class="${tab === 'overs' ? 'on' : ''}">Overs</button></div>` : '';
    const wire = () => {
      el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; draw(); }));
      el.querySelectorAll('[data-inn]').forEach((b) => b.addEventListener('click', () => { inn = Number(b.dataset.inn); bat = 'all'; bowl = 'all'; draw(); }));
      el.querySelectorAll('select, button').forEach((c) => c.addEventListener('keydown', (e) => { if ([' ', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.stopPropagation(); }));
    };
    if (tab === 'overs') {
      const series = list.filter((s) => s.overs && s.overs.length).map((s) => ({ label: s.label, totals: s.overs }));
      const cur = src.overs || [];
      const mo = Math.max(0, ...list.map((s) => s.maxOvers || 0));
      el.innerHTML = tabs +
        (list.length > 1 ? `<div class="ctabs">${list.map((s, i) => `<button type="button" data-inn="${i}" class="${i === inn ? 'on' : ''}">${esc(s.label)}</button>`).join('')}</div>` : '') +
        `<div class="ccols"><div class="ccol wide"><div class="chead"><b>Runs per over</b></div>${manhattanSVG(cur, { maxOvers: src.maxOvers || 0 })}<p class="csum">${esc(overChartSummary(cur))}</p></div>` +
        `<div class="ccol wide"><div class="chead"><b>Worm</b></div>${wormSVG(series, { maxOvers: mo })}${wormLegend(series)}</div></div>`;
      wire();
      return;
    }
    el.innerHTML = tabs +
      (list.length > 1 ? `<div class="ctabs">${list.map((s, i) => `<button type="button" data-inn="${i}" class="${i === inn ? 'on' : ''}">${esc(s.label)}</button>`).join('')}</div>` : '') +
      `<div class="ccols">` +
      `<div class="ccol"><div class="chead"><b>Wagon wheel</b><select data-bat>` +
      `<option value="all">All batters</option>${bi.map((i) => `<option value="${i}"${i === bat ? ' selected' : ''}>${esc(src.batNames[i] || `Batter ${i + 1}`)}</option>`).join('')}</select></div>` +
      `${wheelSVG(wheelPoints(src.balls, bSel), { size: 210, hand: handOfBalls(src.balls, 'bat', bSel) })}<p class="csum">${esc(wheelSummary(src.balls, bSel))}</p></div>` +
      `<div class="ccol"><div class="chead"><b>Pitch map</b><select data-bowl>` +
      `<option value="all">All bowlers</option>${wi.map((i) => `<option value="${i}"${i === bowl ? ' selected' : ''}>${esc(src.bowlNames[i] || `Bowler ${i + 1}`)}</option>`).join('')}</select></div>` +
      `${pitchSVG(pitchPoints(src.balls, wSel), { width: 140, height: 220, hand: handOfBalls(src.balls.filter((b) => b.px != null), 'bowl', wSel) })}<p class="csum">${esc(pitchSummary(src.balls, wSel))}</p></div>` +
      `</div>${legendHTML()}`;
    wire();
    const sb = el.querySelector('[data-bat]'), sw = el.querySelector('[data-bowl]');
    if (sb) sb.addEventListener('change', () => { bat = sb.value === 'all' ? 'all' : Number(sb.value); draw(); });
    if (sw) sw.addEventListener('change', () => { bowl = sw.value === 'all' ? 'all' : Number(sw.value); draw(); });
    // (wire() above keeps Space and the arrow keys from firing the game's controls while a drop-down or button has focus; P and Esc still work)
  };
  draw();
}

/** The small live card shown after each ball: this innings so far, with the ball just played ringed. */
export function renderLive(el, balls) {
  if (!el) return;
  if (!balls || !balls.length) { el.classList.remove('show'); return; }
  const last = balls[balls.length - 1];
  const w = wheelPoints(balls, last.bat);
  const p = pitchPoints(balls, last.bowl);
  // ring the last ball only when it is the last point of the filtered list
  const wLast = last.hit && !(last.extra && last.extra !== 'noball');
  const pLast = last.px != null && last.pz != null;
  el.innerHTML = `<div class="lv"><span>Shots</span>${wheelSVG(w, { size: 120, latest: wLast, hand: handOfBalls(balls, 'bat', last.bat) })}</div><div class="lv"><span>Pitched</span>${pitchSVG(p, { width: 84, height: 120, latest: pLast, hand: handOfBalls(balls.filter((b) => b.px != null), 'bowl', last.bowl) })}</div>`;
  el.classList.add('show');
}
