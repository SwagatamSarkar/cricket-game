// v8.25: the score line, the batter and bowler cards, the chase line and the review dots. Moved from main.js with the bodies unchanged:
// every shared variable the old code read as a bare name is read from `ctx` at call time (a getter for each `let` in main.js), so a
// value that main.js reassigns is never a stale copy. Nothing here writes sim state; it only writes the page and the stadium screen.
// `ctx` members (all read, none assigned): innings, stand, order, stats, stadium, match, challenge, userBatting, tracker, battingTeam,
// battingRoster, curBowler, curBowlerIdx, deliveriesBowled, practiceOn, practiceMode, drsLeft, cfg, dbg, and the functions liveState,
// challengeNow, gfxOn, ppNow, standOff, lefty and renderNets, which stay in main.js. `lastRuns` (the score bump) moved in; resetScoreBump clears it.
import { hud } from './hud.js';
import { ballsLabel } from '../../modes/practice.js';
import { projectedScore } from '../../hud/gfx.js';
import { difficultyOf, chaseText } from '../../match/match.js';
import { partnershipLine } from '../../match/partnership.js';
import { winProbability, momentumText } from '../../match/pressure.js';
import { batterProfile, STYLE_LABEL } from '../../ai/ai.js';
import { oversFromBalls } from '../../match/stats.js';

