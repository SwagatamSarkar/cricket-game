import test from 'node:test';
import assert from 'node:assert/strict';
import { dual, pick, KEY_WORDS } from '../src/core/hints.js';
import { TUTORIAL } from '../src/modes/tutorial.js';

const parts = (html) => { const m = /<span class="kb">([\s\S]*)<\/span><span class="ph">([\s\S]*)<\/span>/.exec(html); return m ? { kb: m[1], ph: m[2] } : null; };

test('dual holds both wordings; pick chooses one', () => {
  assert.deepEqual(parts(dual('Press Space', 'Tap')), { kb: 'Press Space', ph: 'Tap' });
  assert.equal(pick(true, 'a', 'b'), 'b');
  assert.equal(pick(false, 'a', 'b'), 'a');
});

test('tutorial cards that name keys have phone wording with no key names', () => {
  let dualCount = 0;
  for (const role of Object.values(TUTORIAL)) for (const st of role) {
    const p = parts(st.body);
    if (p) { dualCount++; assert.ok(!KEY_WORDS.test(p.ph), `phone text names a key: ${p.ph}`); }
    else assert.ok(!st.body.includes('<kbd>'), `a card with keys has no phone text: ${st.title}`);
  }
  assert.ok(dualCount >= 8);
});
