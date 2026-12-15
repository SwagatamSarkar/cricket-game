// v7.3, pure: per-player movement personality. Like looks, every trait comes from the player's name, so the same player
// always moves the same way. Animation only: nothing here feeds the simulation (replays are unaffected).
import { hashOf } from './looks.js';

const pick = (h, shift, n) => ((h >>> shift) & 0xffff) % n;
const unit = (h, shift) => (((h >>> shift) & 0xffff) % 1000) / 999;      // 0..1
const span = (h, shift, lo, hi) => lo + (hi - lo) * unit(h, shift);

export const CELEBRATIONS = ['fist', 'arms', 'sky', 'point'];
export const HABITS = ['tap', 'glove', 'shuffle', 'still'];

// v8.29: traits bold enough to see from the Broadcast camera. `?oldplayers` (main.js) turns them off.
export const STANCES = ['classic', 'upright', 'low'];
let bold = true;
export function setBoldTraits(on) { bold = !!on; }

/** Movement traits for a player name. All numbers are small offsets around the neutral pose. */
export function traitsFor(name) {
  const h = hashOf(String(name || 'x'));
  const h2 = hashOf('t:' + name);
  const h3 = hashOf('s:' + name);
  return {
    // v8.29: how he waits, how far he follows through, how big he runs and how hard the bowler pumps his arms
    stance: bold ? STANCES[pick(h3, 0, STANCES.length)] : 'classic',
    finish: bold ? span(h3, 4, 0.9, 1.3) : 1,
    gait: bold ? span(h3, 8, 0.8, 1.45) : 1,
    pump: bold ? span(h3, 12, 0.8, 1.9) : 1,
    // batter
    crouch: span(h, 0, -0.04, 0.06),          // lower stance = positive
    width: span(h, 3, -0.06, 0.12),           // feet apart
    tapRate: span(h, 5, 5, 9),                // bat taps per second-ish
    tapAmp: span(h, 7, 0.4, 1.5),             // 1 = the old tap
    lift: span(h, 9, -0.08, 0.14),            // backlift height
    open: span(h, 15, -0.05, 0.35),           // v7.11: how chest-on his stance is (0 = side-on); fades as the bat goes up
    trigger: span(h, 11, 0.0, 0.1),           // forward press as the bowler releases
    habit: HABITS[pick(h2, 0, HABITS.length)], // what he does between balls
    habitEvery: span(h2, 4, 2.4, 5),          // seconds between habit moves
    // bowler
    runRate: span(h2, 6, 0.9, 1.12),          // run-up rhythm (step cycle speed)
    strideScale: span(h2, 8, 0.9, 1.12),
    boundScale: span(h2, 10, 0.8, 1.25),
    armOut: span(h2, 12, -0.06, 0.1),         // sideways arm position (round-arm vs high)
    followLean: span(h2, 14, 0.85, 1.2),
    // everyone
    celebration: CELEBRATIONS[pick(h2, 2, CELEBRATIONS.length)],
    energy: span(h, 13, 0.85, 1.2),           // how animated the reactions are
  };
}

export const NEUTRAL_TRAITS = {
  stance: 'classic', finish: 1, gait: 1, pump: 1,
  crouch: 0, open: 0, width: 0, tapRate: 7, tapAmp: 1, lift: 0, trigger: 0.04, habit: 'still', habitEvery: 4,
  runRate: 1, strideScale: 1, boundScale: 1, armOut: 0, followLean: 1, celebration: 'arms', energy: 1,
};
