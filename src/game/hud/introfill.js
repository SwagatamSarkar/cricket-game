// v8.31: fills the intro's cards (the title, the weather report, the openers, the two line-ups and the venue flash card).
// Moved out of main.js unchanged; it writes the page, so it is one of the view files in test/split.test.js.
import { $, vivid } from './hud.js';
import { lineupHtml, venueHtml } from './introview.js';
import { lineupCard, venueFlash } from '../../hud/introcards.js';
import { flagDataURL } from '../../players/teams.js';
import { weatherReport } from '../../weather/weatherreport.js';
import { WEATHER } from '../../weather/weather.js';
import { batterIntroCard, bowlerIntroCard } from '../../hud/gfx.js';
import { batterProfile, STYLE_LABEL } from '../../ai/ai.js';
import { bowlerGifts, giftText } from '../../bowling/bowling.js';
import { venueById } from '../../stadium/venues.js';

function starsFor(t) {
  const n = Math.max(1, Math.min(5, Math.round((t.strength - 0.55) / 0.06)));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}
export function fillIntroCards({ cfg, battingTeam, fieldingTeam, battingRoster, bowlingRoster, loadedVenue, curBatter, curNon, curBowler, toss, gfx, lefty }) {
  $('introFlagA').src = flagDataURL(battingTeam.id);
  $('introFlagB').src = flagDataURL(fieldingTeam.id);
  $('introNameA').textContent = battingTeam.name.toUpperCase();
  $('introNameB').textContent = fieldingTeam.name.toUpperCase();
  $('introSub').textContent = `${cfg.overs} overs · ${cfg.time}${cfg.weather && cfg.weather !== 'clear' && WEATHER[cfg.weather] ? ' · ' + WEATHER[cfg.weather].label.toLowerCase() : ''} · ${toss}`;
  { // v8.6: the weather report card (shown as its own stage after the team cards)
    const wr = weatherReport({ venueId: loadedVenue, weatherId: cfg.weather, time: cfg.time });
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    $('wcard').innerHTML = `<div class="wk">WEATHER AND PITCH REPORT</div><div class="wt">${esc(wr.title)}</div>` +
      `<div class="wrows">${wr.rows.map(([k, v]) => `<div class="wrow"><span>${esc(k)}</span>${esc(v)}</div>`).join('')}</div>` +
      `<div class="wln"><b>PITCH</b>${esc(wr.pitch)}</div>` +
      (wr.tags.length ? `<div class="wtags">${wr.tags.map((t) => `<i>${esc(t)}</i>`).join('')}</div>` : '') +
      `<div class="wln"><b>TOSS</b>${esc(wr.toss.line)}</div><div class="wln"><b>FORECAST</b>${esc(wr.forecast)}</div>`;
  }
  { // v8.6: the opening batters and the opening bowler, shown in the intro so they are seen before the first ball
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const one = (c, tag) => `<div class="tcard pcard" style="--c:${c.cls === 'bowl' ? '#ff9f6b' : '#4fb3ff'}"><div class="pr">${esc(tag)}</div><div class="pn">${esc(c.t)}</div><div class="ln">${esc(c.s)}</div><div class="pcs">${c.chips.map(([a, b]) => `<span>${esc(a)}<b>${esc(b)}</b></span>`).join('')}</div></div>`;
    const cards = [];
    if (curBatter) cards.push(one(batterIntroCard({ name: curBatter.name, bat: curBatter.bat, power: curBatter.power, role: curBatter.role, left: lefty(curBatter), style: STYLE_LABEL[batterProfile(curBatter).style] }), 'On strike'));
    if (curNon) cards.push(one(batterIntroCard({ name: curNon.name, bat: curNon.bat, power: curNon.power, role: curNon.role, left: lefty(curNon), style: STYLE_LABEL[batterProfile(curNon).style] }), 'Non-striker'));
    if (curBowler) cards.push(one(bowlerIntroCard({ name: curBowler.short, type: curBowler.type, bowl: curBowler.bowl, specialty: giftText(bowlerGifts(curBowler)) }), 'Opening bowler'));
    $('bcards').innerHTML = cards.join('');
  }
  const A = $('tcardA'), B = $('tcardB');
  A.style.setProperty('--c', vivid(battingTeam));
  B.style.setProperty('--c', vivid(fieldingTeam));
  A.innerHTML = lineupHtml(lineupCard(battingRoster, { role: 'BATTING' }), battingTeam, flagDataURL(battingTeam.id), starsFor(battingTeam)); // v8.28: TV line-up cards
  B.innerHTML = lineupHtml(lineupCard(bowlingRoster, { role: 'BOWLING' }), fieldingTeam, flagDataURL(fieldingTeam.id), starsFor(fieldingTeam));

  $('vcard').innerHTML = gfx ? venueHtml(venueFlash(venueById(loadedVenue))) : ''; // off with the Broadcast graphics setting
}
