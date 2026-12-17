// v8.25: guards for the main.js split (docs/archive/v8.24-split-main.md). The rules come from the outside review of 2026-12-15:
// dependencies run one way (nothing imports main.js), only view and input files in src/game touch the page, and main.js only shrinks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const SRC = new URL('../src/', import.meta.url);
const GAME = new URL('../src/game/', import.meta.url);
const jsIn = (dir) => readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => f.replaceAll('\\', '/')); // every subfolder, as 'folder/file.js'
const code = (text) => text.split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\s\/\/.*$/, '')).join('\n'); // drop whole-line and trailing comments

test('no module imports main.js', () => {
  for (const f of jsIn(SRC)) {
    const src = readFileSync(new URL(f, SRC), 'utf8');
    assert.doesNotMatch(src, /from\s+['"](\.\.?\/)+main\.js['"]/, `${f} imports main.js`);
  }
});

// The page-touching files in src/game. v8.32 split main.js into files, so this list grew from the HUD and key handlers to the
// screen, view and setup code that came out of it. Add a file here only if it must read or write the page.
const VIEW_FILES = new Set([
  'context.js', 'hud/hud.js', 'hud/hudscore.js', 'hud/introfill.js', 'input/keys.js', 'input/touchlayer.js', 'input/padlayer.js', 'input/padnav.js', 'input/padlabels.js', 'input/padsound.js',
  'view/ground.js', 'view/layout.js', 'view/environment.js', 'view/camera.js', 'view/frame.js', 'view/replaycontrol.js',
  'flow/matchflow.js', 'flow/matchsetup.js', 'flow/practice.js', 'flow/results.js', 'flow/panels.js',
  'play/delivery.js', 'play/sim.js',
]);
test('files in src/game that are not view or input code never touch the page', () => {
  for (const f of jsIn(GAME).filter((x) => !VIEW_FILES.has(x))) {
    const body = code(readFileSync(new URL(f, GAME), 'utf8'));
    assert.doesNotMatch(body, /\b(document|window|localStorage|navigator)\b/, `${f} touches the page`);
  }
});

test('every file in VIEW_FILES exists (a rename must update the list)', () => {
  const have = new Set(jsIn(GAME));
  for (const f of VIEW_FILES) assert.ok(have.has(f), f);
});

// A ratchet, not a target: lower the ceiling whenever a release moves code out. The review's goal is under 500 lines.
const MAIN_MAX_LINES = 307; // v8.32 split main.js into src/game/ (was 4157)
test('main.js does not grow', () => {
  const n = readFileSync(new URL('main.js', SRC), 'utf8').split('\n').length;
  assert.ok(n <= MAIN_MAX_LINES, `main.js has ${n} lines, ceiling ${MAIN_MAX_LINES}`);
});
