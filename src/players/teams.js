import { rand } from '../core/rng.js';
import { assignHands } from './hand.js';
// Major international sides with simplified SVG flags and procedurally generated
// *fictional* squads. Pure data/logic (no DOM) so it can be unit tested in node.
// All player names are invented combinations; any resemblance to real people is coincidental.

// ---------------------------------------------------------------- SVG helpers
function star(cx, cy, R, n = 5, fill = '#fff', stroke = 'none', sw = 0) {
  const r = n === 5 ? R * 0.382 : R * 0.45;
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const rad = i % 2 === 0 ? R : r;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)},${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
}

function unionJack(x, y, w, h) {
  return (
    `<g transform="translate(${x} ${y}) scale(${w / 60} ${h / 30})">` +
    `<rect width="60" height="30" fill="#012169"/>` +
    `<path d="M0 0L60 30M60 0L0 30" stroke="#fff" stroke-width="6"/>` +
    `<path d="M0 0L60 30M60 0L0 30" stroke="#c8102e" stroke-width="2"/>` +
    `<path d="M30 0V30M0 15H60" stroke="#fff" stroke-width="10"/>` +
    `<path d="M30 0V30M0 15H60" stroke="#c8102e" stroke-width="6"/></g>`
  );
}

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice">${body}</svg>`;

function indiaFlag() {
  let spokes = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    spokes += `<line x1="30" y1="20" x2="${(30 + Math.cos(a) * 4.6).toFixed(2)}" y2="${(20 + Math.sin(a) * 4.6).toFixed(2)}" stroke="#000080" stroke-width="0.4"/>`;
  }
  return svg(
    `<rect width="60" height="13.4" fill="#ff9933"/><rect y="13.3" width="60" height="13.4" fill="#fff"/>` +
    `<rect y="26.6" width="60" height="13.4" fill="#138808"/>` +
    `<circle cx="30" cy="20" r="4.8" fill="none" stroke="#000080" stroke-width="0.8"/>${spokes}`
  );
}

