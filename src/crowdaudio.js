// v8.7, pure: how the crowd sound reacts to a moment. The crowd is on the user's side: bigger for his runs and wickets, smaller for the other side's.
// Returns plain data; main.js plays it through SoundFX. No random number, clock or sim state.

export const AWAY_SCALE = 0.55; // the other side's boundary or milestone gets this fraction of the level

/** A boundary: `ours` = the user's side is batting. */
export const boundaryLevel = (runs, ours) => (runs >= 6 ? 1 : 0.65) * (ours ? 1 : AWAY_SCALE);

/** A wicket: against the user's side it is a groan; for it a gasp then a roar. */
export const wicketReaction = (userBatting) => (userBatting ? { groan: true, gasp: false, roar: 0 } : { groan: false, gasp: true, roar: 0.85 });

/** A batter's milestone (50 -> 0.7, 100 and up -> 1), `ours` as above; 0 when there is none. */
export const milestoneLevel = (m, ours) => (m ? (m >= 100 ? 1 : 0.7) * (ours ? 1 : AWAY_SCALE) : 0);

/** A bowler's milestone or hat-trick for the user's bowler is a big moment; against him a small one. */
export const bowlerMilestoneLevel = ({ m = 0, hatTrick = false }, ours) => ((hatTrick ? 1 : m >= 5 ? 0.85 : m >= 3 ? 0.6 : 0) * (ours ? 1 : AWAY_SCALE));

/** The 'ooh' on a ball that nearly did something; 0 when it was nothing. */
export const noiseLevel = ({ beaten = false, edge = false, review = false }) => (review ? 0.7 : edge ? 0.8 : beaten ? 0.5 : 0);

/** A suspense swell before the delivery: only when the moment is tense, for 1.6 to 3 s. */
export const suspenseSeconds = (tense, ritual = 0) => (tense ? Math.max(1.6, Math.min(3, ritual)) : 0);
