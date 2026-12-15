// v8.23, pure, display only: how to play each shot. Shown in Settings.
// `keys` are for a right-hander (a left-hander has A and D swapped). `foot` is what the shot is played off. The game picks the
// shot from the keys you hold and the ball, so the "ball" column is what makes the shot come out, not a separate button.
import { SHOT_LABEL } from './shots.js';

export const GUIDE_INTRO = 'Hold the direction keys, then press Space to swing. The shot you get depends on the keys and on the ball: its length, line and height. '
  + 'A is the leg side, D is the off side, W lofts the ball, S defends, Shift steps down the pitch. Left-handers have A and D swapped. '
  + 'Timing: pressing early sends the ball in front of square, late sends it square or behind. A clean press goes furthest.';

// foot: 'front' | 'back' | 'out' (front foot after a step down the pitch)
export const SHOT_GUIDE = [
  { type: 'defence', keys: 'S', foot: 'front / back', ball: 'Any ball you do not trust. Back foot to a short or back-of-a-length ball.', tip: 'Safest shot, almost no runs.' },
  { type: 'drive', keys: 'no A/D', foot: 'front', ball: 'Full or good length, on the stumps.', tip: 'Hit it along the ground between mid-off and mid-on.' },
  { type: 'cover', keys: 'D', foot: 'front', ball: 'Full or good length, on or outside off stump.', tip: 'Time it and it goes through the covers.' },
  { type: 'onDrive', keys: 'A', foot: 'front', ball: 'Full or good length at the stumps or a little outside leg.', tip: 'Hit between mid-on and mid-wicket.' },
  { type: 'squareDrive', keys: 'D', foot: 'front', ball: 'A full or good length ball wide outside off.', tip: 'Wide of cover. A ball that is too wide is better left alone.' },
  { type: 'punch', keys: 'no A/D or D', foot: 'back', ball: 'A back-of-a-length ball, not yet short, on or outside off.', tip: 'Rock back and push it along the ground. Better than the front foot to this length.' },
  { type: 'flick', keys: 'A', foot: 'front', ball: 'On the pads or low, at middle or leg stump.', tip: 'Press on time and it goes to mid-wicket.' },
  { type: 'glance', keys: 'A, a late press', foot: 'front', ball: 'On the pads or outside leg.', tip: 'Wait for it. A late press turns the flick into a glance to fine leg.' },
  { type: 'cut', keys: 'D', foot: 'back', ball: 'Short, or wide of off stump and back of a length.', tip: 'Square on the off side. Hold D for a short ball even at the body.' },
  { type: 'lateCut', keys: 'D, a late press', foot: 'back', ball: 'Short and wide outside off.', tip: 'Wait until the ball has nearly passed you. Aimed behind square toward third man.' },
  { type: 'upperCut', keys: 'D + W', foot: 'back', ball: 'Short and wide outside off, a quick bowler.', tip: 'Over the slips and gully. Risky: a mistimed one is caught.' },
  { type: 'pull', keys: 'A or no A/D', foot: 'back', ball: 'Short, at the body or leg side.', tip: 'Early goes to mid-wicket, late goes behind square. A quick, rising short ball is hard to middle: expect edges and mishits.' },
  { type: 'hook', keys: 'A + W', foot: 'back', ball: 'Short and quick, at the head.', tip: 'In the air. A quick bouncer at the head is the hardest ball to hit cleanly: mistimed hooks are caught.' },
  { type: 'sweep', keys: 'A', foot: 'front (on one knee)', ball: 'A spinner, a low ball you can reach, not short.', tip: 'Down on one knee, to the leg side. Not for pace or a short ball.' },
  { type: 'reverseSweep', keys: 'D', foot: 'front (on one knee)', ball: 'A spinner, a low ball that is not wide outside off.', tip: 'Off side, behind square. A big risk against turn.' },
  { type: 'lofted', keys: 'W, or D + W', foot: 'front or out', ball: 'Full or good length.', tip: 'W is straight, D + W is over cover. Only a well-timed one reaches the rope. Shift to step out to spin.' },
  { type: 'slog', keys: 'A + W', foot: 'front or out', ball: 'Full or good length.', tip: 'Over mid-wicket. Wild: a poor press is caught.' },
  { type: 'scoop', keys: 'W, no A/D', foot: 'front', ball: 'A yorker or very full ball from a quick bowler.', tip: 'Flick it over the keeper to fine leg. Needs good timing.' },
];

// Every labelled shot except the edge has an entry (test/v823.test.js checks it).
export const guideRows = () => SHOT_GUIDE.map((g) => ({ ...g, label: SHOT_LABEL[g.type] }));