const FLAGS = {
  IND: indiaFlag,
  AUS: () =>
    svg(
      `<rect width="60" height="40" fill="#012169"/>${unionJack(0, 0, 30, 20)}` +
      star(15, 31, 5.5, 7) + star(44, 9, 2.4, 7) + star(52, 18, 2.4, 7) + star(44, 30, 2.4, 7) +
      star(37, 19, 2.4, 7) + star(46, 20, 1.2, 5)
    ),
  ENG: () =>
    svg(`<rect width="60" height="40" fill="#fff"/><rect x="25.5" width="9" height="40" fill="#ce1124"/><rect y="15.5" width="60" height="9" fill="#ce1124"/>`),
  PAK: () =>
    svg(
      `<rect width="60" height="40" fill="#01411c"/><rect width="15" height="40" fill="#fff"/>` +
      `<circle cx="38" cy="20" r="10" fill="#fff"/><circle cx="41.5" cy="18" r="8.6" fill="#01411c"/>` +
      star(45, 14, 3.4, 5)
    ),
  RSA: () =>
    svg(
      `<rect width="60" height="20" fill="#de3831"/><rect y="20" width="60" height="20" fill="#002395"/>` +
      `<path d="M0 0L24 20L0 40M24 20H60" fill="none" stroke="#fff" stroke-width="12"/>` +
      `<path d="M0 0L24 20L0 40M24 20H60" fill="none" stroke="#007a4d" stroke-width="7"/>` +
      `<polygon points="0,3 0,37 17,20" fill="#ffb612"/><polygon points="0,7 0,33 12.5,20" fill="#000"/>`
    ),
  NZL: () =>
    svg(
      `<rect width="60" height="40" fill="#012169"/>${unionJack(0, 0, 30, 20)}` +
      star(45, 8, 3, 5, '#cc142b', '#fff', 0.7) + star(38, 19, 2.8, 5, '#cc142b', '#fff', 0.7) +
      star(54, 17, 2.8, 5, '#cc142b', '#fff', 0.7) + star(45, 31, 3.4, 5, '#cc142b', '#fff', 0.7)
    ),
  SRI: () =>
    svg(
      `<rect width="60" height="40" fill="#ffbe29"/><rect x="1.6" y="1.6" width="56.8" height="36.8" fill="#8d153a"/>` +
      `<rect x="4" y="5" width="6" height="30" fill="#00534e"/><rect x="10" y="5" width="6" height="30" fill="#eb7400"/>` +
      `<circle cx="38" cy="20" r="9.5" fill="#ffbe29"/><circle cx="38" cy="20" r="6.2" fill="#8d153a"/>` +
      `<circle cx="38" cy="20" r="3.2" fill="#ffbe29"/>`
    ),
  BAN: () =>
    svg(`<rect width="60" height="40" fill="#006a4e"/><circle cx="26" cy="20" r="9" fill="#f42a41"/>`),
  WIN: () =>
    svg(
      `<rect width="60" height="40" fill="#7b0041"/><circle cx="30" cy="20" r="13" fill="#ffd100"/>` +
      `<path d="M30 33V19M30 19L21 14M30 19L39 14M30 19L23 23M30 19L37 23M30 19V10" stroke="#17703a" stroke-width="2.2" stroke-linecap="round" fill="none"/>`
    ),
  AFG: () =>
    svg(
      `<rect width="20" height="40" fill="#000"/><rect x="20" width="20" height="40" fill="#d32011"/><rect x="40" width="20" height="40" fill="#007a36"/>` +
      `<circle cx="30" cy="20" r="7" fill="none" stroke="#fff" stroke-width="1.4"/><rect x="27" y="17" width="6" height="5" fill="#fff"/>` +
      `<rect x="29" y="14" width="2" height="3" fill="#fff"/>`
    ),
  IRE: () => svg(`<rect width="20" height="40" fill="#169b62"/><rect x="20" width="20" height="40" fill="#fff"/><rect x="40" width="20" height="40" fill="#ff883e"/>`),
  ZIM: () =>
    svg(
      [0, 1, 2, 3, 4, 5, 6].map((i) => `<rect y="${(i * 40) / 7}" width="60" height="${40 / 7 + 0.1}" fill="${['#319208', '#ffd200', '#de2010', '#000', '#de2010', '#ffd200', '#319208'][i]}"/>`).join('') +
      `<polygon points="0,0 24,20 0,40" fill="#000"/><polygon points="0,3 20,20 0,37" fill="#fff"/>` + star(7.5, 20, 6, 5, '#de2010')
    ),
  NED: () => svg(`<rect width="60" height="14" fill="#ae1c28"/><rect y="13.3" width="60" height="13.4" fill="#fff"/><rect y="26" width="60" height="14" fill="#21468b"/>`),
  SCO: () => svg(`<rect width="60" height="40" fill="#0065bd"/><path d="M0 0L60 40M60 0L0 40" stroke="#fff" stroke-width="6"/>`),
  NAM: () =>
    svg(
      `<rect width="60" height="40" fill="#009543"/><polygon points="0,0 60,0 0,40" fill="#003580"/>` +
      `<path d="M0 40L60 0" stroke="#fff" stroke-width="14"/><path d="M0 40L60 0" stroke="#d21034" stroke-width="9"/>` +
      `<circle cx="11" cy="11" r="4.6" fill="#ffce00"/>`
    ),
  USA: () => {
    let bars = '';
    for (let i = 0; i < 7; i++) bars += `<rect y="${(i * 80) / 13}" width="60" height="${40 / 13}" fill="#b22234"/>`;
    let dots = '';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) dots += `<circle cx="${3.5 + c * 5}" cy="${3.4 + r * 4.4}" r="0.9" fill="#fff"/>`;
    return svg(`<rect width="60" height="40" fill="#fff"/>${bars}<rect width="26" height="21.5" fill="#3c3b6e"/>${dots}`);
  },
  CAN: () =>
    svg(
      `<rect width="60" height="40" fill="#fff"/><rect width="15" height="40" fill="#d52b1e"/><rect x="45" width="15" height="40" fill="#d52b1e"/>` +
      `<polygon points="30,8 33,15 38,13 36,22 40,20 38,26 30,25 22,26 20,20 24,22 22,13 27,15" fill="#d52b1e"/><rect x="29" y="25" width="2" height="7" fill="#d52b1e"/>`
    ),
  UAE: () =>
    svg(
      `<rect width="60" height="13.4" fill="#00732f"/><rect y="13.3" width="60" height="13.4" fill="#fff"/><rect y="26.6" width="60" height="13.4" fill="#000"/>` +
      `<rect width="15" height="40" fill="#ff0000"/>`
    ),
  KEN: () =>
    svg(
      `<rect width="60" height="11" fill="#000"/><rect y="11" width="60" height="2.4" fill="#fff"/><rect y="13.4" width="60" height="13.2" fill="#bb0000"/>` +
      `<rect y="26.6" width="60" height="2.4" fill="#fff"/><rect y="29" width="60" height="11" fill="#006600"/>` +
      `<ellipse cx="30" cy="20" rx="6.5" ry="11" fill="#bb0000" stroke="#fff" stroke-width="0.8"/><ellipse cx="30" cy="20" rx="2" ry="8" fill="#000"/>`
    ),
  ITA: () => svg(`<rect width="20" height="40" fill="#009246"/><rect x="20" width="20" height="40" fill="#fff"/><rect x="40" width="20" height="40" fill="#ce2b37"/>`),
};

// v8.6: franchise leagues (three since v8.12). Every name, crest and player is invented; the crests are generated here, not copied.
const CREST_STYLES = ['diagonal', 'band', 'chevron', 'split', 'sash', 'rays'];
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
function crest(t, style) {
  const p = hex(t.primary), q = hex(t.secondary);
  const deco = {
    diagonal: `<polygon points="0,40 0,22 60,0 60,18" fill="${q}"/>`,
    band: `<rect y="26" width="60" height="9" fill="${q}"/>`,
    chevron: `<path d="M0 30L30 12L60 30V40L30 22L0 40Z" fill="${q}"/>`,
    split: `<rect x="30" width="30" height="40" fill="${q}"/>`,
    sash: `<polygon points="0,0 16,0 60,34 60,40 44,40 0,6" fill="${q}"/>`,
    rays: [0, 1, 2, 3, 4, 5, 6].map((i) => `<polygon points="30,40 ${(i * 10).toFixed(0)},0 ${(i * 10 + 5).toFixed(0)},0" fill="${q}"/>`).join(''),
  }[style];
  return svg(`<rect width="60" height="40" fill="${p}"/>${deco}<circle cx="30" cy="20" r="11" fill="#101418" fill-opacity="0.82" stroke="#fff" stroke-width="1.2"/>` +
    `<text x="30" y="24" text-anchor="middle" font-family="system-ui,Arial,sans-serif" font-weight="800" font-size="11" fill="#fff">${t.id}</text>`);
}

