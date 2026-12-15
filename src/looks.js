// v7.1: a player's look, derived from their (fictional) name. Pure, no rendering imports.
// The same name always gives the same face, hair, skin tone and number, so a player is recognisable across matches.
// `humanoid.js` turns this spec into geometry; this module only decides the numbers, so it is unit-tested.

export const SKINS = [0xf1c9a5, 0xe0b48f, 0xc68c5e, 0x9a6a45, 0x6f4a30, 0xffdcb8, 0xd8a577, 0x835a3d];
export const HAIRS = [0x15110e, 0x241912, 0x3a2a1c, 0x4a3524, 0x1b1b1b, 0x5a4630];
export const HAIR_STYLES = ['crop', 'parted', 'curly', 'long', 'shaved'];
export const BEARD_STYLES = ['none', 'full', 'goatee', 'moustache'];
export const HEADWEAR_STYLES = ['cap', 'turban'];
export const MOUTHS = ['neutral', 'smile'];
export const STUBBLE_LEVELS = [0, 1, 2];

export const hashOf = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
// a second, independent hash so that the face features are not all tied to the same bits as skin and hair
const mix = (h, k) => { let x = (h ^ Math.imul(k, 0x9e3779b1)) >>> 0; x = Math.imul(x ^ (x >>> 15), 0x85ebca6b) >>> 0; x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0; return (x ^ (x >>> 16)) >>> 0; };
const unit = (h, k) => mix(h, k) / 4294967296;

// v8.29: sleeves, wristbands and a wider spread of builds, so two players differ at a glance. `?oldplayers` turns them off.
export const SLEEVES = ['short', 'long'];
let bold = true;
export function setBoldLooks(on) { bold = !!on; }

/** The look for a player name. Keeps every field the v6 `lookFor` returned (skin, hair, beard, number, name). */
export function lookFor(name) {
  const h = hashOf(name);
  const full = ((h >>> 7) % 4) === 0;
  // v8.6: a quarter of the squad is bearded (two thirds of those with a full beard, the rest a goatee); some of the rest have a moustache
  const beardStyle = full ? (unit(h, 10) < 0.65 ? 'full' : 'goatee') : (unit(h, 11) < 0.18 ? 'moustache' : 'none');
  const beard = beardStyle === 'full' || beardStyle === 'goatee';
  return {
    skin: SKINS[h % SKINS.length], hair: HAIRS[(h >>> 3) % HAIRS.length], beard, beardStyle,
    headwear: unit(h, 9) < 0.12 ? 'turban' : 'cap', // only worn by rigs that wear a cap (not helmets or the umpire's hat)
    number: ((h >>> 11) % 98) + 1, name: name.split(' ').pop(),
    // v7.1
    hairStyle: HAIR_STYLES[mix(h, 1) % HAIR_STYLES.length],
    stubble: beard ? 0 : STUBBLE_LEVELS[mix(h, 2) % 3],
    brow: +(0.8 + unit(h, 3) * 0.7).toFixed(2),      // thickness multiplier 0.8..1.5
    eyeGap: +(0.92 + unit(h, 4) * 0.16).toFixed(2),  // eye spacing multiplier 0.92..1.08
    noseSize: +(0.85 + unit(h, 5) * 0.4).toFixed(2), // 0.85..1.25
    mouth: MOUTHS[mix(h, 6) % MOUTHS.length],
    // v8.6 build
    height: +(0.95 + unit(h, 7) * 0.11).toFixed(3),  // 0.95..1.06
    girth: +(bold ? 0.86 + unit(h, 8) * 0.34 : 0.9 + unit(h, 8) * 0.25).toFixed(3), // 0.86..1.20
    sleeves: bold && mix(h, 12) % 3 === 0 ? 'long' : 'short',
    wristbands: bold && mix(h, 13) % 5 < 2,
  };
}

/** Problems with a look (empty list = valid). */
export function validateLook(l) {
  const bad = [];
  const need = (c, m) => { if (!c) bad.push(m); };
  need(SKINS.includes(l.skin), 'skin'); need(HAIRS.includes(l.hair), 'hair');
  need(HAIR_STYLES.includes(l.hairStyle), 'hairStyle'); need(MOUTHS.includes(l.mouth), 'mouth');
  need(STUBBLE_LEVELS.includes(l.stubble), 'stubble'); need(!(l.beard && l.stubble > 0), 'beard and stubble together');
  need(l.number >= 1 && l.number <= 98, 'number');
  need(BEARD_STYLES.includes(l.beardStyle), 'beardStyle'); need(HEADWEAR_STYLES.includes(l.headwear), 'headwear'); need(l.beard === (l.beardStyle === 'full' || l.beardStyle === 'goatee'), 'beard flag');
  need(l.height >= 0.95 && l.height <= 1.06, 'height'); need(l.girth >= 0.86 && l.girth <= 1.2, 'girth'); need(SLEEVES.includes(l.sleeves), 'sleeves');
  need(l.brow >= 0.8 && l.brow <= 1.5, 'brow'); need(l.eyeGap >= 0.92 && l.eyeGap <= 1.08, 'eyeGap'); need(l.noseSize >= 0.85 && l.noseSize <= 1.25, 'noseSize');
  return bad;
}

/** Headgear by role: batters and the keeper wear helmets, the bowler and fielders caps, the umpire a hat. */
export const HEADGEAR = { batter: 'helmet', keeper: 'helmet', bowler: 'cap', fielder: 'cap', umpire: 'hat' };

/** Skin-tone stubble colour: skin darkened toward the hair colour. `level` 1 = light, 2 = heavy. */
export function stubbleColor(skin, hair, level) {
  const t = level >= 2 ? 0.4 : 0.2;
  const ch = (s, h, sh) => Math.round(((s >> sh) & 255) * (1 - t) + ((h >> sh) & 255) * t);
  return (ch(skin, hair, 16) << 16) | (ch(skin, hair, 8) << 8) | ch(skin, hair, 0);
}
