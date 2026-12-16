// v7.0: venue registry. Pure data plus small helpers, no game imports.
// Seventy-two fictional grounds, one per host city (the original ten, six signature backdrops in v7.6, eight more in v7.7, sixteen in v8.4, fifteen in v8.6, sixteen in v8.12, Belfast in v8.14). Adding a venue, city or skyline means adding an entry; the registry test
// (test/v70.test.js) checks that every entry is complete. v7.0 changes nothing visible: one ground is drawn, `cfg.venue`
// flows to scene setup and is logged. v7.2 builds each stadium from `stadium`, v7.4 each skyline from `skyline`,
// and v8 applies `conditions` to the physics.
//
//   stadium   shape parameters for the v7.2 generator: seating bowl, roof, towers, and a signature feature
//   skyline   a per-city list of silhouettes for v7.4: kind + count + height range (metres) + optional landmark tag;
//             `trees` (v8.14) is the kind planted behind the stands (TREE_KINDS in depth.js)
//   conditions pitch character, each 0..1 with 0.5 = neutral: pace, bounce, swing, turn (read in v8)
//   weather   which weather ids this venue may use (ids from weather.js)
//   defaultTime  'day' | 'dusk' | 'night'

import { WEATHER_IDS, TIMES } from '../weather/weather.js';
import { TREE_KINDS } from '../render/depth.js';

const ALL = ['clear', 'overcast', 'light-rain', 'fog'];
const DRY = ['clear', 'overcast'];

