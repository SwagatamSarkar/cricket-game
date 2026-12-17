import test from 'node:test';
import assert from 'node:assert/strict';
import { flagSvg } from '../src/players/teams.js';
test('flagSvg never calls a prototype method for an odd id', () => {
  for (const id of ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'nope', '']) assert.match(flagSvg(id), /<svg/, id);
  assert.match(flagSvg('IND'), /<svg/);
});