// Own keys only: an id like 'constructor' or '__proto__' (from a share link, saved settings) must not reach a method on Object.prototype; unknown ids get a plain grey flag.
export const flagSvg = (id) => (Object.hasOwn(FLAGS, id) ? FLAGS[id]() : svg('<rect width="60" height="40" fill="#555"/>'));
export const flagDataURL = (id) => 'data:image/svg+xml;utf8,' + encodeURIComponent(flagSvg(id));

// ---------------------------------------------------------------- teams
// primary/secondary are kit colours; strength sets the overall rating level (0..1).
export const TEAMS = [
  { id: 'IND', name: 'India', primary: 0x1f6fe0, secondary: 0xff9933, strength: 0.82 },
  { id: 'AUS', name: 'Australia', primary: 0xf2c200, secondary: 0x0b6b3a, strength: 0.84 },
  { id: 'ENG', name: 'England', primary: 0x14306b, secondary: 0xd32030, strength: 0.80 },
  { id: 'PAK', name: 'Pakistan', primary: 0x0b7a3b, secondary: 0xffffff, strength: 0.76 },
  { id: 'RSA', name: 'South Africa', primary: 0x0a7a4a, secondary: 0xf4b400, strength: 0.78 },
  { id: 'NZL', name: 'New Zealand', primary: 0x1b1b1f, secondary: 0xdcdcdc, strength: 0.76 },
  { id: 'SRI', name: 'Sri Lanka', primary: 0x1b3f9a, secondary: 0xf2b705, strength: 0.70 },
  { id: 'BAN', name: 'Bangladesh', primary: 0x0a8a5a, secondary: 0xe0303c, strength: 0.66 },
  { id: 'WIN', name: 'West Indies', primary: 0x7b1b3c, secondary: 0xf2c200, strength: 0.68 },
  { id: 'AFG', name: 'Afghanistan', primary: 0x1d4fb0, secondary: 0xd32011, strength: 0.70 },
  // Associate sides added after v8.32: lower ratings, so a tournament has a real spread.
  { id: 'IRE', name: 'Ireland', primary: 0x169b62, secondary: 0xff883e, strength: 0.62, home: 'malahide' },
  { id: 'ZIM', name: 'Zimbabwe', primary: 0xd4a800, secondary: 0xc8102e, strength: 0.61, home: 'harare' },
  { id: 'NED', name: 'Netherlands', primary: 0xf36c21, secondary: 0x1b3a7a, strength: 0.60, home: 'amsterdam' },
  { id: 'SCO', name: 'Scotland', primary: 0x0a3d91, secondary: 0xf2f2f2, strength: 0.59, home: 'edinburgh' },
  { id: 'NAM', name: 'Namibia', primary: 0x003580, secondary: 0xd21034, strength: 0.57, home: 'windhoek' },
  { id: 'USA', name: 'USA', primary: 0x1a2a6c, secondary: 0xc8102e, strength: 0.56, home: 'dallas' },
  { id: 'CAN', name: 'Canada', primary: 0xc8102e, secondary: 0xf2f2f2, strength: 0.54, home: 'toronto' },
  { id: 'UAE', name: 'UAE', primary: 0xc8102e, secondary: 0x00732f, strength: 0.54, home: 'dubai' },
  { id: 'KEN', name: 'Kenya', primary: 0x006600, secondary: 0xbb0000, strength: 0.52, home: 'nairobi' },
  { id: 'ITA', name: 'Italy', primary: 0x1f5fbf, secondary: 0xf2f2f2, strength: 0.48, home: 'rome' },
];
// v8.6: ten invented franchises. Colours echo the real league's feel without copying any crest or name.
export const IPL_TEAMS = [
  { id: 'MUM', name: 'Mumbai Mariners', primary: 0x1c5fd0, secondary: 0xf2b300, strength: 0.80, home: 'mumbai' },
  { id: 'CHE', name: 'Chennai Golden Lions', primary: 0xf6c31c, secondary: 0x1b4fa0, strength: 0.80, home: 'chennai' },
  { id: 'KOL', name: 'Kolkata Night Hawks', primary: 0x4a2a7a, secondary: 0xe0b040, strength: 0.77, home: 'kolkata' },
  { id: 'BLR', name: 'Bengaluru Red Falcons', primary: 0xc4161c, secondary: 0x1a1a1a, strength: 0.76, home: 'bangalore' },
  { id: 'DEL', name: 'Delhi Dynamos', primary: 0x1f4fa8, secondary: 0xd02030, strength: 0.75, home: 'newdelhi' },
  { id: 'HYD', name: 'Hyderabad Sunbirds', primary: 0xf08a1c, secondary: 0x1a1a1a, strength: 0.76, home: 'hyderabad' },
  { id: 'PBK', name: 'Punjab Lancers', primary: 0xd02a34, secondary: 0xc8ccd2, strength: 0.74, home: 'mohali' },
  { id: 'RAJ', name: 'Rajasthan Regals', primary: 0xe0508c, secondary: 0x2a4aa0, strength: 0.75, home: 'jaipur' },
  { id: 'GUJ', name: 'Gujarat Thunder', primary: 0x1a2a52, secondary: 0x2ab0b8, strength: 0.78, home: 'ahmedabad' },
  { id: 'LKO', name: 'Lucknow Nawabs', primary: 0x0f8f8a, secondary: 0xf08a2a, strength: 0.75, home: 'lucknow' },
];
// v8.12: Australian and English franchises, eight each, one home ground apiece. The English sides carry county names.
export const AUS_T20_TEAMS = [
  { id: 'SYT', name: 'Sydney Tidebreakers', primary: 0xd6246e, secondary: 0x14213d, strength: 0.80, home: 'sydney' },
  { id: 'MCO', name: 'Melbourne Comets', primary: 0x0f9d58, secondary: 0x101418, strength: 0.78, home: 'melbourne' },
  { id: 'BRM', name: 'Brisbane Mangroves', primary: 0x12a3a0, secondary: 0x3a1c5c, strength: 0.76, home: 'brisbane' },
  { id: 'PSS', name: 'Perth Sandstorm', primary: 0xf07818, secondary: 0x2b2b2b, strength: 0.80, home: 'perth' },
  { id: 'ADI', name: 'Adelaide Ironbarks', primary: 0x8c2a2a, secondary: 0xe8d8b0, strength: 0.77, home: 'adelaide' },
  { id: 'HBS', name: 'Hobart Southerlies', primary: 0x5a2d91, secondary: 0x9fd8ef, strength: 0.75, home: 'hobart' },
  { id: 'CBC', name: 'Canberra Cockatoos', primary: 0xf4f1e6, secondary: 0xf2c200, strength: 0.74, home: 'canberra' },
  { id: 'DWM', name: 'Darwin Monsoon', primary: 0x1f55c4, secondary: 0x7ed957, strength: 0.74, home: 'darwin' },
];
export const ENG_T20_TEAMS = [
  { id: 'MDX', name: 'Middlesex Lamplighters', primary: 0x14213d, secondary: 0xf6c453, strength: 0.80, home: 'london' },
  { id: 'LAN', name: 'Lancashire Millers', primary: 0xb5362f, secondary: 0xf0ece0, strength: 0.79, home: 'manchester' },
  { id: 'YOR', name: 'Yorkshire Foundry', primary: 0x3c4750, secondary: 0xff7a1a, strength: 0.77, home: 'leeds' },
  { id: 'WAR', name: 'Warwickshire Anvils', primary: 0x6d1f7a, secondary: 0xc9d1d9, strength: 0.77, home: 'birmingham' },
  { id: 'NOT', name: 'Nottinghamshire Archers', primary: 0x14663a, secondary: 0xe8c547, strength: 0.78, home: 'nottingham' },
  { id: 'DUR', name: 'Durham Ramparts', primary: 0x7a6a55, secondary: 0x123a6b, strength: 0.74, home: 'durham' },
  { id: 'HAM', name: 'Hampshire Tritons', primary: 0x0a86c9, secondary: 0x06283d, strength: 0.76, home: 'southampton' },
  { id: 'GLO', name: 'Gloucestershire Corsairs', primary: 0xc81d4e, secondary: 0x1d1d1d, strength: 0.75, home: 'bristol' },
];
// v8.12: Caribbean, South African and New Zealand franchises, eight each.
export const CAR_T20_TEAMS = [
  { id: 'BDF', name: 'Barbados Flying Fish', primary: 0x0057b8, secondary: 0xffd100, strength: 0.79, home: 'barbados' },
  { id: 'TRS', name: 'Trinidad Steelpans', primary: 0xc8102e, secondary: 0x111111, strength: 0.80, home: 'portofspain' },
  { id: 'JAH', name: 'Jamaica Hummingbirds', primary: 0x007a3d, secondary: 0xf4c300, strength: 0.76, home: 'kingston' },
  { id: 'GUK', name: 'Guyana Kaieteur', primary: 0x1f7a4d, secondary: 0xe8efe0, strength: 0.77, home: 'guyana' },
  { id: 'SLP', name: 'Saint Lucia Pitons', primary: 0x35b4e8, secondary: 0x0b2e4f, strength: 0.75, home: 'stlucia' },
  { id: 'ANF', name: 'Antigua Frigatebirds', primary: 0xd11f3a, secondary: 0xf2f2f2, strength: 0.74, home: 'antigua' },
  { id: 'SKB', name: 'St Kitts Brimstones', primary: 0xf0a500, secondary: 0x3b1f14, strength: 0.73, home: 'basseterre' },
  { id: 'SVV', name: 'Saint Vincent Volcanoes', primary: 0xe85d04, secondary: 0x20262b, strength: 0.72, home: 'stvincent' },
];
export const SAF_T20_TEAMS = [
  { id: 'JBG', name: 'Johannesburg Gold Reef', primary: 0xd4a017, secondary: 0x141414, strength: 0.80, home: 'johannesburg' },
  { id: 'CEJ', name: 'Centurion Jacarandas', primary: 0x7b5ea7, secondary: 0xf2e9ff, strength: 0.79, home: 'centurion' },
  { id: 'DBB', name: 'Durban Breakers', primary: 0x0077b6, secondary: 0x90e0ef, strength: 0.78, home: 'durban' },
  { id: 'CTS', name: 'Cape Town Southeasters', primary: 0x0b132b, secondary: 0x5bc0be, strength: 0.79, home: 'capetown' },
  { id: 'PEG', name: 'Port Elizabeth Gales', primary: 0xe4572e, secondary: 0xf3f7f0, strength: 0.76, home: 'portelizabeth' },
  { id: 'BFM', name: 'Bloemfontein Meerkats', primary: 0x8d6b3f, secondary: 0x1f3d2b, strength: 0.73, home: 'bloemfontein' },
  { id: 'PAV', name: 'Paarl Vintners', primary: 0x7a1f3d, secondary: 0xe9c46a, strength: 0.76, home: 'paarl' },
  { id: 'ELH', name: 'East London Herons', primary: 0x2b9348, secondary: 0xffffff, strength: 0.73, home: 'eastlondon' },
];
export const NZL_T20_TEAMS = [
  { id: 'AKH', name: 'Auckland Harbourmen', primary: 0x003a70, secondary: 0x59c3e8, strength: 0.79, home: 'auckland' },
  { id: 'MML', name: 'Mount Maunganui Longboards', primary: 0x00a6a6, secondary: 0xff6b35, strength: 0.77, home: 'maunganui' },
  { id: 'HMR', name: 'Hamilton Rivermen', primary: 0xb7202e, secondary: 0xf5d547, strength: 0.76, home: 'hamilton' },
  { id: 'NPD', name: 'Napier Deco', primary: 0xe76f8c, secondary: 0x2a6f77, strength: 0.75, home: 'napier' },
  { id: 'WLG', name: 'Wellington Gusts', primary: 0x1b1b1f, secondary: 0xf2c200, strength: 0.78, home: 'wellington' },
  { id: 'CCA', name: 'Christchurch Anchors', primary: 0x9d0208, secondary: 0xe9ecef, strength: 0.77, home: 'christchurch' },
  { id: 'DUA', name: 'Dunedin Albatrosses', primary: 0x1d3557, secondary: 0xf1faee, strength: 0.74, home: 'dunedin' },
  { id: 'QTK', name: 'Queenstown Keas', primary: 0x4f772d, secondary: 0xff7f11, strength: 0.73, home: 'queenstown' },
];
const FRANCHISES = [...IPL_TEAMS, ...AUS_T20_TEAMS, ...ENG_T20_TEAMS, ...CAR_T20_TEAMS, ...SAF_T20_TEAMS, ...NZL_T20_TEAMS];
FRANCHISES.forEach((t, i) => { FLAGS[t.id] = () => crest(t, CREST_STYLES[i % CREST_STYLES.length]); });

