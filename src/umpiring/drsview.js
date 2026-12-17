// v8.4: the DRS panel. A canvas overlay that shows the on-field decision, the review prompt, then the ball-tracking (side view with the
// path, pitching and impact marks, and the stumps from the front) or the edge trace, and finally the verdict.
// Visual only: all the decisions are made in src/umpiring/drs.js and src/main.js; this file only draws what it is given.
import { pick } from '../core/hints.js';
import { STUMP_HALF_WIDTH, STUMP_HEIGHT, BALL_R, BAT_Z } from '../ball/physics.js';

// Timings, seconds since the review analysis began
export const DRS_T = {
  call: 1.1,          // the on-field decision is shown
  prompt: 5,          // the user's window to ask for a review
  lbw: { path: 1.7, pitching: 1.9, impact: 2.5, wickets: 3.1, verdict: 3.9, end: 6.0 },
  edge: { path: 2.6, edge: 2.9, verdict: 3.6, end: 5.7 },
};
export const analyseLength = (kind, reduced = false) => (reduced ? 0.55 : 1) * DRS_T[kind === 'edge' ? 'edge' : 'lbw'].end;

const RED = '#ff5a4d', GREEN = '#46d37c', AMBER = '#ffb23f', BLUE = '#6ec1ff', INK = '#0b1220';
const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const chipColor = { 'in line': RED, hitting: RED, 'outside leg': GREEN, 'outside off': GREEN, missing: GREEN, "umpire's call": AMBER };

let el = null, cv = null;
function ensure() {
  if (el) return;
  const st = document.createElement('style');
  st.textContent = '#drs{position:fixed;left:50%;top:7%;transform:translateX(-50%);z-index:60;display:none;pointer-events:none;filter:drop-shadow(0 14px 40px rgba(0,0,0,.6))}#drs.open{display:block}#drs canvas{width:min(760px,92vw);aspect-ratio:16/9;border-radius:14px;border:1px solid rgba(255,255,255,.14);display:block}';
  document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'drs';
  cv = document.createElement('canvas'); cv.width = 960; cv.height = 540;
  el.appendChild(cv); document.body.appendChild(el);
}
export const showDrs = () => { ensure(); el.classList.add('open'); };
export const hideDrs = () => { if (el) el.classList.remove('open'); };

