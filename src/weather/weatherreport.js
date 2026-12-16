// v8.6: the weather report shown in the match intro. Pure and deterministic: every number comes from the ground, the weather and
// the time of day (a hash of the ground and weather ids for the small variations), never from the sim's random stream.
import { venueById } from '../stadium/venues.js';
import { WEATHER } from './weather.js';
import { conditionMuls, conditionTags } from '../ball/conditions.js';
import { groundReport } from '../menu/menuinfo.js';
import { hashOf } from '../players/looks.js';

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const SKY = { clear: 'Clear skies', overcast: 'Overcast', 'light-rain': 'Light rain', fog: 'Fog' };
const TIME_LABEL = { day: 'Day match', dusk: 'Dusk start', night: 'Night match under lights' };
const TIME_ADJ = { day: 0, dusk: -3, night: -6 };
const WEATHER_ADJ = { clear: 0, overcast: -2, 'light-rain': -4, fog: -5 };
const RAIN = { clear: 5, overcast: 25, 'light-rain': 85, fog: 10 };
const FORECAST = {
  clear: 'Dry all match. Nothing is expected to change.',
  overcast: 'Cloud stays all match. Rain is unlikely.',
  'light-rain': 'Light rain throughout: the ball skids on, spin and pace are a little slower.',
  fog: 'Fog stays low all match, so the ball is harder to pick up and swings more.',
};

/** Temperature in degrees C, from the ground's latitude, the time of day, the weather and a small per-ground variation. */
export function temperatureOf(venue, weatherId, time, h = 0) {
  const lat = venue && venue.geo ? Math.abs(venue.geo[0]) : 30;
  const base = 36 - 0.32 * lat;
  const jitter = ((h >>> 5) % 5) - 2; // -2..+2
  return Math.round(base + (TIME_ADJ[time] ?? 0) + (WEATHER_ADJ[weatherId] ?? 0) + jitter);
}

/** What the conditions favour at the toss: { favours: 'bowl' | 'bat' | 'either', line }. */
export function tossAdvice(m, weatherId) {
  const move = (m.swing - 1) + (m.seam - 1);
  if (move >= 0.1) return { favours: 'bowl', line: 'The ball will move early: bowling first looks the better choice.' };
  if (weatherId === 'light-rain' || weatherId === 'fog') return { favours: 'bowl', line: 'Damp and heavy air helps the bowlers early: bowling first is tempting.' };
  if (m.turn - 1 >= 0.1) return { favours: 'bat', line: 'A turning pitch gets harder to bat on: batting first is the safer call.' };
  if (m.bounce - 1 >= 0.1 && m.pace - 1 >= 0.05) return { favours: 'either', line: 'Pace and bounce for the quicks, but a good surface: either choice works.' };
  return { favours: 'either', line: 'A balanced day: either choice is fine.' };
}

/** The whole report: { title, rows: [[label, value]], pitch, tags, toss, forecast }. `venueId` may be unknown (a random ground is resolved before this). */
export function weatherReport({ venueId, weatherId = 'clear', time = 'day' } = {}) {
  const venue = venueById(venueId);
  const wid = WEATHER[weatherId] ? weatherId : 'clear';
  const h = hashOf(`${venueId}|${wid}`);
  const lat = venue && venue.geo ? Math.abs(venue.geo[0]) : 30;
  const temp = temperatureOf(venue, wid, time, h);
  const wind = Math.round(6 + ((h >>> 9) % 23) * (wid === 'fog' ? 0.4 : 1));
  const dir = COMPASS[(h >>> 14) % 8];
  const humidity = Math.max(30, Math.min(98, Math.round((lat < 25 ? 62 : 48) + (wid === 'clear' ? 0 : wid === 'overcast' ? 12 : wid === 'light-rain' ? 24 : 32) + (((h >>> 18) % 9) - 4))));
  const m = conditionMuls(venue, wid);
  const toss = tossAdvice(m, wid);
  const gr = groundReport(venueId, wid);
  return {
    title: venue ? `${venue.name}, ${venue.city}` : 'Today’s ground',
    sky: SKY[wid] || 'Clear skies',
    rows: [
      ['Sky', `${SKY[wid] || 'Clear skies'} · ${TIME_LABEL[time] || TIME_LABEL.day}`],
      ['Temperature', `${temp}°C`],
      ['Wind', `${wind} km/h from the ${dir}`],
      ['Humidity', `${humidity}%`],
      ['Chance of rain', `${RAIN[wid] ?? 5}%`],
    ],
    pitch: gr.line,
    tags: venue ? conditionTags(venue, wid) : [],
    toss,
    forecast: FORECAST[wid] || FORECAST.clear,
  };
}