// 'ipl' stays as the Indian league's id so saved settings keep working; only the label changed.
export const LEAGUES = ['intl', 'ipl', 'aus', 'eng', 'car', 'saf', 'nzl'];
export const LEAGUE_LABEL = { intl: 'International', ipl: 'Indian T20', aus: 'Australian T20', eng: 'English T20', car: 'Caribbean T20', saf: 'South African T20', nzl: 'New Zealand T20' };
const BY_LEAGUE = { intl: TEAMS, ipl: IPL_TEAMS, aus: AUS_T20_TEAMS, eng: ENG_T20_TEAMS, car: CAR_T20_TEAMS, saf: SAF_T20_TEAMS, nzl: NZL_T20_TEAMS };
export const normalizeLeague = (v) => (LEAGUES.includes(v) ? v : 'intl');
/** The sides of one league (the menu lists only these). */
export const teamsOf = (league) => BY_LEAGUE[league] || TEAMS;
export const leagueOf = (id) => LEAGUES.find((l) => BY_LEAGUE[l].some((t) => t.id === id)) || 'intl';
// The English sides had city names and codes before the county rename; saved settings and logs may still hold the old codes.
const OLD_IDS = { LNL: 'MDX', MNM: 'LAN', LDF: 'YOR', BHA: 'WAR', NTA: 'NOT', DHR: 'DUR', SOT: 'HAM', BRC: 'GLO' };
export const currentTeamId = (id) => (Object.hasOwn(OLD_IDS, id) ? OLD_IDS[id] : id);
export const teamById = (id) => { const k = currentTeamId(id); return TEAMS.find((t) => t.id === k) || FRANCHISES.find((t) => t.id === k); };
/** The ground a side suggests when you pick it. Franchises and the ten associate sides added in v8.33 have one; the original ten internationals do not. */
export const homeGroundOf = (id) => ([...FRANCHISES, ...TEAMS].find((t) => t.id === id) || {}).home || null;

