// v8.33: tournament glue. The rules are in src/modes/tournament.js (pure); this file starts the user's match, records its
// result and keeps the saved tournament. A tournament match is an ordinary match with cfg.tournament and cfg.fixture set;
// only a finished one is recorded, so a match left part way starts again from the toss. Functions only: nothing runs at load.
import { S } from '../state.js';
import { store, urlParams } from '../context.js';
import { startMatch } from './matchsetup.js';
import { randomSeed, toSeed } from '../../core/rng.js';
import { newTournament, recordUser, saveTournament, simToEnd, simUser, userFixture } from '../../modes/tournament.js';

const BALLS_PER_OVER = 6;

export const inTournament = () => !!(S.cfg && S.cfg.tournament && S.tournament && S.tournament.id === S.cfg.tournament);
const keep = (t) => { S.tournament = t; saveTournament(store, t); };

/** Starts a new tournament from the menu's draft: { kind, league, host, user, overs }. */
// A `?seed=` in the address fixes the draw and every other side's result, as it fixes a match (tools/fingerprints.cjs relies on it).
export function createTournament(d) {
  const seed = urlParams.has('seed') ? toSeed(urlParams.get('seed')) : randomSeed();
  keep(newTournament({ ...d, seed, id: Date.now().toString(36) }));
}
export function endTournament() { keep(null); }
export function simMyMatch() { if (S.tournament) keep(simUser(S.tournament)); }
export function simRest() { if (S.tournament) keep(simToEnd(S.tournament)); }

/** Plays the user's next fixture: its ground, overs and sides are the tournament's; the rest is the menu's setup. */
export function startTournamentMatch(conf) {
  const t = S.tournament, f = t && userFixture(t);
  if (!f) return;
  startMatch({ ...conf, user: t.user, opp: f.home === t.user ? f.away : f.home, venue: f.venue, overs: t.overs, tournament: t.id, fixture: f.id });
}

// Overs faced for the table: a side bowled out or chasing down the target is counted as it was; an all-out side faces its full quota.
const oversFaced = (inn, maxOvers) => (inn.wickets >= 10 ? maxOvers : Math.round((inn.legalBalls / BALLS_PER_OVER) * 100) / 100);

/** Records the finished match: `res` is S.match.result(). A replayed match records nothing. */
export function recordTournamentMatch(res) {
  if (S.replaying || !inTournament()) return;
  const user = S.tournament.user, opp = S.cfg.opp;
  const mine = S.match.innings.find((i) => i.side === 'user'), theirs = S.match.innings.find((i) => i.side === 'opp');
  const result = {
    first: S.match.innings[0].side === 'user' ? user : opp,
    winner: res.outcome === 'won' ? user : res.outcome === 'lost' ? opp : null,
    runs: { [user]: mine.runs, [opp]: theirs.runs },
    wkts: { [user]: mine.wickets, [opp]: theirs.wickets },
    overs: { [user]: oversFaced(mine, S.cfg.overs), [opp]: oversFaced(theirs, S.cfg.overs) },
  };
  keep(recordUser(S.tournament, S.cfg.fixture, result));
}