export const VENUES = [
  { id: 'kolkata', geo: [22.57, 88.36], city: 'Kolkata', country: 'India', name: 'Hooghly Park',
    stadium: { bowl: 'steep', capacity: 'huge', roof: 'partial', towers: 6, feature: 'tiered-concrete' },
    skyline: { style: 'southasia', towers: { kind: 'midrise', count: 22, h: [30, 90] }, landmarks: ['marble-memorial', 'cantilever-bridge'], palette: 'warm-haze', trees: 'broadleaf' },
    conditions: { pace: 0.4, bounce: 0.45, swing: 0.45, turn: 0.7 }, weather: ALL, defaultTime: 'night' },
  { id: 'london', geo: [51.51, -0.13], city: 'London', country: 'England', name: 'Meridian Ground',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'canopy', towers: 4, feature: 'pavilion' },
    skyline: { style: 'british', towers: { kind: 'glass-towers', count: 14, h: [60, 190] }, landmarks: ['clock-tower', 'river-bridge', 'dome'], palette: 'cool-grey', trees: 'broadleaf' },
    conditions: { pace: 0.55, bounce: 0.5, swing: 0.75, turn: 0.4 }, weather: ALL, defaultTime: 'day' },
  { id: 'melbourne', geo: [-37.81, 144.96], city: 'Melbourne', country: 'Australia', name: 'Yarra Oval',
    stadium: { bowl: 'bowl', capacity: 'huge', roof: 'ring', towers: 6, feature: 'big-ring' },
    skyline: { style: 'waterfront', towers: { kind: 'glass-towers', count: 18, h: [50, 220] }, landmarks: ['station-dome', 'spire'], palette: 'clear-blue', trees: 'broadleaf' },
    conditions: { pace: 0.65, bounce: 0.65, swing: 0.5, turn: 0.35 }, weather: ALL, defaultTime: 'day' },
  { id: 'sydney', geo: [-33.87, 151.21], city: 'Sydney', country: 'Australia', name: 'Harbour Green',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'sails', towers: 4, feature: 'sail-roof' },
    skyline: { style: 'waterfront', towers: { kind: 'glass-towers', count: 12, h: [50, 180] }, landmarks: ['sail-opera', 'harbour-bridge'], palette: 'sunny-blue', trees: 'broadleaf' },
    conditions: { pace: 0.55, bounce: 0.55, swing: 0.4, turn: 0.6 }, weather: DRY.concat('light-rain'), defaultTime: 'day' },
  { id: 'capetown', geo: [-33.92, 18.42], city: 'Cape Town', country: 'South Africa', name: 'Table Bay Ground',
    stadium: { bowl: 'classic', capacity: 'medium', roof: 'none', towers: 4, feature: 'mountain-backdrop' },
    skyline: { towers: { kind: 'lowrise', count: 10, h: [20, 60] }, landmarks: ['flat-mountain', 'lighthouse'], palette: 'sea-blue', trees: 'broadleaf' },
    conditions: { pace: 0.6, bounce: 0.6, swing: 0.55, turn: 0.35 }, weather: ALL, defaultTime: 'day' },
  { id: 'christchurch', geo: [-43.53, 172.64], city: 'Christchurch', country: 'New Zealand', name: 'Avon Park',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'grass-banks', rural: true },
    skyline: { towers: { kind: 'lowrise', count: 8, h: [15, 45] }, landmarks: ['chalice', 'snow-peaks'], palette: 'crisp-green', trees: 'broadleaf' },
    conditions: { pace: 0.6, bounce: 0.5, swing: 0.85, turn: 0.25 }, weather: ALL, defaultTime: 'day' },
  { id: 'barbados', geo: [13.1, -59.61], city: 'Bridgetown', country: 'Barbados', name: 'Carlisle Bay Oval',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'palm-edge' },
    skyline: { towers: { kind: 'lowrise', count: 8, h: [12, 40] }, landmarks: ['windmill', 'palms', 'harbour-masts'], palette: 'tropical', trees: 'palm' },
    conditions: { pace: 0.8, bounce: 0.85, swing: 0.4, turn: 0.3 }, weather: ALL, defaultTime: 'day' },
  { id: 'mumbai', geo: [19.08, 72.88], city: 'Mumbai', country: 'India', name: 'Marine Drive Ground',
    stadium: { bowl: 'steep', capacity: 'huge', roof: 'partial', towers: 6, feature: 'seafront-curve' },
    skyline: { style: 'southasia', towers: { kind: 'highrise', count: 30, h: [60, 240] }, landmarks: ['gateway-arch', 'sea-link'], palette: 'warm-haze', trees: 'none' },
    conditions: { pace: 0.45, bounce: 0.5, swing: 0.45, turn: 0.7 }, weather: ALL, defaultTime: 'night' },
  { id: 'manchester', geo: [53.48, -2.24], city: 'Manchester', country: 'England', name: 'Canalside Fields',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'canopy', towers: 4, feature: 'red-brick' },
    skyline: { style: 'british', towers: { kind: 'brick-mills', count: 14, h: [20, 110] }, landmarks: ['gothic-town-hall', 'chimneys'], palette: 'cool-grey', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.45, swing: 0.7, turn: 0.55 }, weather: ALL, defaultTime: 'dusk' },
  { id: 'colombo', geo: [6.93, 79.86], city: 'Colombo', country: 'Sri Lanka', name: 'Galle Face Oval',
    stadium: { bowl: 'bowl', capacity: 'large', roof: 'partial', towers: 6, feature: 'open-sea-side' },
    skyline: { style: 'southasia', towers: { kind: 'midrise', count: 16, h: [30, 150] }, landmarks: ['lotus-tower', 'harbour-cranes'], palette: 'tropical', trees: 'palm' },
    conditions: { pace: 0.3, bounce: 0.4, swing: 0.35, turn: 0.85 }, weather: ALL, defaultTime: 'dusk' },
  { id: 'dharamsala', geo: [32.22, 76.32], city: 'Dharamsala', country: 'India', name: 'Pine Ridge Oval',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'alpine-backdrop' },
    skyline: { towers: { kind: 'lowrise', count: 6, h: [10, 30] }, landmarks: ['snow-range', 'pine-hills'], palette: 'alpine', trees: 'pine' },
    conditions: { pace: 0.7, bounce: 0.65, swing: 0.6, turn: 0.3 }, weather: ALL, defaultTime: 'day' },
  { id: 'durham', geo: [54.78, -1.57], city: 'Durham', country: 'England', name: 'Wear Bend Ground',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'none', towers: 4, feature: 'castle-hill' },
    skyline: { towers: { kind: 'lowrise', count: 9, h: [10, 30] }, landmarks: ['norman-cathedral', 'castle'], palette: 'stone-grey', trees: 'broadleaf' },
    conditions: { pace: 0.55, bounce: 0.5, swing: 0.8, turn: 0.35 }, weather: ALL, defaultTime: 'dusk' },
  { id: 'galle', geo: [6.03, 80.22], city: 'Galle', country: 'Sri Lanka', name: 'Rampart Bay Ground',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'fort-rampart' },
    skyline: { towers: { kind: 'lowrise', count: 7, h: [8, 22] }, landmarks: ['lighthouse', 'fort-wall', 'stupa', 'sea-strip'], palette: 'fort-sand', trees: 'none' },
    conditions: { pace: 0.3, bounce: 0.4, swing: 0.3, turn: 0.9 }, weather: ALL, defaultTime: 'dusk' },
  { id: 'maunganui', geo: [-37.64, 176.18], city: 'Mount Maunganui', country: 'New Zealand', name: 'Mauao Beach Oval',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'volcano-beach', rural: true },
    skyline: { towers: { kind: 'lowrise', count: 5, h: [10, 28] }, landmarks: ['volcano-cone', 'sea-strip', 'palms'], palette: 'volcanic-green', trees: 'palm' },
    conditions: { pace: 0.5, bounce: 0.55, swing: 0.55, turn: 0.4 }, weather: ALL, defaultTime: 'day' },
  { id: 'adelaide', geo: [-34.93, 138.6], city: 'Adelaide', country: 'Australia', name: 'Torrens Oval',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'partial', towers: 6, feature: 'cathedral-oval' },
    skyline: { style: 'waterfront', towers: { kind: 'midrise', count: 8, h: [25, 70] }, landmarks: ['triple-spire', 'rolling-hills'], palette: 'warm-gold', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.5, swing: 0.4, turn: 0.55 }, weather: DRY.concat(['light-rain']), defaultTime: 'dusk' },
  { id: 'hobart', geo: [-42.88, 147.33], city: 'Hobart', country: 'Australia', name: 'Derwent Slopes',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'none', towers: 4, feature: 'wellington-slopes' },
    skyline: { towers: { kind: 'lowrise', count: 8, h: [10, 35] }, landmarks: ['broad-mountain', 'bridge-arch', 'harbour-masts'], palette: 'forest-mist', trees: 'broadleaf' },
    conditions: { pace: 0.6, bounce: 0.55, swing: 0.75, turn: 0.35 }, weather: ALL, defaultTime: 'day' },
  { id: 'gwadar', geo: [25.12, 62.33], city: 'Gwadar', country: 'Pakistan', name: 'Hammerhead Ridge Ground',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'desert-ridge', rural: true },
    skyline: { towers: { kind: 'lowrise', count: 5, h: [8, 20] }, landmarks: ['hammerhead', 'sea-strip'], palette: 'desert-sand', trees: 'none' },
    conditions: { pace: 0.4, bounce: 0.45, swing: 0.2, turn: 0.65 }, weather: DRY, defaultTime: 'dusk' },
  { id: 'sylhet', geo: [24.9, 91.87], city: 'Sylhet', country: 'Bangladesh', name: 'Tea Terrace Ground',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'none', towers: 4, feature: 'tea-hills' },
    skyline: { towers: { kind: 'lowrise', count: 6, h: [8, 24] }, landmarks: ['iron-truss-bridge', 'tea-terraces', 'palms'], palette: 'tea-green', trees: 'palm' },
    conditions: { pace: 0.4, bounce: 0.4, swing: 0.5, turn: 0.7 }, weather: ALL, defaultTime: 'day' },
  { id: 'malahide', geo: [53.45, -6.15], city: 'Malahide', country: 'Ireland', name: 'Hedgerow Green',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'village-green', rural: true },
    skyline: { towers: { kind: 'lowrise', count: 4, h: [6, 16] }, landmarks: ['round-tower-castle', 'patchwork-fields'], palette: 'emerald-grey', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.45, swing: 0.85, turn: 0.35 }, weather: ALL, defaultTime: 'dusk' },
  { id: 'belfast', geo: [54.6, -5.93], city: 'Belfast', country: 'Northern Ireland', name: 'Cave Hill Green',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'village-green', rural: true },
    skyline: { towers: { kind: 'lowrise', count: 7, h: [10, 30] }, landmarks: ['gantry-cranes', 'rolling-hills'], palette: 'emerald-grey', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.45, swing: 0.85, turn: 0.3 }, weather: ALL, defaultTime: 'day' },
  { id: 'queenstown', geo: [-45.03, 168.66], city: 'Queenstown', country: 'New Zealand', name: 'Remarkable Lake Oval',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'lake-alps', rural: true },
    skyline: { towers: { kind: 'lowrise', count: 5, h: [8, 22] }, landmarks: ['jagged-alps', 'lake-strip'], palette: 'glacial-blue', trees: 'pine' },
    conditions: { pace: 0.6, bounce: 0.55, swing: 0.7, turn: 0.3 }, weather: ALL, defaultTime: 'day' },
  { id: 'bulawayo', geo: [-20.15, 28.58], city: 'Bulawayo', country: 'Zimbabwe', name: 'Jacaranda Pavilion Ground',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'tree-lined', rural: true },
    skyline: { towers: { kind: 'lowrise', count: 5, h: [8, 20] }, landmarks: ['city-hall-clock', 'tree-line'], palette: 'savanna', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.5, swing: 0.4, turn: 0.55 }, weather: DRY.concat('light-rain'), defaultTime: 'day' },
  { id: 'stlucia', geo: [14.08, -60.95], city: 'Gros Islet', country: 'Saint Lucia', name: 'Twin Spires Oval',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'pitons-bay' },
    skyline: { towers: { kind: 'lowrise', count: 5, h: [8, 22] }, landmarks: ['twin-pitons', 'sea-strip', 'palms'], palette: 'tropical', trees: 'palm' },
    conditions: { pace: 0.6, bounce: 0.6, swing: 0.45, turn: 0.4 }, weather: ALL, defaultTime: 'day' },
  { id: 'stvincent', geo: [13.16, -61.22], city: 'Kingstown', country: 'Saint Vincent', name: 'Soufriere Slopes Ground',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'volcano-hillside' },
    skyline: { towers: { kind: 'lowrise', count: 6, h: [8, 22] }, landmarks: ['soufriere', 'sea-strip', 'palms'], palette: 'volcanic-green', trees: 'palm' },
    conditions: { pace: 0.55, bounce: 0.6, swing: 0.4, turn: 0.45 }, weather: ALL, defaultTime: 'day' },
  { id: 'dubai', geo: [25.2, 55.27], city: 'Dubai', country: 'UAE', name: 'Dune Crescent Stadium',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'partial', towers: 6, feature: 'desert-ring' },
    skyline: { style: 'glass', towers: { kind: 'highrise', count: 22, h: [60, 200] }, landmarks: ['needle-tower', 'desert-dunes', 'sail-hotel'], palette: 'desert-glass', trees: 'none' },
    conditions: { pace: 0.45, bounce: 0.5, swing: 0.25, turn: 0.6 }, weather: DRY, defaultTime: 'night' },
  // v8.4: sixteen more grounds (Africa, Asia, Europe, Oceania, the Caribbean)
  { id: 'johannesburg', geo: [-26.2, 28.04], city: 'Johannesburg', country: 'South Africa', name: 'Goldfields Park',
    stadium: { bowl: 'bowl', capacity: 'large', roof: 'partial', towers: 6, feature: 'highveld-bowl' },
    skyline: { style: 'glass', towers: { kind: 'highrise', count: 18, h: [50, 200] }, landmarks: ['telecom-tower', 'rolling-hills'], palette: 'savanna', trees: 'broadleaf' },
    conditions: { pace: 0.75, bounce: 0.75, swing: 0.45, turn: 0.25 }, weather: ALL, defaultTime: 'day' },
  { id: 'centurion', geo: [-25.86, 28.19], city: 'Centurion', country: 'South Africa', name: 'Bushveld Oval',
    stadium: { bowl: 'classic', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'bushveld-banks' },
    skyline: { towers: { kind: 'lowrise', count: 6, h: [10, 30] }, landmarks: ['granite-cube', 'rolling-hills', 'tree-line'], palette: 'savanna', trees: 'broadleaf' },
    conditions: { pace: 0.8, bounce: 0.8, swing: 0.5, turn: 0.2 }, weather: ALL, defaultTime: 'day' },
  { id: 'durban', geo: [-29.86, 31.02], city: 'Durban', country: 'South Africa', name: 'Indian Ocean Arch',
    stadium: { bowl: 'bowl', capacity: 'large', roof: 'ring', towers: 4, feature: 'arch-stadium' },
    skyline: { style: 'waterfront', towers: { kind: 'midrise', count: 14, h: [30, 120] }, landmarks: ['sky-arch', 'sea-strip', 'palms'], palette: 'sea-blue', trees: 'palm' },
    conditions: { pace: 0.6, bounce: 0.65, swing: 0.55, turn: 0.4 }, weather: ALL, defaultTime: 'day' },
  { id: 'lahore', geo: [31.55, 74.34], city: 'Lahore', country: 'Pakistan', name: 'Mughal Gate Stadium',
    stadium: { bowl: 'classic', capacity: 'huge', roof: 'partial', towers: 6, feature: 'mughal-arches' },
    skyline: { style: 'oldcity', towers: { kind: 'midrise', count: 14, h: [20, 80] }, landmarks: ['red-mosque', 'fort-wall'], palette: 'fort-sand', trees: 'broadleaf' },
    conditions: { pace: 0.45, bounce: 0.45, swing: 0.3, turn: 0.6 }, weather: ALL, defaultTime: 'dusk' },
  { id: 'karachi', geo: [24.86, 67.01], city: 'Karachi', country: 'Pakistan', name: 'Clifton Floodlight Ground',
    stadium: { bowl: 'bowl', capacity: 'huge', roof: 'partial', towers: 6, feature: 'floodlit-bowl' },
    skyline: { style: 'southasia', towers: { kind: 'highrise', count: 20, h: [40, 160] }, landmarks: ['marble-mausoleum', 'sea-strip', 'palms'], palette: 'warm-haze', trees: 'palm' },
    conditions: { pace: 0.45, bounce: 0.5, swing: 0.4, turn: 0.55 }, weather: DRY, defaultTime: 'night' },
  { id: 'ahmedabad', geo: [23.02, 72.57], city: 'Ahmedabad', country: 'India', name: 'Sabarmati Grand Stadium',
    stadium: { bowl: 'steep', capacity: 'huge', roof: 'ring', towers: 6, feature: 'mega-bowl' },
    skyline: { style: 'southasia', towers: { kind: 'midrise', count: 16, h: [25, 90] }, landmarks: ['river-footbridge'], palette: 'warm-gold', trees: 'broadleaf' },
    conditions: { pace: 0.4, bounce: 0.45, swing: 0.3, turn: 0.7 }, weather: DRY, defaultTime: 'night' },
  { id: 'chennai', geo: [13.08, 80.27], city: 'Chennai', country: 'India', name: 'Marina Spin Oval',
    stadium: { bowl: 'steep', capacity: 'large', roof: 'partial', towers: 6, feature: 'coromandel-stands' },
    skyline: { style: 'southasia', towers: { kind: 'midrise', count: 14, h: [20, 80] }, landmarks: ['gopuram', 'lighthouse', 'sea-strip', 'palms'], palette: 'tropical', trees: 'palm' },
    conditions: { pace: 0.3, bounce: 0.4, swing: 0.3, turn: 0.85 }, weather: ALL, defaultTime: 'dusk' },
  { id: 'bangalore', geo: [12.97, 77.59], city: 'Bangalore', country: 'India', name: 'Garden City Ground',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'partial', towers: 4, feature: 'garden-stands' },
    skyline: { style: 'southasia', towers: { kind: 'glass-towers', count: 14, h: [40, 140] }, landmarks: ['granite-assembly', 'tree-line'], palette: 'crisp-green', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.55, swing: 0.35, turn: 0.5 }, weather: ALL, defaultTime: 'night' },
  { id: 'perth', geo: [-31.95, 115.86], city: 'Perth', country: 'Australia', name: 'Swan River Stadium',
    stadium: { bowl: 'bowl', capacity: 'huge', roof: 'ring', towers: 6, feature: 'swan-river' },
    skyline: { style: 'waterfront', towers: { kind: 'glass-towers', count: 12, h: [40, 160] }, landmarks: ['bell-spire', 'river-bridge'], palette: 'clear-blue', trees: 'broadleaf' },
    conditions: { pace: 0.85, bounce: 0.9, swing: 0.4, turn: 0.2 }, weather: DRY, defaultTime: 'day' },
  { id: 'brisbane', geo: [-27.47, 153.03], city: 'Brisbane', country: 'Australia', name: 'Story Bend Oval',
    stadium: { bowl: 'steep', capacity: 'large', roof: 'partial', towers: 4, feature: 'river-bend' },
    skyline: { style: 'waterfront', towers: { kind: 'glass-towers', count: 12, h: [40, 150] }, landmarks: ['steel-story-bridge', 'palms'], palette: 'sunny-blue', trees: 'palm' },
    conditions: { pace: 0.75, bounce: 0.8, swing: 0.55, turn: 0.3 }, weather: ALL, defaultTime: 'day' },
  { id: 'leeds', geo: [53.8, -1.55], city: 'Leeds', country: 'England', name: 'Headland Road Ground',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'canopy', towers: 4, feature: 'terraced-stands' },
    skyline: { style: 'british', towers: { kind: 'brick-mills', count: 12, h: [18, 90] }, landmarks: ['columned-town-hall', 'chimneys'], palette: 'cool-grey', trees: 'broadleaf' },
    conditions: { pace: 0.55, bounce: 0.5, swing: 0.85, turn: 0.35 }, weather: ALL, defaultTime: 'day' },
  { id: 'birmingham', geo: [52.49, -1.89], city: 'Birmingham', country: 'England', name: 'Edgewater Park',
    stadium: { bowl: 'bowl', capacity: 'large', roof: 'partial', towers: 4, feature: 'hospitality-ring' },
    skyline: { style: 'british', towers: { kind: 'midrise', count: 14, h: [25, 110] }, landmarks: ['round-tower-clock', 'clock-tower'], palette: 'stone-grey', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.5, swing: 0.6, turn: 0.45 }, weather: ALL, defaultTime: 'dusk' },
  { id: 'nottingham', geo: [52.95, -1.15], city: 'Nottingham', country: 'England', name: 'Trentside Ground',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'canopy', towers: 4, feature: 'riverside-pavilion' },
    skyline: { style: 'british', towers: { kind: 'lowrise', count: 9, h: [12, 40] }, landmarks: ['domed-council', 'tree-line'], palette: 'stone-grey', trees: 'broadleaf' },
    conditions: { pace: 0.55, bounce: 0.5, swing: 0.7, turn: 0.35 }, weather: ALL, defaultTime: 'day' },
  { id: 'canberra', geo: [-35.28, 149.13], city: 'Canberra', country: 'Australia', name: 'Lakeside Gum Oval',
    stadium: { bowl: 'classic', capacity: 'medium', roof: 'partial', towers: 4, feature: 'garden-stands' },
    skyline: { towers: { kind: 'lowrise', count: 8, h: [12, 40] }, landmarks: ['flag-hill', 'broad-mountain', 'lake-strip', 'tree-line'], palette: 'forest-mist', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.5, swing: 0.45, turn: 0.55 }, weather: ALL, defaultTime: 'day' },
  { id: 'darwin', geo: [-12.46, 130.84], city: 'Darwin', country: 'Australia', name: 'Frangipani Bay Oval',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'palm-edge' },
    skyline: { towers: { kind: 'lowrise', count: 7, h: [10, 35] }, landmarks: ['tiered-parliament', 'sea-strip', 'palms'], palette: 'tropical', trees: 'palm' },
    conditions: { pace: 0.45, bounce: 0.45, swing: 0.6, turn: 0.6 }, weather: DRY.concat('light-rain'), defaultTime: 'night' },
  { id: 'southampton', geo: [50.9, -1.4], city: 'Southampton', country: 'England', name: 'Solent Park',
    stadium: { bowl: 'classic', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'harbour-stands' },
    skyline: { towers: { kind: 'midrise', count: 10, h: [18, 60] }, landmarks: ['town-gate', 'harbour-cranes', 'harbour-masts', 'sea-strip'], palette: 'sea-blue', trees: 'broadleaf' },
    conditions: { pace: 0.55, bounce: 0.5, swing: 0.7, turn: 0.4 }, weather: ALL, defaultTime: 'day' },
  { id: 'bristol', geo: [51.45, -2.59], city: 'Bristol', country: 'England', name: 'Floating Harbour Ground',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'riverside-pavilion' },
    skyline: { towers: { kind: 'lowrise', count: 10, h: [12, 36] }, landmarks: ['gorge-bridge', 'rolling-hills'], palette: 'stone-grey', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.5, swing: 0.75, turn: 0.35 }, weather: ALL, defaultTime: 'day' },
  { id: 'multan', geo: [30.2, 71.47], city: 'Multan', country: 'Pakistan', name: 'Blue Tile Ground',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'partial', towers: 4, feature: 'terraced-stands' },
    skyline: { style: 'oldcity', towers: { kind: 'lowrise', count: 9, h: [10, 32] }, landmarks: ['blue-tile-tomb', 'fort-wall', 'palms'], palette: 'desert-sand', trees: 'palm' },
    conditions: { pace: 0.45, bounce: 0.45, swing: 0.3, turn: 0.7 }, weather: DRY.concat('fog'), defaultTime: 'day' },
  { id: 'portelizabeth', geo: [-33.96, 25.6], city: 'Port Elizabeth', country: 'South Africa', name: 'Algoa Breeze Park',
    stadium: { bowl: 'classic', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'harbour-stands' },
    skyline: { towers: { kind: 'lowrise', count: 8, h: [10, 40] }, landmarks: ['pyramid-lighthouse', 'sea-strip', 'harbour-cranes'], palette: 'sea-blue', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.5, swing: 0.7, turn: 0.45 }, weather: ALL, defaultTime: 'day' },
  { id: 'toronto', geo: [43.65, -79.38], city: 'Toronto', country: 'Canada', name: 'Lakeshore Maple Park',
    stadium: { bowl: 'bowl', capacity: 'medium', roof: 'partial', towers: 4, feature: 'hospitality-ring' },
    skyline: { towers: { kind: 'glass-towers', count: 16, h: [50, 190] }, landmarks: ['concrete-mast', 'lake-strip'], palette: 'clear-blue', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.45, swing: 0.65, turn: 0.45 }, weather: ALL, defaultTime: 'day' },
  { id: 'singapore', geo: [1.35, 103.82], city: 'Singapore', country: 'Singapore', name: 'Straits Garden Oval',
    stadium: { bowl: 'bowl', capacity: 'large', roof: 'canopy', towers: 6, feature: 'garden-stands' },
    skyline: { style: 'glass', towers: { kind: 'glass-towers', count: 18, h: [50, 200] }, landmarks: ['three-towers-deck', 'harbour-cranes', 'palms'], palette: 'tropical', trees: 'palm' },
    conditions: { pace: 0.4, bounce: 0.45, swing: 0.5, turn: 0.65 }, weather: DRY.concat('light-rain'), defaultTime: 'night' },
  { id: 'hongkong', geo: [22.32, 114.17], city: 'Hong Kong', country: 'Hong Kong', name: 'Jade Peak Ground',
    stadium: { bowl: 'steep', capacity: 'medium', roof: 'partial', towers: 6, feature: 'seafront-curve' },
    skyline: { towers: { kind: 'highrise', count: 30, h: [60, 240] }, landmarks: ['prism-tower', 'pine-hills', 'harbour-masts'], palette: 'emerald-grey', trees: 'none' },
    conditions: { pace: 0.45, bounce: 0.5, swing: 0.55, turn: 0.55 }, weather: ALL, defaultTime: 'night' },
  { id: 'antigua', geo: [17.12, -61.85], city: "St John's", country: 'Antigua and Barbuda', name: 'Sir Viv Bay Ground',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'palm-edge' },
    skyline: { towers: { kind: 'lowrise', count: 6, h: [8, 24] }, landmarks: ['twin-mills', 'sea-strip', 'palms', 'rolling-hills'], palette: 'tropical', trees: 'palm' },
    conditions: { pace: 0.5, bounce: 0.5, swing: 0.4, turn: 0.5 }, weather: ALL, defaultTime: 'day' },
  { id: 'auckland', geo: [-36.85, 174.76], city: 'Auckland', country: 'New Zealand', name: 'Waitemata Park',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'partial', towers: 4, feature: 'harbour-stands' },
    skyline: { style: 'waterfront', towers: { kind: 'glass-towers', count: 10, h: [40, 170] }, landmarks: ['sky-needle', 'volcano-cone', 'harbour-masts'], palette: 'sea-blue', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.5, swing: 0.6, turn: 0.35 }, weather: ALL, defaultTime: 'day' },
  { id: 'dhaka', geo: [23.81, 90.41], city: 'Dhaka', country: 'Bangladesh', name: 'Buriganga Spin Bowl',
    stadium: { bowl: 'bowl', capacity: 'large', roof: 'partial', towers: 4, feature: 'delta-stands' },
    skyline: { style: 'southasia', towers: { kind: 'midrise', count: 18, h: [20, 90] }, landmarks: ['parliament-plates', 'river-bridge', 'palms'], palette: 'tropical', trees: 'palm' },
    conditions: { pace: 0.3, bounce: 0.4, swing: 0.3, turn: 0.85 }, weather: ALL, defaultTime: 'day' },
  { id: 'bloemfontein', geo: [-29.12, 26.21], city: 'Bloemfontein', country: 'South Africa', name: 'Mangaung Oval',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'highveld-bowl', rural: true },
    skyline: { towers: { kind: 'lowrise', count: 6, h: [8, 26] }, landmarks: ['white-horse-hill', 'broad-mountain', 'tree-line'], palette: 'savanna', trees: 'broadleaf' },
    conditions: { pace: 0.6, bounce: 0.6, swing: 0.4, turn: 0.4 }, weather: DRY.concat('light-rain'), defaultTime: 'day' },
  { id: 'rawalpindi', geo: [33.6, 73.05], city: 'Rawalpindi', country: 'Pakistan', name: 'Margalla Foothill Ground',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'partial', towers: 4, feature: 'terraced-stands' },
    skyline: { style: 'southasia', towers: { kind: 'midrise', count: 12, h: [18, 70] }, landmarks: ['tent-mosque', 'pine-hills'], palette: 'warm-gold', trees: 'pine' },
    conditions: { pace: 0.65, bounce: 0.55, swing: 0.45, turn: 0.4 }, weather: DRY.concat('fog'), defaultTime: 'day' },
  { id: 'newdelhi', geo: [28.61, 77.21], city: 'New Delhi', country: 'India', name: 'Red Fort Road Ground',
    stadium: { bowl: 'steep', capacity: 'large', roof: 'partial', towers: 6, feature: 'floodlit-bowl' },
    skyline: { style: 'oldcity', towers: { kind: 'midrise', count: 16, h: [25, 100] }, landmarks: ['war-arch', 'fort-wall', 'domed-hall'], palette: 'fort-sand', trees: 'broadleaf' },
    conditions: { pace: 0.4, bounce: 0.45, swing: 0.4, turn: 0.65 }, weather: DRY.concat('fog'), defaultTime: 'night' },
  { id: 'hyderabad', geo: [17.39, 78.49], city: 'Hyderabad', country: 'India', name: 'Charminar Lakeside Stadium',
    stadium: { bowl: 'bowl', capacity: 'huge', roof: 'ring', towers: 6, feature: 'mega-bowl' },
    skyline: { style: 'oldcity', towers: { kind: 'glass-towers', count: 12, h: [30, 120] }, landmarks: ['four-minarets', 'rolling-hills'], palette: 'warm-haze', trees: 'broadleaf' },
    conditions: { pace: 0.45, bounce: 0.5, swing: 0.35, turn: 0.65 }, weather: ALL, defaultTime: 'night' },
  { id: 'napier', geo: [-39.49, 176.91], city: 'Napier', country: 'New Zealand', name: 'Hawke Bay Oval',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'grass-banks' },
    skyline: { towers: { kind: 'lowrise', count: 6, h: [8, 24] }, landmarks: ['sound-shell', 'sea-strip', 'rolling-hills'], palette: 'sea-blue', trees: 'broadleaf' },
    conditions: { pace: 0.55, bounce: 0.5, swing: 0.55, turn: 0.4 }, weather: ALL, defaultTime: 'day' },
  { id: 'dunedin', geo: [-45.87, 170.5], city: 'Dunedin', country: 'New Zealand', name: 'Otago Harbour Park',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'partial', towers: 4, feature: 'cathedral-oval' },
    skyline: { towers: { kind: 'lowrise', count: 8, h: [10, 32] }, landmarks: ['gingerbread-station', 'pine-hills'], palette: 'glacial-blue', trees: 'broadleaf' },
    conditions: { pace: 0.55, bounce: 0.45, swing: 0.75, turn: 0.3 }, weather: ALL, defaultTime: 'day' },
  { id: 'cardiff', geo: [51.48, -3.18], city: 'Cardiff', country: 'Wales', name: 'Bay Gardens Ground',
    stadium: { bowl: 'classic', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'riverside-pavilion' },
    skyline: { towers: { kind: 'midrise', count: 9, h: [15, 60] }, landmarks: ['castle-clock-tower', 'harbour-masts'], palette: 'stone-grey', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.45, swing: 0.7, turn: 0.4 }, weather: ALL, defaultTime: 'day' },
  { id: 'edinburgh', geo: [55.95, -3.19], city: 'Edinburgh', country: 'Scotland', name: 'Holyrood Park Oval',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'castle-hill', rural: true },
    skyline: { towers: { kind: 'lowrise', count: 9, h: [12, 40] }, landmarks: ['crag-castle'], palette: 'stone-grey', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.45, swing: 0.8, turn: 0.35 }, weather: ALL, defaultTime: 'day' },
  { id: 'harare', geo: [-17.83, 31.05], city: 'Harare', country: 'Zimbabwe', name: 'Msasa Park Oval',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'tree-lined' },
    skyline: { towers: { kind: 'lowrise', count: 7, h: [10, 34] }, landmarks: ['bank-tower', 'tree-line'], palette: 'savanna', trees: 'broadleaf' },
    conditions: { pace: 0.55, bounce: 0.5, swing: 0.45, turn: 0.45 }, weather: DRY.concat('light-rain'), defaultTime: 'day' },
  { id: 'glasgow', geo: [55.86, -4.25], city: 'Glasgow', country: 'Scotland', name: 'Clydeside Ground',
    stadium: { bowl: 'classic', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'red-brick' },
    skyline: { towers: { kind: 'brick-mills', count: 10, h: [15, 70] }, landmarks: ['titan-crane', 'river-bridge', 'chimneys'], palette: 'stone-grey', trees: 'broadleaf' },
    conditions: { pace: 0.5, bounce: 0.45, swing: 0.75, turn: 0.35 }, weather: ALL, defaultTime: 'dusk' },
  { id: 'mohali', geo: [30.69, 76.73], city: 'Mohali', country: 'India', name: 'Shivalik Plains Stadium',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'partial', towers: 4, feature: 'floodlit-bowl' },
    skyline: { style: 'southasia', towers: { kind: 'midrise', count: 10, h: [20, 70] }, landmarks: ['open-hand', 'snow-peaks', 'tree-line'], palette: 'crisp-green', trees: 'broadleaf' },
    conditions: { pace: 0.65, bounce: 0.65, swing: 0.5, turn: 0.35 }, weather: DRY.concat('fog'), defaultTime: 'night' },
  { id: 'jaipur', geo: [26.91, 75.79], city: 'Jaipur', country: 'India', name: 'Pink City Oval',
    stadium: { bowl: 'bowl', capacity: 'large', roof: 'partial', towers: 4, feature: 'fort-rampart' },
    skyline: { style: 'oldcity', towers: { kind: 'lowrise', count: 12, h: [12, 45] }, landmarks: ['wind-palace', 'desert-ridge'], palette: 'fort-sand', trees: 'broadleaf' },
    conditions: { pace: 0.45, bounce: 0.5, swing: 0.3, turn: 0.7 }, weather: DRY, defaultTime: 'night' },
  { id: 'lucknow', geo: [26.85, 80.95], city: 'Lucknow', country: 'India', name: 'Gomti Riverside Stadium',
    stadium: { bowl: 'bowl', capacity: 'large', roof: 'ring', towers: 6, feature: 'mughal-arches' },
    skyline: { style: 'oldcity', towers: { kind: 'midrise', count: 12, h: [18, 70] }, landmarks: ['great-gate', 'river-bridge'], palette: 'warm-gold', trees: 'broadleaf' },
    conditions: { pace: 0.4, bounce: 0.45, swing: 0.35, turn: 0.75 }, weather: DRY.concat('fog'), defaultTime: 'night' },
  { id: 'guyana', geo: [6.8, -58.16], city: 'Georgetown', country: 'Guyana', name: 'Demerara Riverside Ground',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'palm-edge' },
    skyline: { towers: { kind: 'lowrise', count: 6, h: [8, 26] }, landmarks: ['iron-market', 'palms', 'river-bridge', 'sea-strip'], palette: 'tropical', trees: 'palm' },
    conditions: { pace: 0.45, bounce: 0.45, swing: 0.4, turn: 0.65 }, weather: ALL, defaultTime: 'day' },
  { id: 'chittagong', geo: [22.36, 91.78], city: 'Chittagong', country: 'Bangladesh', name: 'Karnaphuli Hills Stadium',
    stadium: { bowl: 'bowl', capacity: 'medium', roof: 'partial', towers: 4, feature: 'tea-hills' },
    skyline: { towers: { kind: 'midrise', count: 10, h: [15, 60] }, landmarks: ['hill-court', 'rolling-hills', 'harbour-cranes'], palette: 'tea-green', trees: 'palm' },
    conditions: { pace: 0.35, bounce: 0.4, swing: 0.35, turn: 0.8 }, weather: ALL, defaultTime: 'day' },
  // v8.12: home grounds for the Caribbean, South African and New Zealand franchises
  { id: 'portofspain', geo: [10.65, -61.51], city: 'Port of Spain', country: 'Trinidad and Tobago', name: 'Savannah Steelpan Oval',
    stadium: { bowl: 'classic', capacity: 'large', roof: 'canopy', towers: 4, feature: 'tree-lined' },
    skyline: { style: 'waterfront', towers: { kind: 'lowrise', count: 9, h: [10, 36] }, landmarks: ['college-clock', 'pine-hills', 'palms'], palette: 'tropical', trees: 'palm' },
    conditions: { pace: 0.45, bounce: 0.5, swing: 0.4, turn: 0.7 }, weather: ALL, defaultTime: 'night' },
  { id: 'kingston', geo: [17.97, -76.79], city: 'Kingston', country: 'Jamaica', name: 'Blue Mountain Park',
    stadium: { bowl: 'classic', capacity: 'medium', roof: 'partial', towers: 4, feature: 'terraced-stands' },
    skyline: { towers: { kind: 'lowrise', count: 8, h: [10, 32] }, landmarks: ['georgian-mansion', 'broad-mountain', 'palms', 'harbour-cranes'], palette: 'volcanic-green', trees: 'palm' },
    conditions: { pace: 0.8, bounce: 0.8, swing: 0.4, turn: 0.3 }, weather: ALL, defaultTime: 'day' },
  { id: 'basseterre', geo: [17.3, -62.72], city: 'Basseterre', country: 'Saint Kitts and Nevis', name: 'Brimstone Hill Ground',
    stadium: { bowl: 'low', capacity: 'small', roof: 'canopy', towers: 4, feature: 'palm-edge' },
    skyline: { towers: { kind: 'lowrise', count: 5, h: [7, 20] }, landmarks: ['circus-clock', 'volcano-cone', 'sea-strip', 'palms'], palette: 'volcanic-green', trees: 'palm' },
    conditions: { pace: 0.55, bounce: 0.55, swing: 0.45, turn: 0.45 }, weather: ALL, defaultTime: 'day' },
  { id: 'paarl', geo: [-33.73, 18.96], city: 'Paarl', country: 'South Africa', name: 'Winelands Oval',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'grass-banks', rural: true },
    skyline: { towers: { kind: 'lowrise', count: 5, h: [7, 20] }, landmarks: ['language-spires', 'paarl-rock', 'tree-line'], palette: 'savanna', trees: 'broadleaf' },
    conditions: { pace: 0.45, bounce: 0.45, swing: 0.35, turn: 0.6 }, weather: DRY, defaultTime: 'day' },
  { id: 'eastlondon', geo: [-33.02, 27.91], city: 'East London', country: 'South Africa', name: 'Nahoon Reef Oval',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'canopy', towers: 4, feature: 'harbour-stands' },
    skyline: { towers: { kind: 'lowrise', count: 7, h: [10, 30] }, landmarks: ['oxblood-city-hall', 'sea-strip', 'lighthouse', 'tree-line'], palette: 'sea-blue', trees: 'broadleaf' },
    conditions: { pace: 0.55, bounce: 0.55, swing: 0.65, turn: 0.4 }, weather: ALL, defaultTime: 'day' },
  { id: 'wellington', geo: [-41.29, 174.78], city: 'Wellington', country: 'New Zealand', name: 'Windy Harbour Oval',
    stadium: { bowl: 'low', capacity: 'medium', roof: 'partial', towers: 4, feature: 'harbour-stands' },
    skyline: { towers: { kind: 'midrise', count: 12, h: [18, 80] }, landmarks: ['beehive', 'cable-car-mast', 'pine-hills', 'harbour-masts', 'sea-strip'], palette: 'sea-blue', trees: 'pine' },
    conditions: { pace: 0.55, bounce: 0.5, swing: 0.8, turn: 0.3 }, weather: ALL, defaultTime: 'day' },
  { id: 'hamilton', geo: [-37.79, 175.28], city: 'Hamilton', country: 'New Zealand', name: 'Waikato Willows',
    stadium: { bowl: 'low', capacity: 'small', roof: 'none', towers: 4, feature: 'grass-banks', rural: true },
    skyline: { towers: { kind: 'lowrise', count: 7, h: [8, 28] }, landmarks: ['arch-river-bridge', 'tree-line', 'rolling-hills'], palette: 'crisp-green', trees: 'broadleaf' },
    conditions: { pace: 0.6, bounce: 0.55, swing: 0.6, turn: 0.35 }, weather: ALL, defaultTime: 'day' },
];

