import test from 'node:test';
import assert from 'node:assert/strict';
import { newTournament, simToEnd, userFixture, recordUser } from '../src/modes/tournament.js';
import { activeHTML, statusText, tableHTML, tablesHTML, myMatchesHTML, finishHTML } from '../src/menu/tournamentview.js';
import { MODE_CARDS, nextScreen, menuKeyAction } from '../src/menu/screens.js';

const cup = () => newTournament({ kind: 'cup', host: 'England', user: 'IND', seed: 3, overs: 5 });
const win = (t) => { const f = userFixture(t); return recordUser(t, f.id, { first: f.home, winner: 'IND', runs: { [f.home]: 120, [f.away]: 90 }, wkts: { [f.home]: 4, [f.away]: 8 }, overs: { [f.home]: 5, [f.away]: 5 } }); };

test('a new cup shows the next match, its ground, and four group tables with the user marked', () => {
  const html = activeHTML(cup());
  assert.match(html, /Prime Time World Cup/); assert.match(html, /hosted by England/); assert.match(html, /Group stage/);
  assert.equal((html.match(/<table class="tn-table">/g) || []).length, 4);
  assert.equal((html.match(/class="me/g) || []).length, 1);
  assert.match(html, /5 overs/);
  assert.ok(!/NaN|undefined/.test(html));
});

test('after a win the match is listed and the table shows two points', () => {
  const t = win(cup());
  assert.match(myMatchesHTML(t), /class="rc won"/);
  assert.match(myMatchesHTML(t), /120\/4 - 90\/8/);
  assert.match(tablesHTML(t), /class="pt">2</);
});

test('names with markup are escaped, and an unknown side does not throw', () => {
  const rows = [{ team: 'ZZZ', played: 0, won: 0, lost: 0, tied: 0, points: 0, runsFor: 0, oversFor: 0, runsAgainst: 0, oversAgainst: 0, nrr: 0 }];
  assert.doesNotThrow(() => tableHTML(rows, { user: 'IND', title: '<b>x</b>' }));
  assert.ok(!tableHTML(rows, { title: '<b>x</b>' }).includes('<b>x</b>'));
});

test('a finished tournament says who won and where the user finished', () => {
  const t = simToEnd(cup());
  const html = finishHTML(t);
  assert.match(html, /win the Prime Time World Cup/);
  assert.ok(statusText(t).length > 0);
  assert.match(activeHTML(t), /Semi-finals/);
  assert.equal(userFixture(t), null);
});

test('the league screen shows one table with the top four marked', () => {
  const t = newTournament({ kind: 'league', league: 'ipl', user: 'MUM', seed: 2, overs: 5 });
  const html = tablesHTML(t);
  assert.equal((html.match(/<table class="tn-table">/g) || []).length, 1);
  assert.equal((html.match(/ q"/g) || []).length, 4);
});

test('the tournament has a home card, a screen, and Space plays / Escape goes back', () => {
  assert.ok(MODE_CARDS.some((c) => c.id === 'tournament'));
  assert.equal(nextScreen('home', 'tournament'), 'tournament');
  assert.equal(nextScreen('tournament', 'back'), 'home');
  assert.equal(nextScreen('setup', 'tournament'), 'setup');
  assert.equal(menuKeyAction('tournament', ' '), 'play');
  assert.equal(menuKeyAction('tournament', 'Escape'), 'back');
});
