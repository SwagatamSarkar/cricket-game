import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esc } from '../src/core/esc.js';

test('esc escapes all five characters that matter in HTML text and attributes', () => {
  assert.equal(esc(`<a href="x" onclick='y'>&</a>`), '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
});
test('esc escapes & first, so it never double-escapes its own output of one pass', () => {
  assert.equal(esc('&lt;'), '&amp;lt;');
});
test('esc turns numbers, null and undefined into text', () => {
  assert.equal(esc(42), '42');
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
});
test('no module keeps its own copy of the helper', async () => {
  const { readFileSync } = await import('node:fs');
  for (const f of ['src/hud/chartpanel.js', 'src/game/hud/introview.js', 'src/game/hud/introfill.js', 'src/menu/tournamentview.js']) {
    const t = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.match(t, /from '[./]+\/core\/esc\.js'/, f);
    assert.doesNotMatch(t, /const esc = /, f);
  }
});