// v8.4: the continent a country sits in (the picker groups by it) and the order the groups are listed in.
export const CONTINENT_ORDER = ['Asia', 'Africa', 'Europe', 'Oceania', 'North America'];
export const CONTINENT_NOTE = {}; // a longer heading for a continent, when one is wanted
const COUNTRY_CONTINENT = {
  India: 'Asia', Pakistan: 'Asia', 'Sri Lanka': 'Asia', Bangladesh: 'Asia', UAE: 'Asia', Singapore: 'Asia', 'Hong Kong': 'Asia',
  'South Africa': 'Africa', Zimbabwe: 'Africa',
  England: 'Europe', Ireland: 'Europe', Wales: 'Europe', Scotland: 'Europe', 'Northern Ireland': 'Europe',
  Australia: 'Oceania', 'New Zealand': 'Oceania',
  Canada: 'North America', Barbados: 'North America', Jamaica: 'North America', 'Trinidad and Tobago': 'North America', 'Saint Kitts and Nevis': 'North America', Guyana: 'North America', 'Saint Lucia': 'North America', 'Saint Vincent': 'North America', 'Antigua and Barbuda': 'North America',
};
export const continentOf = (v) => (v && COUNTRY_CONTINENT[v.country]) || 'Asia';

/** Venues grouped continent > country > city, each level sorted (continents in CONTINENT_ORDER, then A to Z). */
export function groupVenues(list = VENUES) {
  const out = [];
  for (const continent of CONTINENT_ORDER) {
    const inC = list.filter((v) => continentOf(v) === continent);
    if (!inC.length) continue;
    const countries = [...new Set(inC.map((v) => v.country))].sort((a, b) => a.localeCompare(b))
      .map((country) => ({ country, venues: inC.filter((v) => v.country === country).sort((a, b) => a.city.localeCompare(b.city)) }));
    out.push({ continent, label: CONTINENT_NOTE[continent] || continent, countries });
  }
  return out;
}

