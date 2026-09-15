/**
 * ColourMatchingService — Table 4.1.
 *
 * Evaluates whether the colours of a candidate outfit work together and
 * whether they suit the user's undertone. The rules are deliberately
 * explicit (no machine learning, see section 4.6) so the score can be
 * explained to the user and unit-tested.
 */

/**
 * The wardrobe palette. Each colour carries:
 *  - hue:      position on the colour wheel in degrees (null for neutrals)
 *  - neutral:  neutrals combine with anything
 *  - warmth:   'warm' | 'cool' | 'neutral' — compared against the undertone
 *  - hex:      swatch used by the interface
 */
export const PALETTE = {
  black:  { label: 'Black',  hue: null, neutral: true,  warmth: 'neutral', hex: '#201f1d' },
  white:  { label: 'White',  hue: null, neutral: true,  warmth: 'neutral', hex: '#f6f4f0' },
  grey:   { label: 'Grey',   hue: null, neutral: true,  warmth: 'cool',    hex: '#9b9797' },
  beige:  { label: 'Beige',  hue: null, neutral: true,  warmth: 'warm',    hex: '#ddccb0' },
  brown:  { label: 'Brown',  hue: 28,   neutral: false, warmth: 'warm',    hex: '#6b4a2c' },
  camel:  { label: 'Camel',  hue: 34,   neutral: false, warmth: 'warm',    hex: '#b68235' },
  navy:   { label: 'Navy',   hue: 225,  neutral: true,  warmth: 'cool',    hex: '#27354f' },
  blue:   { label: 'Blue',   hue: 215,  neutral: false, warmth: 'cool',    hex: '#42638f' },
  green:  { label: 'Green',  hue: 140,  neutral: false, warmth: 'cool',    hex: '#4b6b4f' },
  olive:  { label: 'Olive',  hue: 80,   neutral: false, warmth: 'warm',    hex: '#6f6b3a' },
  red:    { label: 'Red',    hue: 5,    neutral: false, warmth: 'warm',    hex: '#8e3b32' },
  pink:   { label: 'Pink',   hue: 340,  neutral: false, warmth: 'cool',    hex: '#c58e95' },
  purple: { label: 'Purple', hue: 285,  neutral: false, warmth: 'cool',    hex: '#5f4a70' },
  yellow: { label: 'Yellow', hue: 52,   neutral: false, warmth: 'warm',    hex: '#d9b45a' }
};

/** Colour keys in a stable order, for select menus. */
export const COLOR_KEYS = Object.keys(PALETTE);

/** Look up a palette entry, falling back to a neutral grey. */
export function colour(key) {
  return PALETTE[key] || { label: key, hue: null, neutral: true, warmth: 'neutral', hex: '#9b9797' };
}

/** Shortest distance between two hues, 0-180 degrees. */
function hueDistance(a, b) {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

/**
 * Score one colour pair out of 100.
 *  neutral involved      -> 88  (always safe)
 *  analogous (<= 40deg)  -> 92
 *  complementary (150+)  -> 85
 *  clashing (60-120deg)  -> 55
 *  anything else         -> 70
 * @returns {{score: number, reason: string}}
 */
export function scorePair(keyA, keyB) {
  const a = colour(keyA);
  const b = colour(keyB);
  if (keyA === keyB) return { score: 90, reason: `${a.label} on ${b.label} — tonal match` };
  if (a.neutral || b.neutral) return { score: 88, reason: `${a.label} with ${b.label} — neutral anchor` };
  const distance = hueDistance(a.hue, b.hue);
  if (distance <= 40) return { score: 92, reason: `${a.label} and ${b.label} — analogous hues` };
  if (distance >= 150) return { score: 85, reason: `${a.label} and ${b.label} — complementary contrast` };
  if (distance >= 60 && distance <= 120) return { score: 55, reason: `${a.label} and ${b.label} — hues compete` };
  return { score: 70, reason: `${a.label} and ${b.label} — workable` };
}

/**
 * How well a set of colours suits the user's undertone (0-100).
 * A warm undertone is flattered by warm colours and vice versa; a neutral
 * undertone is unaffected.
 */
export function scoreUndertone(colorKeys, undertone) {
  if (!undertone || undertone === 'Neutral') return { score: 80, reason: 'Neutral undertone — no colour restriction' };
  const target = undertone.toLowerCase();
  const rated = colorKeys.map((key) => colour(key).warmth);
  const matches = rated.filter((warmth) => warmth === target).length;
  const clashes = rated.filter((warmth) => warmth !== target && warmth !== 'neutral').length;
  const score = Math.max(40, Math.min(100, 70 + matches * 12 - clashes * 10));
  const reason =
    clashes === 0
      ? `Suits a ${undertone.toLowerCase()} undertone`
      : `${clashes} colour${clashes > 1 ? 's' : ''} pull against a ${undertone.toLowerCase()} undertone`;
  return { score, reason };
}

/**
 * Evaluate a whole candidate outfit.
 * Colour harmony is the mean of all pairs (60%); undertone fit is 40%.
 * @param {import('../models/index.js').ClothingItem[]} items
 * @param {string} undertone
 * @returns {{score: number, notes: string[]}}
 */
export function evaluateOutfit(items, undertone) {
  const keys = items.map((item) => item.color);
  const pairs = [];
  for (let i = 0; i < keys.length; i += 1) {
    for (let j = i + 1; j < keys.length; j += 1) pairs.push(scorePair(keys[i], keys[j]));
  }
  const harmony = pairs.length ? pairs.reduce((sum, pair) => sum + pair.score, 0) / pairs.length : 80;
  const undertoneFit = scoreUndertone(keys, undertone);
  const weakest = [...pairs].sort((a, b) => a.score - b.score)[0];
  const strongest = [...pairs].sort((a, b) => b.score - a.score)[0];
  const notes = [];
  if (strongest) notes.push(strongest.reason);
  if (weakest && weakest !== strongest && weakest.score < 70) notes.push(weakest.reason);
  notes.push(undertoneFit.reason);
  return { score: Math.round(harmony * 0.6 + undertoneFit.score * 0.4), notes };
}
