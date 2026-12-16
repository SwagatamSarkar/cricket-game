// v8.6: the nets coach. Pure: it decides which one hint (if any) to show after a ball, and stops
// repeating a topic once you have it right (3 good in a row), bringing it back if you slip twice.
// Display only: nothing here touches the simulation, so replays are unaffected.
import { bestFoot, lengthBand, BAND_LABEL } from '../batting/batting.js';

export const TOPICS = ['timing', 'foot', 'aim', 'release', 'length', 'line'];
export const QUIET_AFTER = 3;   // good balls in a row that silence a topic
export const WAKE_AFTER = 2;    // bad balls in a row that bring it back
const FOOT_TIP = { front: 'go forward to it', back: 'go back to it', out: 'step down to it' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export class NetCoach {
  constructor({ enabled = true } = {}) { this.enabled = !!enabled; this.reset(); }
  reset() { this.s = {}; for (const k of TOPICS) this.s[k] = { good: 0, bad: 0, quiet: false }; }
  /** Record how a topic went; returns true when a hint for it may be shown. */
  note(topic, ok) {
    const s = this.s[topic];
    if (ok) { s.good++; s.bad = 0; if (s.good >= QUIET_AFTER) s.quiet = true; return false; }
    s.bad++; s.good = 0;
    if (s.bad >= WAKE_AFTER) s.quiet = false;
    return !s.quiet;
  }
  /** Which topics are currently silenced (for the panel and tests). */
  quiet(topic) { return this.s[topic].quiet; }

  /**
   * After a batting ball. `t` timing -1 (early) .. 1 (late) or null when you missed (then `missSide` -1 early / 1 late);
   * `pitchLen` metres, `aim` -1 leg .. 1 off, `ballX` across the stumps (+ outside off), `fit` footwork fit from battingFit,
   * `spin` facing a spinner, `defend` / `loft` the shot kind. Returns { topic, text } or null.
   */
  bat({ t = null, missSide = 0, pitchLen = null, aim = 0, ballX = 0, fit = null, spin = false, defend = false, loft = false } = {}) {
    const found = [];
    const side = t != null ? (Math.abs(t) < 0.5 ? 0 : Math.sign(t)) : missSide;
    const tOk = side === 0;
    if (this.note('timing', tOk) && !tOk) found.push({ topic: 'timing', text: side < 0 ? 'you were early: wait a touch longer, the ball is still coming' : 'you were late: start the swing sooner' });
    const band = lengthBand(pitchLen);
    if (band && band !== 'good' && fit != null && !defend) {
      const ok = fit > -0.35, best = bestFoot({ pitchLen, spin });
      if (this.note('foot', ok) && !ok) found.push({ topic: 'foot', text: `${cap(BAND_LABEL[band])}: ${FOOT_TIP[best] || 'use the other foot'}` });
    }
    if (!defend && Number.isFinite(ballX) && aim !== 0 && (ballX > 0.7 || ballX < -0.3)) {
      const want = ballX > 0 ? 1 : -1, ok = Math.sign(aim) === want;
      if (this.note('aim', ok) && !ok) found.push({ topic: 'aim', text: want > 0 ? 'wide outside off: aim to the off side (D)' : 'on the pads: work it to the leg side (A)' });
    }
    return found[0] || null;
  }

  /**
   * At the release when you bowl in the nets. `grade` from resolveRelease; `length` / `line` your choices;
   * `weak` from batterHint ({ kind, area }) or null. Returns { topic, text } or null.
   */
  bowl({ grade = null, length = 'good', line = 'middle', weak = null } = {}) {
    const found = [];
    if (grade) {
      const ok = grade !== 'poor';
      if (this.note('release', ok) && !ok) found.push({ topic: 'release', text: 'release in the bright zone of the meter for accuracy' });
    }
    if (weak && weak.kind === 'weak' && (weak.area === 'front' || weak.area === 'back')) {
      const want = weak.area === 'front' ? ['full', 'yorker'] : ['short'];
      const ok = want.includes(length);
      if (this.note('length', ok) && !ok) found.push({ topic: 'length', text: weak.area === 'front' ? 'he is weak on the front foot: pitch it up (W/S for length)' : 'he is uneasy off the back foot: bowl it short (W/S for length)' });
    }
    {
      const ok = line !== 'leg';
      if (this.note('line', ok) && !ok) found.push({ topic: 'line', text: 'a leg-side line is easy to work away: bowl off or middle' });
    }
    return found[0] || null;
  }
}

/** Stored switch: anything but "off" means on. */
export const hintsEnabled = (v) => v !== 'off';
