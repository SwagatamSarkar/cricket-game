import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCREENS, nextScreen, menuKeyAction, SPLASH, splashModel, PAUSABLE_STATES, canPause, togglePause, setupSummary, MODE_CARDS,
} from '../src/menu/screens.js';

test('screen flow: splash to home, home to setup or settings and back', () => {
  assert.equal(nextScreen('splash', 'continue'), 'home');
  assert.equal(nextScreen('home', 'setup'), 'setup');
  assert.equal(nextScreen('home', 'settings'), 'settings');
  assert.equal(nextScreen('setup', 'back'), 'home');
  assert.equal(nextScreen('settings', 'back'), 'home');
  assert.equal(nextScreen('home', 'back'), 'home');
  assert.equal(nextScreen('splash', 'back'), 'splash');
  assert.equal(nextScreen('setup', 'settings'), 'setup');
  assert.equal(nextScreen('settings', 'home'), 'home');
  assert.equal(nextScreen('nonsense', 'continue'), 'home');
  assert.equal(nextScreen('home', 'zzz'), 'home');
  for (const s of SCREENS) for (const a of ['continue', 'setup', 'settings', 'back', 'home']) assert.ok(SCREENS.includes(nextScreen(s, a)));
});

test('menu keys: any key continues the splash, Space or Enter plays, Escape goes back', () => {
  assert.equal(menuKeyAction('splash', 'x'), 'continue');
  assert.equal(menuKeyAction('splash', ' '), 'continue');
  assert.equal(menuKeyAction('splash', 'Shift'), null);
  assert.equal(menuKeyAction('home', ' '), 'play');
  assert.equal(menuKeyAction('home', 'Enter'), 'play');
  assert.equal(menuKeyAction('setup', ' '), 'play');
  assert.equal(menuKeyAction('settings', ' '), null);
  assert.equal(menuKeyAction('settings', 'Escape'), 'back');
  assert.equal(menuKeyAction('setup', 'Backspace'), 'back');
  assert.equal(menuKeyAction('home', 'Escape'), null);
  assert.equal(menuKeyAction('home', 'm'), null);
});

test('splash: progress rises, never completes before the minimum time or before the model is ready', () => {
  let last = -1;
  for (let t = 0; t <= 12; t += 0.1) {
    const s = splashModel(t, { ready: false });
    assert.ok(s.progress >= last && s.progress <= 1);
    last = s.progress;
  }
  assert.ok(splashModel(1, { ready: true }).progress < 1, 'ready early still waits for the minimum');
  assert.equal(splashModel(1, { ready: true }).canContinue, false);
  assert.equal(splashModel(SPLASH.minShow, { ready: true }).canContinue, true);
  assert.equal(splashModel(SPLASH.minShow, { ready: true }).progress, 1);
  assert.equal(splashModel(3, { ready: false }).canContinue, false, 'waits for the model');
  assert.equal(splashModel(SPLASH.maxWait, { ready: false }).canContinue, true, 'but not forever');
});

test('splash: the title reveals letter by letter, instantly with reduced motion; bad input is safe', () => {
  assert.equal(splashModel(0, { letters: 10 }).reveal, 0);
  assert.ok(splashModel(0.6, { letters: 10 }).reveal > 0);
  assert.equal(splashModel(5, { letters: 10 }).reveal, 10);
  assert.equal(splashModel(0, { reduced: true, letters: 10 }).reveal, 10);
  for (const bad of [NaN, -3, undefined, Infinity]) {
    const s = splashModel(bad);
    assert.ok(Number.isFinite(s.progress) || bad === Infinity);
    assert.ok(s.progress >= 0 && s.progress <= 1);
  }
});

test('pause: only during play, always allowed to resume', () => {
  for (const s of PAUSABLE_STATES) assert.equal(togglePause(false, s), true, s);
  for (const s of ['menu', 'toss', 'intro', 'outro', 'finished']) { assert.equal(canPause(s), false, s); assert.equal(togglePause(false, s), false, s); }
  assert.equal(togglePause(true, 'hit'), false);
  assert.equal(togglePause(true, 'menu'), false, 'resume even if the state changed under the pause');
});

test('home screen text and cards', () => {
  assert.equal(setupSummary({ user: 'IND', opp: 'AUS', overs: 5, difficulty: 'medium' }, (d) => d[0].toUpperCase() + d.slice(1)), 'IND v AUS · 5 overs · Medium');
  assert.equal(setupSummary({ user: 'ENG', opp: 'PAK', overs: 1, difficulty: 'hard' }), 'ENG v PAK · 1 over · hard');
  const ids = MODE_CARDS.map((c) => c.id);
  assert.deepEqual(ids, ['quick', 'daily', 'nets', 'series', 'tournament', 'challenges', 'controls', 'settings']);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(MODE_CARDS.every((c) => c.title && c.blurb));
  assert.ok(MODE_CARDS.filter((c) => c.id !== 'quick').length <= 7, 'the home grid has 7 columns: more cards wrap to a second row');
});

test('the franchise leagues screen opens from home or setup and goes back where it came from', () => {
  assert.equal(nextScreen('home', 'leagues'), 'leagues');
  assert.equal(nextScreen('setup', 'leagues'), 'leagues');
  assert.equal(nextScreen('settings', 'leagues'), 'settings');
  assert.equal(nextScreen('leagues', 'back', 'home'), 'home');
  assert.equal(nextScreen('leagues', 'back', 'setup'), 'setup');
  assert.equal(menuKeyAction('leagues', 'Escape'), 'back');
  assert.equal(menuKeyAction('leagues', ' '), null);
});
