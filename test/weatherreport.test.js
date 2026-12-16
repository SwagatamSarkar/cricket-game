import test from 'node:test';
import assert from 'node:assert/strict';
import { weatherReport, temperatureOf, tossAdvice } from '../src/weather/weatherreport.js';
import { VENUES } from '../src/stadium/venues.js';
import { WEATHER_IDS, TIMES } from '../src/weather/weather.js';

test('a report exists for every ground, weather and time, with finite values', () => {
  for (const v of VENUES) for (const w of WEATHER_IDS) for (const t of TIMES) {
    const r = weatherReport({ venueId: v.id, weatherId: w, time: t });
    assert.ok(r.title && r.pitch && r.forecast && r.toss.line, `${v.id} ${w} ${t}`);
    assert.equal(r.rows.length, 5);
    for (const [, val] of r.rows) assert.ok(!/NaN|undefined/.test(val), `${v.id} ${w} ${t} ${val}`);
    assert.ok(['bowl', 'bat', 'either'].includes(r.toss.favours));
  }
});

test('the report is deterministic and does not depend on call order', () => {
  const a = weatherReport({ venueId: 'london', weatherId: 'overcast', time: 'day' });
  weatherReport({ venueId: 'kolkata', weatherId: 'clear', time: 'night' });
  assert.deepEqual(a, weatherReport({ venueId: 'london', weatherId: 'overcast', time: 'day' }));
});

test('temperature follows latitude, time of day and weather', () => {
  const london = VENUES.find((v) => v.id === 'london'), kolkata = VENUES.find((v) => v.id === 'kolkata');
  assert.ok(temperatureOf(kolkata, 'clear', 'day', 0) > temperatureOf(london, 'clear', 'day', 0));
  assert.ok(temperatureOf(london, 'clear', 'night', 0) < temperatureOf(london, 'clear', 'day', 0));
  assert.ok(temperatureOf(london, 'light-rain', 'day', 0) < temperatureOf(london, 'clear', 'day', 0));
});

test('toss advice: movement favours bowling, a turning pitch favours batting, a balanced one either', () => {
  assert.equal(tossAdvice({ swing: 1.12, seam: 1.05, turn: 1, bounce: 1, pace: 1 }, 'clear').favours, 'bowl');
  assert.equal(tossAdvice({ swing: 1, seam: 1, turn: 1.15, bounce: 1, pace: 1 }, 'clear').favours, 'bat');
  assert.equal(tossAdvice({ swing: 1, seam: 1, turn: 1, bounce: 1, pace: 1 }, 'clear').favours, 'either');
  assert.equal(tossAdvice({ swing: 1, seam: 1, turn: 1, bounce: 1, pace: 1 }, 'fog').favours, 'bowl');
});
