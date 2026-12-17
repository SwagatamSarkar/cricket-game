// v8.33: the tournament screen as HTML text. Pure: data in, a string out (ui.js puts it in the page and wires the buttons).
import { teamById, flagDataURL } from '../players/teams.js';
import { venueById } from '../stadium/venues.js';
import { STAGE_LABEL, currentStage, fixturesOf, tablesFor, userStatus, userFixture, stageOrder, isUserFixture } from '../modes/tournament.js';

const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const teamName = (id) => (teamById(id) ? teamById(id).name : String(id));
const flag = (id) => (teamById(id) ? `<img src="${flagDataURL(id)}" alt="" />` : '');
const groundText = (id) => { const v = venueById(id); return v ? `${v.city}, ${v.country}` : ''; };
const sign = (n) => (n >= 0 ? '+' : '-') + Math.abs(n).toFixed(2);

/** One line: where the user stands. */
export function statusText(t) {
  const st = userStatus(t);
  if (st.state === 'champions') return 'Champions';
  if (st.state === 'runners-up') return 'Runners-up';
  if (st.state === 'out') return `Out in the ${STAGE_LABEL[st.stage].toLowerCase()}`;
  const f = userFixture(t);
  return f ? `${STAGE_LABEL[f.stage]}${f.group && t.kind === 'cup' && f.stage !== 'groups' ? ` · ${f.group}` : f.group ? ` · Group ${f.group}` : ''}` : STAGE_LABEL[st.stage];
}

/** A table of one group or the league; the rows that go through are marked. */
export function tableHTML(rows, { user, through = 0, title = '' } = {}) {
  const body = rows.map((r, i) =>
    `<tr class="${r.team === user ? 'me' : ''}${i < through ? ' q' : ''}"><td class="n">${flag(r.team)}<span>${esc(teamName(r.team))}</span></td>` +
    `<td>${r.played}</td><td>${r.won}</td><td>${r.lost}</td><td>${r.tied}</td><td class="pt">${r.points}</td><td>${sign(r.nrr)}</td></tr>`).join('');
  return `<table class="tn-table">${title ? `<caption>${esc(title)}</caption>` : ''}<thead><tr><th></th><th>P</th><th>W</th><th>L</th><th>T</th><th>Pts</th><th>NRR</th></tr></thead><tbody>${body}</tbody></table>`;
}

/** The tables of the stage being played (four groups, or one league table). */
export function tablesHTML(t) {
  const stage = currentStage(t);
  if (stage === 'semis' || stage === 'final') return '';
  const through = stage === 'league' ? 4 : 2;
  return Object.entries(tablesFor(t, stage)).map(([g, rows]) => tableHTML(rows, { user: t.user, through, title: g === '_' ? STAGE_LABEL[stage] : `${stage === 'super' ? 'Super ' : 'Group '}${g.replace('S', '')}` })).join('');
}

/** The score of a played fixture from the user's side: "Won by ..." is left to the caller; this is just the line. */
export function resultLine(f) {
  const r = f.result;
  if (!r) return '';
  const w = r.winner ? teamName(r.winner) + ' won' : 'Tied';
  return `${esc(w)}${r.superOver ? ' (super over)' : ''} · ${r.runs[f.home]}/${r.wkts[f.home]} - ${r.runs[f.away]}/${r.wkts[f.away]}`;
}

/** The user's matches so far, newest last. */
export function myMatchesHTML(t) {
  const mine = t.fixtures.filter((f) => isUserFixture(t, f) && f.result);
  if (!mine.length) return '';
  return '<div class="recent">' + mine.map((f) => {
    const opp = f.home === t.user ? f.away : f.home;
    const cls = f.result.winner === t.user ? 'won' : f.result.winner ? 'lost' : 'tied';
    return `<div class="rc ${cls}"><i>${cls === 'won' ? 'W' : cls === 'lost' ? 'L' : 'T'}</i><span>${STAGE_LABEL[f.stage]} v ${esc(teamName(opp))} · ${esc(groundText(f.venue))}</span><b>${f.result.runs[t.user]}/${f.result.wkts[t.user]} - ${f.result.runs[opp]}/${f.result.wkts[opp]}</b></div>`;
  }).join('') + '</div>';
}

/** The card for the match to play next. */
export function nextMatchHTML(t) {
  const f = userFixture(t);
  if (!f) return '';
  const opp = f.home === t.user ? f.away : f.home;
  return `<div class="sr-score tn-next"><div>${flag(t.user)}<span>${esc(teamName(t.user))}</span></div><b>v</b><div>${flag(opp)}<span>${esc(teamName(opp))}</span></div></div>` +
    `<div class="sr-line">${esc(statusText(t))} · ${esc(groundText(f.venue))} · ${t.overs} overs</div>`;
}

/** The end card once everything is played. */
export function finishHTML(t) {
  const st = userStatus(t), champ = t.champion;
  const line = st.state === 'champions' ? 'Your trophy.' : st.state === 'runners-up' ? 'So close: lost the final.' : `${statusText(t)}.`;
  return `<div class="sr-win ${st.state === 'champions' ? 'user' : 'opp'}">${champ ? flag(champ) : ''}<b>${champ ? `${esc(teamName(champ))} win the ${esc(t.name)}` : esc(t.name)}</b><span>${esc(line)}</span></div>`;
}

/** The whole active-tournament panel. */
export function activeHTML(t) {
  const head = `<div class="sr-line tn-head"><b>${esc(t.name)}</b>${t.host ? ` · hosted by ${esc(t.host)}` : ''} · ${esc(statusText(t))}</div>`;
  return (t.done ? finishHTML(t) : head + nextMatchHTML(t)) + myMatchesHTML(t) + (t.done ? finalsHTML(t) : '') + tablesHTML(t);
}
function finalsHTML(t) {
  const rows = ['semis', 'final'].flatMap((s) => fixturesOf(t, s)).filter((f) => f.result);
  return rows.length ? '<div class="recent">' + rows.map((f) => `<div class="rc ${f.result.winner === t.user ? 'won' : 'tied'}"><i>${f.stage === 'final' ? 'F' : 'S'}</i><span>${STAGE_LABEL[f.stage]}: ${esc(teamName(f.home))} v ${esc(teamName(f.away))}</span><b>${esc(resultLine(f))}</b></div>`).join('') + '</div>' : '';
}
export { stageOrder };
