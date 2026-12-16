// v8.20: who takes a throw at the stumps, and where they stand. Pure, visual only: the sim has decided the run or the
// run-out before anyone moves, so nothing here may change it.

export const COVER_BACK = 0.7;                  // metres beyond the stumps, on the line of the throw
export const COVER_MIN_SPEED = 3, COVER_MAX_SPEED = 9;

/**
 * The bowler finishes beside the far stumps, so that end is theirs. At the batter's end it is the keeper, unless the keeper
 * is the one throwing: then the nearest other fielder. Returns { bowler: true }, { index } into `people`, or null.
 * `people` is [{ x, z, keeper }]; `thrower` is an index into it.
 */
export function chooseCover({ far, stumpsZ, thrower, people }) {
  if (far) return { bowler: true };
  let best = -1, bestD = Infinity;
  people.forEach((p, i) => {
    if (i === thrower) return;
    const d = p.keeper ? -1 : Math.hypot(p.x, p.z - stumpsZ);
    if (d < bestD) { bestD = d; best = i; }
  });
  return best < 0 ? null : { index: best };
}

/** Just past the stumps, seen from the thrower. */
export function coverSpot({ fromX, fromZ, stumpsZ }) {
  const dx = -fromX, dz = stumpsZ - fromZ, d = Math.hypot(dx, dz) || 1;
  return { x: (dx / d) * COVER_BACK, z: stumpsZ + (dz / d) * COVER_BACK };
}

/** Fast enough to beat the ball there if they can; a jog otherwise, a sprint at most. */
export const coverSpeed = (dist, timeLeft) => Math.min(COVER_MAX_SPEED, Math.max(COVER_MIN_SPEED, dist / Math.max(0.15, timeLeft)));

// An overthrow (already counted by the sim) is acted out: the ball runs on past the stumps, someone backing up gathers it
// and throws it back.
export const OVER_DIST = 9, OVER_ROLL = 0.8;    // metres past the stumps, and the seconds it takes to get there
export const BACKUP_GATHER = 0.45, BACKUP_RELEASE = 0.67, BACKUP_SPEED = 20; // gather until, release at (seconds); return throw, m/s

export function overrunSpot({ fromX, fromZ, stumpsZ }) {
  const dx = -fromX, dz = stumpsZ - fromZ, d = Math.hypot(dx, dz) || 1;
  return { x: (dx / d) * OVER_DIST, z: stumpsZ + (dz / d) * OVER_DIST };
}

/** The nearest fielder to where the ball will run to, other than the thrower and whoever is at the stumps. -1 if nobody. */
export function chooseBackUp({ spot, people, exclude = [] }) {
  let best = -1, bestD = Infinity;
  people.forEach((p, i) => {
    if (exclude.includes(i)) return;
    const d = Math.hypot(p.x - spot.x, p.z - spot.z);
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}
