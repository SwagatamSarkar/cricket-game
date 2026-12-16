// Split out of main.js (v8.32): the DRS review.
import { S } from '../state.js';
import { dbg, innings, renderDrsInfo, sound } from '../context.js';
import { noiseLevel } from '../../audio/crowdaudio.js';
import { aiReviews, edgeTrace, offerReview, reviewResult, verdictText } from '../../umpiring/drs.js';
import { rand } from '../../core/rng.js';
import { DRS_T, drawDrs, hideDrs, showDrs } from '../../umpiring/drsview.js';
import { setState } from '../flow/session.js';

// ---------------------------------------------------------------- v8.4: decision review (DRS)
// beginReview({ kind: 'lbw' | 'edge', onFieldOut, track, data, done(out) }) is called where an lbw or edge decision is made. It either finishes
// at once (no review available or wanted) or holds the ball in the 'review' state: the on-field call, the user's window to press R (or
// the AI's choice), the tracking or edge trace, the verdict, and then done(finalOut) commits the outcome as before.
function drsWho(side) { return side === 'bat' ? (S.userBatting ? 'You' : S.battingTeam.name) : (S.userBatting ? S.fieldingTeam.name : 'You'); }
export function beginReview(r) {
  sound.ooh(noiseLevel({ review: true })); // v8.7
  const side = r.onFieldOut ? 'bat' : 'field';
  const userSide = (side === 'bat') === S.userBatting;
  const left = S.drsLeft[side];
  const left_ = S.match.maxBalls - innings.legalBalls;
  const urgency = Math.max(innings.wickets >= S.match.maxWickets - 2 ? 0.6 : 0, left_ <= innings.ballsPerOver * 2 ? 1 : 0, S.match.isChase && S.match.target - innings.runs > left_ * 1.5 ? 0.6 : 0);
  let wants = false;
  if (left > 0) wants = userSide && !S.simming ? offerReview({ onFieldOut: r.onFieldOut, track: r.track }) : aiReviews({ onFieldOut: r.onFieldOut, track: r.track, left, difficulty: S.cfg.difficulty, urgency }, rand);
  if (!wants) { r.done(r.onFieldOut); return; }
  if (S.simming) { // v8.20: no review screen; the decision is settled at once
    const res = reviewResult({ onFieldOut: r.onFieldOut, track: r.track });
    if (!res.keeps) S.drsLeft[side] = Math.max(0, S.drsLeft[side] - 1);
    renderDrsInfo(); r.done(res.out); return;
  }
  const trace = r.kind === 'edge' ? edgeTrace(!!r.track.edge, 1 + innings.legalBalls * 7 + innings.runs) : null;
  S.drsRun = { ...r, side, userSide, who: drsWho(side), phase: 'call', t: 0, promptLeft: DRS_T.prompt, trace, trackData: r.data, res: null, verdict: null, reduced: S.cfg.motion === 'reduced' };
  setState('review'); S.stateTime = 0;
  showDrs(); drawDrs({ ...S.drsRun, userCan: userSide }, 0);
  logDrs('begin');
}
function logDrs(what, extra) { (dbg.drsLog = dbg.drsLog || []).push({ what, kind: S.drsRun && S.drsRun.kind, side: S.drsRun && S.drsRun.side, onField: S.drsRun && S.drsRun.onFieldOut, truth: S.drsRun && S.drsRun.track.truthOut, ...extra }); }
function drsFinish(out) {
  const r = S.drsRun; S.drsRun = null; hideDrs();
  setState('bowling'); // finishDelivery sets 'result'; this only needs to be a state that is not 'review'
  renderDrsInfo();
  r.done(out);
}
function drsStartAnalyse() {
  const r = S.drsRun;
  r.res = reviewResult({ onFieldOut: r.onFieldOut, track: r.track });
  r.verdict = verdictText({ onFieldOut: r.onFieldOut, res: r.res, kind: r.kind });
  if (!r.res.keeps) S.drsLeft[r.side] = Math.max(0, S.drsLeft[r.side] - 1);
  r.phase = 'analyse'; r.t = 0; S.stateTime = 0;
  renderDrsInfo(); logDrs('review', { result: r.res.result, umpiresCall: r.res.umpiresCall });
}
export function stepReview(dt) {
  const r = S.drsRun; if (!r) { setState('result'); return; }
  r.t += dt;
  if (r.phase === 'call') {
    if (r.t >= DRS_T.call * (r.reduced ? 0.5 : 1)) { if (r.userSide) { r.phase = 'prompt'; r.t = 0; r.promptLeft = DRS_T.prompt; } else drsStartAnalyse(); }
  } else if (r.phase === 'prompt') {
    r.promptLeft = DRS_T.prompt - r.t;
    if (r.promptLeft <= 0) { logDrs('accept'); drsFinish(r.onFieldOut); return; }
  } else if (r.phase === 'analyse') {
    const k = r.reduced ? 0.55 : 1, end = DRS_T[r.kind === 'edge' ? 'edge' : 'lbw'].end * k;
    if (r.t >= end) { drsFinish(r.res.out); return; }
  }
  drawDrs({ ...r, userCan: r.userSide }, r.phase === 'analyse' ? r.t / (r.reduced ? 0.55 : 1) : r.t);
}
// R in the prompt asks for a review; Space accepts the call, or skips ahead in the replay
export function drsKey(k) {
  const r = S.drsRun; if (!r || S.state !== 'review') return false;
  if (r.phase === 'prompt' && k === 'r') { drsStartAnalyse(); return true; }
  return false;
}
export function drsPress() {
  const r = S.drsRun; if (!r) return;
  if (r.phase === 'prompt') { logDrs('accept'); drsFinish(r.onFieldOut); }
  else if (r.phase === 'analyse') { r.t = Math.max(r.t, DRS_T[r.kind === 'edge' ? 'edge' : 'lbw'].end * (r.reduced ? 0.55 : 1) - 1.2); }
}