// v8.6: invented shirt sponsors (no real brands), one per team, drawn on the chest by the code-made figures.
export const SPONSORS = { IND: 'NOVAPAY', AUS: 'KORVEX', ENG: 'LUMENCO', PAK: 'ZEDRA', RSA: 'TALVIA', NZL: 'FERNOX', SRI: 'ORIBA', BAN: 'MERIDIA', WIN: 'SOLVANT', AFG: 'KAYRO',
  IRE: 'CLOVERA', ZIM: 'BAOBEX', NED: 'TULIPRO', SCO: 'THISTLO', NAM: 'DUNELUX', USA: 'LIBERTEK', CAN: 'MAPLEON', UAE: 'DESERTIX', KEN: 'SAVANNO', ITA: 'AZZURIX',
  MUM: 'AQUAVEX', CHE: 'SOLARA', KOL: 'NEXORA', BLR: 'VELTRIX', DEL: 'ORBITEL', HYD: 'LUMIQ', PBK: 'ZENTRA', RAJ: 'PRISMO', GUJ: 'KYNETA', LKO: 'DYNAVO',
  SYT: 'PELAGO', MCO: 'ASTRIX', BRM: 'VERDANO', PSS: 'DUNEX', ADI: 'FERRUM', HBS: 'GALEON', CBC: 'CRESTEL', DWM: 'PLUVIA',
  MDX: 'LUMORA', LAN: 'WEAVIX', YOR: 'SMELTON', WAR: 'FORGEL', NOT: 'FLETCH', DUR: 'BASTIA', HAM: 'MARINEX', GLO: 'PRIVEO',
  BDF: 'SKIMMA', TRS: 'TEMPRA', JAH: 'NECTARO', GUK: 'CATARA', SLP: 'TWINPEX', ANF: 'AIRLOFT', SKB: 'EMBERIX', SVV: 'CINDRA',
  JBG: 'AURIVO', CEJ: 'PURPLEO', DBB: 'SWELLCO', CTS: 'MISTRAX', PEG: 'BREEZIO', BFM: 'BURROWE', PAV: 'CASKLY', ELH: 'WADELO',
  AKH: 'DOCKARA', MML: 'LONGSET', HMR: 'PADDLIX', NPD: 'DECORA', WLG: 'SQUALLO', CCA: 'KEDGER', DUA: 'SOARIX', QTK: 'ALPIKA' };