export const pressureWord = (p) => (p >= 0.6 ? 'high' : p >= 0.3 ? 'rising' : 'settled'); // v8.37
export function createHudScore(ctx) {
  let lastRuns = -1;
  function renderScore() {
    const { practiceOn, deliveriesBowled, practiceMode, stadium, innings, match, challenge, cfg, stand } = ctx;
    renderDrsInfo();
    if (practiceOn) { // the nets keep no score: just a ball counter
      hud.runs.textContent = String(deliveriesBowled);
      hud.overs.textContent = ballsLabel(deliveriesBowled, practiceMode);
      hud.over.innerHTML = '';
      hud.chase.style.display = 'none';
      stadium.setScreen({ runs: 0, wickets: 0, overs: '0.0', maxOvers: '-', over: [], chase: '' });
      renderCards();
      ctx.renderNets();
      return;
    }
    const txt = `${innings.runs}/${innings.wickets}`;
    if (hud.runs.textContent !== txt) {
      hud.runs.textContent = txt;
      if (lastRuns !== innings.runs) { hud.runs.classList.remove('bump'); void hud.runs.offsetWidth; hud.runs.classList.add('bump'); }
    }
    lastRuns = innings.runs;
    const proj = ctx.gfxOn() && match && !match.isChase && !challenge ? projectedScore(innings.runs, innings.legalBalls, innings.maxOvers * innings.ballsPerOver) : 0; // v8.4: a projected total in the first innings
    // the extras sit in a span so the phone's one-line strip (body.t-bat, v9.2.1) can drop them; every part is a number or one of our own labels
    hud.overs.innerHTML = `Overs ${innings.oversText} / ${innings.maxOvers} · RR ${innings.runRate.toFixed(2)}<span class="x">${ctx.ppNow() ? ' · PP' : ''}${proj ? ` · Proj ${+proj}` : ''} · ${difficultyOf(cfg.difficulty).label}</span>`;
    hud.stand.textContent = practiceOn || ctx.standOff() ? '' : partnershipLine(stand.current);
    hud.over.innerHTML = '';
    for (const label of innings.thisOver) {
      const sp = document.createElement('span');
      sp.textContent = label;
      if (label === 'W') sp.className = 'w';
      else if (label === '4') sp.className = 'b';
      else if (label === '6') sp.className = 's';
      hud.over.appendChild(sp);
    }
    const chase = chaseLine();
    hud.chase.textContent = chase;
    hud.chase.style.display = chase ? '' : 'none';
    stadium.setScreen({ runs: innings.runs, wickets: innings.wickets, overs: innings.oversText, maxOvers: innings.maxOvers, over: innings.thisOver, chase: chase.toUpperCase() });
    renderCards();
  }
  // "Target 134 · Need 20 from 12 balls · RRR 10.00" during the chase, empty otherwise.
  function chaseLine() {
    const { challenge, match, practiceOn, innings, battingTeam, tracker, userBatting } = ctx;
    if (challenge && match) return ctx.challengeNow().text;
    if (!match || !match.isChase) return '';
    const base = `Target ${match.target} · ${chaseText(match.chase(ctx.liveState()))}`;
    if (practiceOn || match.chase(ctx.liveState()).state !== 'live') return base;
    // v7.8: broadcast-style odds for the chasing side, plus a momentum note when the AI batters are being squeezed
    const prob = winProbability({ target: match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: match.maxBalls, maxWickets: match.maxWickets });
    const sit = { chasing: true, target: match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: match.maxBalls, maxWickets: match.maxWickets };
    const m = momentumText({ chasingName: battingTeam.name, prob, pressure: tracker.value(sit), prevPressure: tracker.prev, bowling: !userBatting });
    return `${base} · ${m.odds}${m.note ? ' · ' + m.note : ''}`;
  }
  // v8.37: the striker's pressure, 0 to 1, for the thin bar on his card (display only; null in the nets, challenges and when there is no match)
  function strikerPressure() {
    const { match, practiceOn, challenge, innings, tracker } = ctx;
    if (!match || practiceOn || challenge || !tracker) return null;
    const sit = match.isChase ? { chasing: true, target: match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: match.maxBalls, maxWickets: match.maxWickets } : null;
    return tracker.value(sit);
  }
  function renderCards() {
    const { battingRoster, stats, userBatting, order, curBowler, curBowlerIdx } = ctx;
    const pr = strikerPressure();
    if (!battingRoster) return;
    const mk = (el, idx, on) => {
      if (idx === null || idx === undefined || idx >= battingRoster.players.length) { el.style.display = 'none'; return; }
      el.style.display = '';
      const p = battingRoster.players[idx];
      const st = stats.batter(idx);
      el.className = 'pcard' + (on ? ' on' : '');
      const sty = STYLE_LABEL[batterProfile(p).style]; // v7.9: scouting note on the AI side's batters; a tooltip on your own
      el.title = sty;
      el.innerHTML = `<span class="nm">${p.short}${on ? '*' : ''}<small>${(ctx.lefty(p) ? 'LHB ' : '') + (p.role === 'keeper' ? 'WK ' : '') + (userBatting ? '' : sty)}</small></span>` +
        `<span class="sc">${st.runs}<small> (${st.balls})</small></span>` +
        (on && pr != null ? `<span class="pbar" title="Pressure on the batter: ${pressureWord(pr)}"><b style="width:${Math.round(pr * 100)}%;--p:${Math.round(120 - 120 * pr)}"></b></span>` : '');
    };
    mk(hud.bat1, order.striker, true);
    mk(hud.bat2, order.nonStriker, false);
    if (curBowler) {
      const st = stats.bowler(curBowlerIdx);
      hud.bowl1.innerHTML = `<span class="nm">${curBowler.short}<small>${curBowler.type}</small></span>` +
        `<span class="sc">${st.wickets}-${st.runs}<small> (${oversFromBalls(st.balls)})</small></span>`;
    }
  }
  function renderDrsInfo() {
    const { practiceOn, match, cfg, dbg, drsLeft } = ctx;
    const e = document.getElementById('drsinfo'); if (!e) return;
    if (practiceOn || !match || cfg.drs === 'off' || (dbg.v8off && dbg.v8off.drs)) { e.textContent = ''; return; }
    const dots = (n) => (n > 0 ? '●' : '○');
    e.textContent = `Review ${dots(drsLeft.bat)} bat · ${dots(drsLeft.field)} field`;
  }
  const resetScoreBump = () => { lastRuns = -1; };
  return { renderScore, renderCards, chaseLine, renderDrsInfo, resetScoreBump };
}
