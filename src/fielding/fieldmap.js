// v6.6.2, pure: the field radar. Shows where the fielders stand and whether the direction you are aiming has a gap.
// World: the batter is at z about BAT_Z, the bowler is toward -z, +x is the off side. Aim: -1 leg, 0 straight, +1 off
// (25 degrees either side of straight, as in shots.js).
export const AIM_DEG = 25;
export const GAP_HALF_WIDTH = 14; // degrees either side of the aim line that a fielder covers
export const GAP_REACH = 60;      // metres: a fielder further than this does not count

// Angle (degrees) of a point seen from the batter: 0 = straight down the ground, + = off side, - = leg side.
export const bearing = (x, z, fromZ = 9.3) => (Math.atan2(x, -(z - fromZ)) * 180) / Math.PI;

// fielders: [[x, z], ...]. Returns { open, covered, by } where `by` is the nearest covering fielder's index or -1.
export function gapReport({ aim = 0, fielders = [], fromZ = 9.3, halfWidth = GAP_HALF_WIDTH, reach = GAP_REACH }) {
  const a = aim * AIM_DEG;
  let by = -1, bestD = Infinity;
  fielders.forEach(([x, z], i) => {
    const d = Math.hypot(x, z - fromZ);
    if (d > reach || z > fromZ) return; // behind the batter does not cover a front-foot line
    if (Math.abs(bearing(x, z, fromZ) - a) <= halfWidth && d < bestD) { bestD = d; by = i; }
  });
  return { open: by < 0, covered: by >= 0, by };
}

// Map a world point to radar pixels for a square canvas of `size`, ground radius `radius` metres, batter at the bottom.
export const radarPoint = (x, z, size, radius = 70) => ({ px: size / 2 + (x / radius) * (size / 2), py: size / 2 + ((z - 0) / radius) * (size / 2) });