export const sponsorFor = (id) => SPONSORS[id] || '';

/** v8.7: a shirt pattern for each side, fixed by its id (no random): plain, pinstripe or sash. */
export const KIT_PATTERNS = ['plain', 'pinstripe', 'sash'];
export const patternFor = (id) => { let h = 0; for (const ch of String(id || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return KIT_PATTERNS[h % KIT_PATTERNS.length]; };

const NAMES = {
  IND: ['Aarav Devansh Ishaan Kabir Mihir Nikhil Rudra Tanay Yash Vihaan Advait Parth Sahil Neel',
        'Chandak Dhanraj Eknath Gadre Hegde Jagdale Kulkarni Lakhani Marathe Nadkarni Pathare Raikar Tendle Upadhye Wagle Zaveri Bhosale'],
  AUS: ['Callum Declan Flynn Harlan Jarrah Lachlan Nash Riley Seth Tyson Zane Brodie Hayden Mitchell',
        'Ashcroft Bellamy Carmody Dunstan Fairlie Gresham Hollis Kerrigan Marlowe Pemberton Quigley Rennick Sutherby Trevena Whitlock Yeoman'],
  ENG: ['Alfie Barnaby Callan Digby Edmund Freddie Gideon Hugo Jasper Kit Linus Monty Rufus Toby',
        'Ainsley Blackwood Cartmel Dunmore Everard Fenwick Garside Hartnell Ingleby Kettering Lambourne Merriweather Netherby Penrose Radley Stanhope Thorncroft'],
  PAK: ['Adeel Danyal Faizan Hamza Jawad Mubashir Nauman Owais Sufyan Talha Waleed Zeeshan Kashif Shoaib',
        'Abbasi Chaudhry Dastgir Gondal Hashmi Janjua Kakar Lodhi Mirza Niazi Qureshi Rajput Sethi Tanoli Warraich Bugti Cheema'],
  RSA: ['Bram Cornelis Dewald Eben Francois Gerhard Hennie Jaco Kobus Lungile Mpho Neo Pieter Sipho Themba Wian',
        'Coetzer Drotsky Engelbrecht Fourie Grobler Hattingh Joubert Kruger Lourens Mabaso Ndlovu Oosthuizen Prinsloo Retief Steenkamp Viljoen'],
  NZL: ['Blair Cameron Dylan Ethan Finn Hemi Isaac Jamie Kaleb Liam Manu Nikau Rawiri Tane Wiremu',
        'Ashby Brennan Carrington Dalziel Edmonds Gallagher Harawira Kereama Lindsay McAllister Pomare Rangihuna Toomey Whaanga Nathan Rowley'],
  SRI: ['Chamath Dhanush Eshan Hasaru Isuru Janith Kavindu Lakshan Minod Nuwan Oshada Pasindu Ravindu Sadeera',
        'Abeyratne Bandara Dissanayake Edirisinghe Fonseka Gunasekara Jayakody Karunathilake Liyanage Madugalle Nanayakkara Seneviratne Thilakaratne Weerakoon Wickramage'],
  BAN: ['Arif Badhon Farhan Habib Imran Jubayer Kawsar Masud Naeem Rakib Shafin Tanvir Yeasin Zahid',
        'Akhand Biswas Chowdhury Dewan Fakir Gazi Hawlader Khondaker Majumder Pramanik Talukdar Uddin Bhuiyan Mallick Sikder Mridha'],
  WIN: ['Akeem Brandon Cordell Delroy Everton Fitzroy Garfield Jerome Kendal Lennox Marlon Nevin Orlando Tyrone Winston',
        'Alleyne Boyce Daley Edghill Forde Gittens Ifill Jeffers Knight Lashley Millington Nurse Phillip Sealy Thorne Greaves'],
  AFG: ['Abdullah Bashir Fawad Gul Ikram Javed Karim Latif Nasir Qais Rahmat Sediq Wafa Zalmai',
        'Ahmadzai Barakzai Durrani Faizi Ghilzai Hotak Lodin Mangal Popalzai Rawan Safi Tokhi Wardak Zazai Sultani Mohmand'],
  IRE: ['Aidan Brendan Cathal Donal Eoin Fintan Lorcan Niall Oisin Ronan Tadhg Cian Darragh Ruairi',
        'Brannigan Cleary Devane Fallon Geraghty Hanrahan Kilbride Lenihan Mulrooney Nolan Quilty Rafferty Scanlon Tiernan Whelehan Dowdall'],
  ZIM: ['Brighton Courage Farai Garikai Kudzai Munashe Nyasha Panashe Rutendo Simba Tafara Tendai Tinashe Wellington',
        'Chigumba Dziva Gwenzi Hove Jongwe Kanengoni Makoni Mutasa Ncube Nyoni Rusike Sibanda Tshuma Zvobgo Mapfumo Marufu'],
  NED: ['Bram Daan Floris Gijs Hidde Jelle Koen Lars Mees Niels Pim Ruben Stijn Thijs',
        'Bakker Dekker Hoekstra Koolhoven Mulder Oosterhuis Peeters Rademaker Schouten Terpstra Veldhuis Wiersma Zwanenburg Brouwer Kuipers Verhoeven'],
  SCO: ['Alasdair Callum Duncan Euan Fergus Gregor Hamish Innes Lachlan Murdo Ross Struan Torquil Angus',
        'Balfour Cardno Drummond Fraser Gilchrist Haldane Kinnear Lennie Menzies Nairn Ogilvie Rattray Strachan Tulloch Urquhart Wishart'],
  NAM: ['Alwyn Bernard Dawid Elias Gideon Hendrik Johan Kaleni Lazarus Nangolo Petrus Shikongo Tobias Wallie',
        'Amunyela Beukes Coetzee Du Plessis Haikali Iyambo Kandjii Louw Mbumba Nghidinwa Shilongo Tjivikua Uanivi Vries Kauluma Haufiku'],
  USA: ['Brett Caleb Dexter Eli Grant Hank Jordan Kyle Mason Nolan Preston Quinn Tanner Wade',
        'Ashford Bannister Caldwell Dempsey Eastman Fulton Granger Hollister Kendrick Lockhart Mcallen Prescott Rayburn Sheridan Whitaker Yardley'],
  CAN: ['Aiden Brock Connor Dawson Emmett Griffin Jace Landon Marcus Owen Reid Tristan Wyatt Xavier',
        'Ashbury Beaulieu Cormier Duchesne Fortin Gagnon Hartley Lavoie Macpherson Normandeau Pelletier Radcliffe Thibault Underhill Wolfe Bouchard'],
  UAE: ['Adnan Bilal Farid Hashim Idris Jamal Khalid Majid Nabil Omar Rashid Sami Tariq Yusuf',
        'Albusaidi Bakhit Dhaheri Falasi Hammadi Junaibi Kaabi Marri Neyadi Qubaisi Rumaithi Shamsi Tunaiji Zaabi Mazrouei Suwaidi'],
  KEN: ['Brian Collins Dennis Elijah Felix Geoffrey Hillary Ibrahim Kennedy Lameck Moses Nelson Otieno Peter',
        'Achieng Barasa Chepkoech Gathungu Kamau Kiprono Langat Mutua Njoroge Odhiambo Rotich Simiyu Wafula Wanyonyi Kariuki Onyango'],
  ITA: ['Alessio Bruno Carlo Dario Enzo Fabio Gianni Luca Matteo Nicola Piero Renzo Stefano Tommaso',
        'Bellandi Cattaneo Dallari Ferrante Gualtieri Lombardi Marchetti Orsini Pellegrini Ravelli Sorrentino Tedesco Vitale Zanetti Brambilla Caruso'],
};
// v8.6: franchise squads mix home and overseas players; every name is an invented combination.
const IPL_POOL = [
  'Aarav Advait Arjun Dhruv Ishaan Kabir Mihir Nikhil Rudra Tanay Yash Vihaan Parth Sahil Neel Rohan Karan Varun Siddharth Aniket Callum Declan Riley Zane Bram Dewald Finn Hemi Akeem Jerome Qais Rahmat Lungile Kit Jasper Hamza Danyal',
  'Chandak Dhanraj Gadre Hegde Jagdale Kulkarni Lakhani Marathe Nadkarni Pathare Raikar Tendle Upadhye Wagle Zaveri Bhosale Deshmukh Iyengar Naidu Rastogi Sethi Tomar Venkat Ashcroft Bellamy Carmody Coetzer Fourie Kruger Ndlovu Edghill Lashley Durrani Safi Penrose Stanhope Warraich Janjua',
];
for (const t of ['MUM', 'CHE', 'KOL', 'BLR', 'DEL', 'HYD', 'PBK', 'RAJ', 'GUJ', 'LKO']) NAMES[t] = IPL_POOL;
const AUS_POOL = [
  'Callum Declan Flynn Harlan Jarrah Lachlan Nash Riley Seth Tyson Zane Brodie Hayden Mitchell Angus Cooper Darcy Fletcher Kai Levi Reuben Toby Aarav Kabir Bram Finn Akeem Hamza Hugo Jasper',
  'Ashcroft Bellamy Carmody Dunstan Fairlie Gresham Hollis Kerrigan Marlowe Pemberton Quigley Rennick Sutherby Trevena Whitlock Yeoman Addison Brockway Callister Delaney Ellery Farrant Gilroy Lathbury Mainwaring Stirling Kulkarni Coetzer Lashley Qureshi',
];
const ENG_POOL = [
  'Alfie Barnaby Callan Digby Edmund Freddie Gideon Hugo Jasper Kit Linus Monty Rufus Toby Alistair Bertie Clement Ellis Harvey Jude Ollie Percy Rory Arjun Zeeshan Dewald Jerome Liam Nikau Sahil',
  'Ainsley Blackwood Cartmel Dunmore Everard Fenwick Garside Hartnell Ingleby Kettering Lambourne Merriweather Netherby Penrose Radley Stanhope Thorncroft Ashdown Birkett Colville Dewhirst Elmsley Fairbank Hepworth Oakshott Winstanley Nadkarni Chaudhry Grobler Forde',
];
for (const t of AUS_T20_TEAMS) NAMES[t.id] = AUS_POOL;
for (const t of ENG_T20_TEAMS) NAMES[t.id] = ENG_POOL;
const CAR_POOL = [
  'Akeem Brandon Cordell Delroy Everton Fitzroy Garfield Jerome Kendal Lennox Marlon Nevin Orlando Tyrone Winston Andre Carlos Dario Jovan Keon Rashawn Shamar Tevin Zachary Aarav Hamza Finn Lachlan Kit Bram',
  'Alleyne Boyce Daley Edghill Forde Gittens Ifill Jeffers Knight Lashley Millington Nurse Phillip Sealy Thorne Greaves Arrindell Baptiste Cumberbatch Ramdeen Hinkson Joseph Lewis Mapp Prescod Ashcroft Kulkarni Kruger Qureshi Penrose',
];
const SAF_POOL = [
  'Bram Cornelis Dewald Eben Francois Gerhard Hennie Jaco Kobus Lungile Mpho Neo Pieter Sipho Themba Wian Andile Kagiso Ruan Tiaan Ayaan Callum Jasper Akeem Finn Riley Hamza Kabir Rufus Marlon',
  'Coetzer Drotsky Engelbrecht Fourie Grobler Hattingh Joubert Kruger Lourens Mabaso Ndlovu Oosthuizen Prinsloo Retief Steenkamp Viljoen Botha Dlamini Khumalo Mokoena Nel Swanepoel Venter Zulu Ashcroft Forde Sethi Stanhope Gallagher Lodhi',
];
const NZL_POOL = [
  'Blair Cameron Dylan Ethan Finn Hemi Isaac Jamie Kaleb Liam Manu Nikau Rawiri Tane Wiremu Ari Cooper Hunter Mason Ollie Arjun Callum Bram Jerome Hugo Zeeshan Aarav Lachlan Toby Neo',
  'Ashby Brennan Carrington Dalziel Edmonds Gallagher Harawira Kereama Lindsay McAllister Pomare Rangihuna Toomey Whaanga Nathan Rowley Aldridge Bramwell Fairbairn Henare Kingi Matheson Parata Tamaki Winslade Chandak Coetzer Lashley Penrose Safi',
];
for (const t of CAR_T20_TEAMS) NAMES[t.id] = CAR_POOL;
for (const t of SAF_T20_TEAMS) NAMES[t.id] = SAF_POOL;
for (const t of NZL_T20_TEAMS) NAMES[t.id] = NZL_POOL;

// ---------------------------------------------------------------- rosters
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Squad of 11 (5 batters, keeper, 2 all-rounders, 3 bowlers), sorted into a batting order,
// plus a 5-man bowling attack (best bowlers first). Deterministic per team.
export function makeRoster(teamId) {
  const team = teamById(teamId);
  if (!team) throw new Error(`Unknown team ${teamId}`);
  const rnd = mulberry32(hashStr('roster:' + teamId));
  const r = (lo, hi) => lo + rnd() * (hi - lo);
  const [firstStr, lastStr] = NAMES[teamId];
  const firsts = firstStr.split(' ');
  const lasts = lastStr.split(' ');
  // shuffle surnames so each player gets a unique one
  for (let i = lasts.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [lasts[i], lasts[j]] = [lasts[j], lasts[i]];
  }
  const base = team.strength * 100;
  const spec = [
    ...Array(5).fill('bat'), 'keeper', 'allrounder', 'allrounder', 'bowler', 'bowler', 'bowler',
  ];
  let bowlerIdx = 0;
  const players = spec.map((role, i) => {
    const first = firsts[Math.floor(rnd() * firsts.length)];
    const last = lasts[i];
    let bat, power, bowl, type = null;
    if (role === 'bat') { bat = base + 8 + r(-8, 8); power = base + r(-14, 12); bowl = r(8, 30); }
    else if (role === 'keeper') { bat = base + r(-8, 6); power = base - 6 + r(-10, 8); bowl = r(5, 15); }
    else if (role === 'allrounder') { bat = base - 6 + r(-8, 8); power = base - 4 + r(-10, 10); bowl = base - 4 + r(-8, 8); type = rnd() < 0.5 ? 'pace' : 'spin'; }
    else { bat = r(15, 35); power = r(25, 50); bowl = base + 6 + r(-8, 8); type = bowlerIdx++ < 2 ? 'pace' : 'spin'; }
    return {
      name: `${first} ${last}`,
      short: `${first[0]}. ${last}`,
      role,
      bat: Math.round(clamp(bat, 12, 96)),
      power: Math.round(clamp(power, 12, 96)),
      bowl: Math.round(clamp(bowl, 5, 96)),
      type,
    };
  });
  const hands = assignHands(teamId, players);
  players.forEach((p, i) => { p.hand = hands[i]; });
  const order = [...players].sort((a, b) => b.bat - a.bat);
  const attack = players.filter((p) => p.type).sort((a, b) => b.bowl - a.bowl);
  return { team, players: order, attack };
}

// Bowling parameters for one delivery, derived from a bowler's rating (0..100) and type.
export function bowlerProfile(p, rnd = rand) {
  const a = p.bowl / 100;
  const pace = p.type === 'pace';
  return {
    speed: pace ? 21 + 8 * a + (rnd() - 0.5) * 3 : 15 + 6 * a + (rnd() - 0.5) * 2,
    lineSpread: 1.6 - 0.9 * a,                 // wider spread = less accurate
    wideChance: 0.2 - 0.17 * a,
    lengthMin: pace ? 2.2 : 3.0,
    lengthMax: pace ? 8.2 : 6.2,
  };
}

// Pick a kit colour for the fielding side that is distinguishable from the batting side.
export function kitFor(team, other) {
  const d = (a, b) => {
    const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
    const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    return Math.hypot(ar - br, ag - bg, ab - bb);
  };
  const shirt = d(team.primary, other.primary) > 90 ? team.primary : team.secondary;
  return { shirt, helmet: shirt === team.primary ? team.secondary : team.primary };
}