function text(ctx, s, x, y, size, color = '#fff', weight = 700, align = 'left') { ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui,sans-serif`; ctx.textAlign = align; ctx.fillText(s, x, y); }
function chip(ctx, x, y, w, label, value, color, a) {
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x, y, w, 46);
  ctx.fillStyle = color; ctx.fillRect(x, y, 6, 46);
  text(ctx, label, x + 18, y + 17, 13, 'rgba(255,255,255,0.65)', 600);
  text(ctx, value.toUpperCase(), x + 18, y + 38, 20, color, 800);
  ctx.globalAlpha = 1;
}

/**
 * Draw one frame. run: { kind: 'lbw' | 'edge', phase: 'call' | 'prompt' | 'analyse', onFieldOut, who, trackData, track, res, verdict, promptLeft, userCan }
 * t: seconds into the analysis (analyse phase) or into the phase otherwise.
 */
export function drawDrs(run, t) {
  ensure();
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(8,14,28,0.93)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = BLUE; ctx.fillRect(0, 0, W, 5);
  text(ctx, 'DECISION REVIEW', 28, 40, 22, '#fff', 800);
  text(ctx, run.kind === 'edge' ? 'Edge detection' : 'Ball tracking', W - 28, 40, 16, 'rgba(255,255,255,0.6)', 600, 'right');
  const ofText = run.onFieldOut ? 'OUT' : 'NOT OUT', ofCol = run.onFieldOut ? RED : '#cfd8dc';
  if (run.phase !== 'analyse') {
    text(ctx, 'ON-FIELD DECISION', W / 2, 150, 18, 'rgba(255,255,255,0.6)', 600, 'center');
    text(ctx, ofText, W / 2, 245, 96, ofCol, 900, 'center');
    text(ctx, run.kind === 'edge' ? 'caught behind' : 'lbw', W / 2, 285, 24, 'rgba(255,255,255,0.75)', 600, 'center');
    if (run.phase === 'prompt') {
      const f = Math.max(0, Math.min(1, run.promptLeft / DRS_T.prompt));
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(W / 2 - 220, 440, 440, 10);
      ctx.fillStyle = f > 0.3 ? GREEN : AMBER; ctx.fillRect(W / 2 - 220, 440, 440 * f, 10);
      const tch = typeof document !== 'undefined' && document.body.classList.contains('touch-only');
      text(ctx, pick(tch, run.onFieldOut ? 'Press R to review this decision' : 'Press R to review (appeal turned down)', run.onFieldOut ? 'Tap Review to challenge this decision' : 'Tap Review to challenge (appeal turned down)'), W / 2, 400, 26, '#fff', 800, 'center');
      text(ctx, pick(tch, 'Space: accept the decision', 'Tap anywhere else: accept the decision'), W / 2, 490, 16, 'rgba(255,255,255,0.6)', 500, 'center');
    } else text(ctx, `${run.who} ${run.userCan ? 'review' : 'reviews'}...`, W / 2, 410, 26, AMBER, 800, 'center');
    return;
  }
  const T = DRS_T[run.kind === 'edge' ? 'edge' : 'lbw'];
  text(ctx, `${run.who} ${run.userCan ? 'have' : 'has'} asked for a review. On-field: ${ofText}`, 28, 70, 16, 'rgba(255,255,255,0.75)', 500);
  if (run.kind === 'edge') drawEdge(ctx, W, H, run, t, T); else drawLbw(ctx, W, H, run, t, T);
  if (t >= T.verdict) { // the verdict banner
    const v = run.verdict, col = v.tone === 'out' ? RED : v.tone === 'call' ? AMBER : GREEN, a = ease((t - T.verdict) / 0.35);
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(8,14,28,0.9)'; ctx.fillRect(0, H - 118, W, 118);
    ctx.fillStyle = col; ctx.fillRect(0, H - 118, W, 5);
    text(ctx, v.head, W / 2, H - 52, 64 - 8 * (1 - a), col, 900, 'center');
    text(ctx, v.sub, W / 2, H - 20, 20, 'rgba(255,255,255,0.8)', 600, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawLbw(ctx, W, H, run, t, T) {
  const d = run.trackData, tr = run.track;
  // side view: z along the pitch (from the bowler to the stumps), y up
  const x0 = 40, x1 = 600, yG = 330, sy = 135, z0 = d.z0, z1 = BAT_Z + 0.2;
  const X = (z) => x0 + (z - z0) / (z1 - z0) * (x1 - x0), Y = (y) => yG - y * sy;
  ctx.strokeStyle = 'rgba(120,200,140,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, yG); ctx.lineTo(x1 + 20, yG); ctx.stroke();
  // stumps
  ctx.fillStyle = '#e8dcc0'; ctx.fillRect(X(BAT_Z) - 3, Y(STUMP_HEIGHT), 6, STUMP_HEIGHT * sy);
  // path: the tracked points up to the impact, then the projection
  const pts = d.pts, impactI = d.impactIndex, prog = ease(t / T.path), all = pts.length + 1;
  const upto = Math.floor(prog * all);
  ctx.lineWidth = 4; ctx.strokeStyle = BLUE; ctx.beginPath();
  for (let i = 0; i < Math.min(upto, pts.length); i++) { const p = pts[i]; if (i) ctx.lineTo(X(p[2]), Y(p[1])); else ctx.moveTo(X(p[2]), Y(p[1])); }
  ctx.stroke();
  if (upto > pts.length - 1) { // the projection to the stumps, dashed
    const last = pts[pts.length - 1];
    ctx.setLineDash([9, 8]); ctx.strokeStyle = tr.wickets === 'missing' || tr.pitching !== 'in line' ? GREEN : tr.wickets === 'hitting' ? RED : AMBER;
    ctx.beginPath(); ctx.moveTo(X(last[2]), Y(last[1])); ctx.lineTo(X(BAT_Z), Y(d.projY)); ctx.stroke(); ctx.setLineDash([]);
  }
  const dot = (z, y, col, label, a) => { if (a <= 0) return; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(z), Y(y), 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); text(ctx, label, X(z), Y(y) - 16, 13, '#fff', 700, 'center'); ctx.globalAlpha = 1; };
  if (d.bounce) dot(d.bounce[2], d.bounce[1], chipColor[tr.pitching], 'PITCHING', ease((t - T.path * 0.7) / 0.4));
  dot(pts[impactI >= 0 ? impactI : pts.length - 1][2], pts[impactI >= 0 ? impactI : pts.length - 1][1], chipColor[tr.impact], 'IMPACT', ease((t - T.impact + 0.3) / 0.4));
  // the stumps from the front, with the umpire's call margin
  const cx = 780, base = 330, k = 300, sw = STUMP_HALF_WIDTH * k, sh = STUMP_HEIGHT * k;
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(cx - 190, 110, 380, 250);
  ctx.fillStyle = 'rgba(255,178,63,0.16)'; ctx.fillRect(cx - sw - BALL_R * k, base - sh - BALL_R * k, 2 * (sw + BALL_R * k), sh + BALL_R * k); // umpire's call zone
  ctx.fillStyle = '#e8dcc0'; for (const sx of [-0.9, 0, 0.9]) ctx.fillRect(cx + sx * sw - 4, base - sh, 8, sh);
  ctx.strokeStyle = 'rgba(232,220,192,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(cx - sw, base - sh, 2 * sw, sh);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.moveTo(cx - 190, base); ctx.lineTo(cx + 190, base); ctx.stroke();
  const wa = ease((t - T.wickets + 0.4) / 0.4);
  if (wa > 0) { ctx.globalAlpha = wa; ctx.fillStyle = chipColor[tr.wickets]; ctx.beginPath(); ctx.arc(cx + d.projX * k, base - d.projY * k, Math.max(6, BALL_R * k), 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; }
  text(ctx, 'AT THE STUMPS', cx, 105, 13, 'rgba(255,255,255,0.55)', 600, 'center');
  // the three rows
  chip(ctx, 28, 372, 290, 'PITCHING', tr.pitching, chipColor[tr.pitching], ease((t - T.pitching) / 0.3));
  chip(ctx, 335, 372, 290, 'IMPACT', tr.impact, chipColor[tr.impact], ease((t - T.impact) / 0.3));
  chip(ctx, 642, 372, 290, 'WICKETS', tr.wickets, chipColor[tr.wickets], ease((t - T.wickets) / 0.3));
}

function drawEdge(ctx, W, H, run, t, T) {
  const tr = run.trace, n = tr.samples.length, x0 = 40, x1 = W - 40, yM = 250, amp = 130;
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x0 - 10, 110, x1 - x0 + 20, 250);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, yM); ctx.lineTo(x1, yM); ctx.stroke();
  const prog = Math.min(1, t / T.path), upto = Math.floor(prog * n);
  ctx.strokeStyle = '#7dffa8'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let i = 0; i < upto; i++) { const x = x0 + i / (n - 1) * (x1 - x0), y = yM - tr.samples[i] * amp; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.stroke();
  const bx = x0 + tr.at / (n - 1) * (x1 - x0);
  if (upto > tr.at) { ctx.strokeStyle = 'rgba(255,214,90,0.9)'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(bx, 112); ctx.lineTo(bx, 358); ctx.stroke(); ctx.setLineDash([]); text(ctx, 'BALL PASSES BAT', bx, 104, 13, '#ffd65a', 700, 'center'); }
  chip(ctx, 28, 372, 450, 'EDGE DETECTION', tr.spike ? 'Edge detected' : 'No edge', tr.spike ? RED : GREEN, ease((t - T.edge) / 0.3));
}

/** Everything the panel needs about a tracked delivery, from the points recorded in flight (see main.js). */
export function trackData({ pts, bounce, impactPt, projX, projY }) {
  const z0 = pts.length ? Math.min(pts[0][2], -9) : -9.5;
  const all = pts.slice();
  if (impactPt) all.push(impactPt);
  return { pts: all, impactIndex: all.length - 1, bounce, projX, projY, z0 };
}

if (typeof window !== 'undefined') window.__drsview = { drawDrs, showDrs, hideDrs, trackData }; // debug hook for tools/drsshots.cjs