export const VENUE_IDS = VENUES.map((v) => v.id);
export const venueById = (id) => VENUES.find((v) => v.id === id) || null;
/** The ground used in v7.0 (the existing stadium): the first entry. Cities are chosen for real from v7.2. */
export const DEFAULT_VENUE = 'london';
export const normalizeVenue = (id) => (id === 'random' || VENUE_IDS.includes(id) ? id : DEFAULT_VENUE);

/** Resolve 'random' (or anything unknown) to a concrete venue id using the supplied random source. */
export function resolveVenue(id, rnd = Math.random) {
  if (VENUE_IDS.includes(id)) return id;
  return VENUES[Math.min(VENUES.length - 1, Math.floor(rnd() * VENUES.length))].id;
}

/** Problems with one entry (empty list = valid). Used by the registry test and available to tools. */
export function validateVenue(v) {
  const bad = [];
  const need = (cond, msg) => { if (!cond) bad.push(msg); };
  need(v && typeof v.id === 'string' && /^[a-z]+$/.test(v.id), 'id must be lowercase letters');
  if (!v) return bad;
  for (const f of ['city', 'country', 'name']) need(typeof v[f] === 'string' && v[f].length > 1, `${f} missing`);
  need(v.stadium && ['steep', 'classic', 'bowl', 'low'].includes(v.stadium.bowl), 'stadium.bowl invalid');
  need(v.stadium && ['small', 'medium', 'large', 'huge'].includes(v.stadium.capacity), 'stadium.capacity invalid');
  need(v.stadium && ['none', 'canopy', 'partial', 'ring', 'sails'].includes(v.stadium.roof), 'stadium.roof invalid');
  need(v.stadium && [4, 6].includes(v.stadium.towers), 'stadium.towers must be 4 or 6');
  need(v.stadium && typeof v.stadium.feature === 'string', 'stadium.feature missing');
  const t = v.skyline && v.skyline.towers;
  need(t && typeof t.kind === 'string' && t.count > 0 && Array.isArray(t.h) && t.h.length === 2 && t.h[0] > 0 && t.h[1] >= t.h[0], 'skyline.towers invalid');
  need(v.skyline && Array.isArray(v.skyline.landmarks) && v.skyline.landmarks.length > 0, 'skyline.landmarks missing');
  need(v.skyline && typeof v.skyline.palette === 'string', 'skyline.palette missing');
  need(v.skyline && TREE_KINDS.includes(v.skyline.trees), 'skyline.trees invalid');
  for (const k of ['pace', 'bounce', 'swing', 'turn']) need(v.conditions && v.conditions[k] >= 0 && v.conditions[k] <= 1, `conditions.${k} must be 0..1`);
  need(Array.isArray(v.weather) && v.weather.length > 0 && v.weather.every((w) => WEATHER_IDS.includes(w)) && v.weather.includes('clear'), 'weather must be valid ids and include clear');
  need(Array.isArray(v.geo) && v.geo.length === 2 && Math.abs(v.geo[0]) <= 90 && Math.abs(v.geo[1]) <= 180, 'geo must be [lat, lon]');
  need(typeof COUNTRY_CONTINENT[v.country] === 'string', 'country has no continent');
  need(TIMES.includes(v.defaultTime), 'defaultTime invalid');
  return bad;
}
