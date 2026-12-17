// v6.4, pure: menu screens, the splash timeline and the pause rule. No DOM, no globals.
//
// Screens: splash (once per page load) -> home (mode cards) -> setup (teams, overs, difficulty, time) or
// settings (sound, crowd, landing marker, motion). Playing a match or the nets hides the menu.
// v8.22: 'leagues' (the franchise leagues) opens from home or setup and goes back to whichever it came from.
export const SCREENS = ['splash', 'home', 'setup', 'settings', 'challenges', 'series', 'tournament', 'leagues'];

// action: 'continue' (splash done), 'setup', 'settings', 'leagues', 'back', 'home'. Unknown actions change nothing.
// `from` is only used to leave 'leagues'.
export function nextScreen(screen, action, from = 'home') {
  const cur = SCREENS.includes(screen) ? screen : 'home';
  switch (action) {
    case 'continue': return cur === 'splash' ? 'home' : cur;
    case 'setup': return cur === 'home' ? 'setup' : cur;
    case 'settings': return cur === 'home' ? 'settings' : cur;
    case 'challenges': return cur === 'home' ? 'challenges' : cur;
    case 'series': return cur === 'home' ? 'series' : cur;
    case 'tournament': return cur === 'home' ? 'tournament' : cur;
    case 'leagues': return cur === 'home' || cur === 'setup' ? 'leagues' : cur;
    case 'back': if (cur === 'leagues') return from === 'setup' ? 'setup' : 'home';
      return cur === 'setup' || cur === 'settings' || cur === 'challenges' || cur === 'series' || cur === 'tournament' ? 'home' : cur;
    case 'home': return 'home';
    default: return cur;
  }
}

// What a key does on the menu: 'continue' on the splash (any key but a bare modifier), 'play' (Space or Enter on
// home and setup), 'back' (Escape or Backspace on setup and settings), otherwise null.
export function menuKeyAction(screen, key) {
  const k = String(key || '').toLowerCase();
  if (['shift', 'control', 'alt', 'meta', 'capslock', 'tab'].includes(k)) return null;
  if (screen === 'splash') return 'continue';
  if ((screen === 'home' || screen === 'setup' || screen === 'series' || screen === 'tournament') && (k === ' ' || k === 'spacebar' || k === 'enter')) return 'play';
  if ((screen === 'setup' || screen === 'settings' || screen === 'challenges' || screen === 'series' || screen === 'tournament' || screen === 'leagues') && (k === 'escape' || k === 'backspace')) return 'back';
  return null;
}

// ---------------------------------------------------------------- splash
export const SPLASH = { minShow: 1.8, maxWait: 8, titleStart: 0.25, letterGap: 0.06 };

// Where the splash is `t` seconds after it appeared. `ready` = the 3D character model has finished loading (or failed).
// progress goes 0..1: it eases toward 0.9 on its own and only completes when ready (or after maxWait), never
// before minShow. canContinue is true once progress is complete. reveal is how much of a title of `letters`
// characters has appeared (0..letters), instant when `reduced`.
export function splashModel(t, { ready = false, reduced = false, letters = 14 } = {}) {
  const time = Number.isFinite(t) && t > 0 ? t : 0;
  const done = (ready && time >= SPLASH.minShow) || time >= SPLASH.maxWait;
  const eased = 0.9 * (1 - Math.exp(-time / 0.9));
  const progress = done ? 1 : Math.min(0.9, eased);
  const reveal = reduced ? letters : Math.max(0, Math.min(letters, (time - SPLASH.titleStart) / SPLASH.letterGap));
  return { progress, canContinue: done, reveal, done };
}

// ---------------------------------------------------------------- pause
// Game states in which P pauses. Not on the menu, the toss, the cutscenes or the end-of-match screens.
export const PAUSABLE_STATES = ['pick', 'aim', 'runup', 'bowling', 'pass', 'hit', 'run', 'result'];
export const canPause = (state) => PAUSABLE_STATES.includes(state);

// The pause switch. Returns the new paused flag: you can always resume, you can only pause where canPause allows.
export const togglePause = (paused, state) => (paused ? false : canPause(state));

// ---------------------------------------------------------------- home screen text
const OVERS_LABEL = (n) => `${n} over${n === 1 ? '' : 's'}`;
export const setupSummary = ({ user = '', opp = '', overs = 5, difficulty = 'medium' } = {}, diffLabel = (d) => d) =>
  `${user} v ${opp} · ${OVERS_LABEL(overs)} · ${diffLabel(difficulty)}`;

export const MODE_CARDS = [
  { id: 'quick', title: 'Quick match', blurb: 'Play with your last setup', key: 'Space' },
  { id: 'nets-bat', title: 'Nets: batting', blurb: 'Face a ball machine you set up. No score, no wickets.' },
  { id: 'nets-bowl', title: 'Nets: bowling', blurb: 'Practise your line, length and release.' },
  { id: 'series', title: 'Series', blurb: 'Best of 3 or 5 against one team.' },
  { id: 'tournament', title: 'Tournament', blurb: 'World Cup or a T20 league: groups, then knockouts.' },
  { id: 'challenges', title: 'Challenges', blurb: 'One over, one goal. Ten to pass.' },
  { id: 'controls', title: 'Controls', blurb: 'Keys, shots and how to play', key: 'H' },
  { id: 'settings', title: 'Settings', blurb: 'Sound, crowd, graphics, motion' },
];
