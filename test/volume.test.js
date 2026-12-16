import test from 'node:test';
import assert from 'node:assert/strict';
import { SoundFX, FULL_GAIN, normalizeVolume } from '../src/audio/audio.js';

test('volume: a missing or broken saved value is full volume; others are clamped', () => {
  for (const v of [undefined, null, '', 'loud', NaN]) assert.equal(normalizeVolume(v), 100);
  assert.equal(normalizeVolume('35'), 35);
  assert.equal(normalizeVolume(0), 0);
  assert.equal(normalizeVolume(-5), 0);
  assert.equal(normalizeVolume(250), 100);
});

test('volume: 100 keeps the old loudness, and changing it does not unmute', () => {
  const s = new SoundFX();
  assert.equal(s.volume, FULL_GAIN);
  s.toggleMute();
  s.setVolume(50);
  assert.equal(s.volume, FULL_GAIN / 2);
  assert.equal(s.muted, true);
});
