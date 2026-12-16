// v8.28, pure: the TV-style cards of the intro. A team line-up (the batting order of the eleven, with a tag each) and a venue flash card
// (name, place and a few small, fictional facts). No DOM, no clock, no `rand`: every number comes from a hash of the ids, so a ground
// always shows the same card. main.js draws them (fillIntro) and index.html styles them.
import { hashSeed, LANDMARK_IDS } from '../scenery/skyline.js';
import { venueTags } from '../menu/venuecard.js';
import { isLeft } from '../players/hand.js';

const frac = (id, key) => (hashSeed(id + ':' + key) % 100000) / 100000;
const between = (id, key, lo, hi) => Math.round(lo + frac(id, key) * (hi - lo));

/** What a landmark id looks like, in a few words (for the venue card). */
export const LANDMARK_NAMES = {
  'bridge-arch': 'the harbour arch', 'domed-hall': 'the domed hall', 'clock-tower': 'the clock tower', 'river-bridge': 'the river bridge', dome: 'the great dome',
  spire: 'the spire', 'arts-centre': 'the arts centre', 'sail-opera': 'the sail-roofed opera house', 'harbour-bridge': 'the harbour bridge', 'flat-mountain': 'the flat-topped mountain',
  lighthouse: 'the lighthouse', 'spired-cathedral': 'the spired cathedral', 'snow-peaks': 'the snow peaks', palms: 'the palm groves', 'harbour-masts': 'the harbour masts',
  'sea-link': 'the sea link', 'gateway-arch': 'the gateway arch', chimneys: 'the old mill chimneys', 'town-hall-tower': 'the town-hall tower', 'lotus-tower': 'the lotus tower',
  'harbour-cranes': 'the harbour cranes', 'snow-range': 'the snow range', 'pine-hills': 'the pine hills', castle: 'the castle', 'norman-cathedral': 'the old cathedral',
  'fort-wall': 'the fort wall', 'sea-strip': 'the sea', 'volcano-cone': 'the volcano', 'rolling-hills': 'the rolling hills', 'broad-mountain': 'the mountain',
  'desert-ridge': 'the desert ridge', 'tea-terraces': 'the tea terraces', 'patchwork-fields': 'the patchwork fields', 'church-spire': 'the church spire', 'jagged-alps': 'the jagged alps',
  'lake-strip': 'the lake', 'colonial-pavilion': 'the colonial pavilion', 'tree-line': 'the tree line', 'twin-pitons': 'the twin peaks', soufriere: 'the smoking volcano',
  'tall-needle': 'the tall needle tower', 'desert-dunes': 'the dunes', 'sail-hotel': 'the sail hotel', 'cantilever-bridge': 'the cantilever bridge', 'marble-memorial': 'the marble memorial',
  'gantry-cranes': 'the shipyard gantries', gopuram: 'the temple gateway', windmill: 'the old sugar mill', minarets: 'the minarets', 'cable-car-mast': 'the cable-car mast', stupa: 'the white stupa',
  'twin-mills': 'the twin sugar mills', hammerhead: 'the hammerhead headland', 'paarl-rock': 'the granite domes', 'station-dome': 'the station clock dome', 'chalice': 'the steel chalice', 'gothic-town-hall': 'the Gothic town hall', 'triple-spire': 'the three-spired cathedral', 'round-tower-castle': 'the round-towered castle', 'city-hall-clock': 'the city hall clock', 'oxblood-city-hall': 'the oxblood city hall', 'needle-tower': 'the needle tower', 'telecom-tower': 'the telecom tower', 'granite-cube': 'the hilltop monument', 'sky-arch': 'the stadium arch', 'red-mosque': 'the red sandstone mosque', 'marble-mausoleum': 'the white mausoleum', 'river-footbridge': 'the kite-canopy footbridge', 'granite-assembly': 'the granite assembly hall', 'bell-spire': 'the bell tower spire', 'steel-story-bridge': 'the steel cantilever bridge', 'columned-town-hall': 'the columned town hall', 'round-tower-clock': 'the round tower', 'domed-council': 'the domed council house', 'flag-hill': 'the parliament flag mast', 'tiered-parliament': 'the white parliament house', 'town-gate': 'the medieval town gate', 'gorge-bridge': 'the gorge suspension bridge', 'blue-tile-tomb': 'the blue-tiled tomb', 'pyramid-lighthouse': 'the pyramid and lighthouse', 'concrete-mast': 'the great tower', 'three-towers-deck': 'the three towers and sky deck', 'prism-tower': 'the prism tower', 'sky-needle': 'the sky tower', 'parliament-plates': 'the parliament building', 'white-horse-hill': 'the white horse on the hill', 'tent-mosque': 'the tent-roofed mosque', 'war-arch': 'the war memorial arch', 'four-minarets': 'the four minarets', 'sound-shell': 'the Art Deco sound shell', 'gingerbread-station': 'the old railway station', 'castle-clock-tower': 'the castle clock tower', 'crag-castle': 'the castle on the rock', 'bank-tower': 'the reserve bank tower', 'titan-crane': 'the riverside crane', 'open-hand': 'the Open Hand', 'wind-palace': 'the palace of winds', 'great-gate': 'the great gateway', 'iron-market': 'the iron market clock', 'hill-court': 'the hill court building', 'college-clock': 'the college clock tower', 'georgian-mansion': 'the Georgian great house', 'circus-clock': 'the green circus clock', 'language-spires': 'the granite needles', 'beehive': 'the round parliament wing', 'arch-river-bridge': 'the arched river bridge', 'iron-truss-bridge': 'the iron bridge and clock',
};
// The first of these a ground names is "the" landmark; the rest are scenery.
const FEATURE_ORDER = LANDMARK_IDS;

const CAPACITY = { small: [8000, 18000], medium: [18000, 34000], large: [34000, 52000], huge: [52000, 90000] };

/** The venue flash card: { name, place, facts: [string] }, three to four short lines. All figures are made up. */
export function venueFlash(venue) {
  if (!venue) return null;
  const id = venue.id;
  const [lo, hi] = CAPACITY[venue.stadium && venue.stadium.capacity] || CAPACITY.medium;
  const cap = Math.round(between(id, 'cap', lo, hi) / 500) * 500;
  const lm = ((venue.skyline && venue.skyline.landmarks) || []).filter((l) => FEATURE_ORDER.includes(l));
  const facts = [
    `Opened ${between(id, 'year', 1893, 2011)} · seats ${cap.toLocaleString('en-US')}`,
    `Pitch: ${venueTags(venue).join(' · ').toLowerCase()}`,
  ];
  if (lm.length) facts.push(`Skyline: ${LANDMARK_NAMES[lm[0]] || lm[0]}`);
  facts.push(`Highest total ${between(id, 'hi', 196, 248)}/${between(id, 'hiw', 2, 7)} · best bowling ${between(id, 'bb', 4, 6)}/${between(id, 'bbr', 9, 21)}`);
  return { name: venue.name, place: `${venue.city}, ${venue.country}`, facts };
}

const TAG = { keeper: 'WK', allrounder: 'AR', bowler: 'BOWL', bat: 'BAT' };
/** One team's line-up card: the eleven in batting order. `stars` is 1..5. */
export function lineupCard(roster, { role = '', stars = 3 } = {}) {
  const players = (roster && roster.players) || [];
  const best = players.reduce((m, p) => Math.max(m, p.bat), 0);
  return {
    role, stars: Math.max(1, Math.min(5, stars)),
    rows: players.map((p, i) => ({ n: i + 1, name: p.name, tag: TAG[p.role] || 'BAT', left: isLeft(p), star: p.bat === best })),
  };
}
