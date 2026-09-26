/**
 * OutfitGenerator — section 4.6 (Outfit Generation Logic).
 *
 * Rule-based, not machine-learned, so every suggestion can be explained.
 * The eight steps of section 4.6 are marked in the code below.
 */

import { OPTIONAL_CATEGORIES } from '../models/index.js';
import { colour, evaluateOutfit } from './colourMatchingService.js';

/** Seasons that may be worn together with the requested season. */
function seasonFits(item, season) {
  return season === 'All' || item.season === 'All' || item.season === season;
}

/** Styles considered interchangeable when the exact style is unavailable. */
const STYLE_NEIGHBOURS = {
  Casual: ['Classic', 'Sporty'],
  Formal: ['Classic'],
  Sporty: ['Casual'],
  Classic: ['Formal', 'Casual']
};

/**
 * Moods, expressed as the colour character they favour.
 * 'bright'/'bold' reward saturated colours, 'calm'/'soft' reward neutrals.
 */
const MOOD_PREFERENCE = {
  Bright: 'vivid', Bold: 'vivid', Energetic: 'vivid', Calm: 'quiet', Soft: 'quiet'
};

/**
 * How well a combination answers the requested mood (0-100).
 * A vivid mood wants at least two non-neutral colours; a quiet mood wants
 * mostly neutrals.
 */
function moodScore(combination, mood, isNeutral) {
  const want = MOOD_PREFERENCE[mood];
  if (!want) return 80;
  const neutrals = combination.filter((item) => isNeutral(item.color)).length;
  const vivid = combination.length - neutrals;
  if (want === 'vivid') return vivid >= 2 ? 100 : vivid === 1 ? 80 : 60;
  return neutrals >= combination.length - 1 ? 100 : neutrals >= 1 ? 82 : 62;
}

/** Occasions that justify adding an outerwear or accessory piece. */
const LAYERED_OCCASIONS = ['Work', 'Gathering', 'Travel'];

/**
 * Style agreement score for one item against the requested style.
 * exact 100, neighbouring 78, unrelated 55.
 */
function styleScore(item, style) {
  if (style === 'All' || item.style === 'All') return 100;   // any style / versatile item
  if (item.style === style) return 100;
  if ((STYLE_NEIGHBOURS[style] || []).includes(item.style)) return 78;
  return 55;
}

/**
 * Steps 2-3: load and filter the wardrobe.
 * @returns {Record<string, object[]>} items grouped by category
 */
export function filterItems(items, { style, season }) {
  const grouped = {};
  items
    .filter((item) => item.available !== false)
    .filter((item) => seasonFits(item, season))
    .forEach((item) => {
      grouped[item.category] = grouped[item.category] || [];
      grouped[item.category].push(item);
    });
  // Prefer items whose style matches the request, so the cartesian product below
  // starts from the best candidates when the wardrobe is large.
  Object.values(grouped).forEach((list) => list.sort((a, b) => styleScore(b, style) - styleScore(a, style)));
  return grouped;
}

/**
 * Generate scored outfit suggestions.
 *
 * @param {object} params
 * @param {object[]} params.items      the user's clothing items
 * @param {string}   params.occasion   requested occasion
 * @param {string}   params.style      requested style
 * @param {string}   params.mood       requested mood (see MOOD_PREFERENCE)
 * @param {string}   params.season     requested season ('All' to ignore)
 * @param {string}   params.undertone  the user's undertone
 * @param {number}   [params.limit]    how many suggestions to return
 * @returns {{suggestions: object[], missing: string[]}} missing lists the
 *          required categories the wardrobe cannot supply.
 */
export function generateOutfits({ items, occasion = 'University', style = 'Casual', mood = 'Calm', season = 'All', undertone = 'Neutral', limit = 4 }) {
  const grouped = filterItems(items, { style, season });                       // steps 2-3
  const pick = (category) => (grouped[category] || []).slice(0, 8);
  const tops = pick('Top');
  const bottoms = pick('Bottom');
  const dresses = pick('Dress');
  const shoes = pick('Shoes');

  // An outfit needs Shoes plus EITHER Top + Bottom OR a Dress.
  const missing = [];
  if (!shoes.length) missing.push('Shoes');
  if (!dresses.length) {
    if (!tops.length) missing.push('Top');
    if (!bottoms.length) missing.push('Bottom');
    if (!tops.length || !bottoms.length) missing.push('or a Dress instead');
  }
  if (missing.length) return { suggestions: [], missing };

  const extras = LAYERED_OCCASIONS.includes(occasion)
    ? OPTIONAL_CATEGORIES.flatMap((category) => (grouped[category] || []).slice(0, 2))
    : [];

  // Step 4 — the two base shapes.
  const bases = [];
  tops.forEach((top) => bottoms.forEach((bottom) => shoes.forEach((shoe) => bases.push([top, bottom, shoe]))));
  dresses.forEach((dress) => shoes.forEach((shoe) => bases.push([dress, shoe])));

  const candidates = [];
  bases.forEach((base) => {
    const variants = [base, ...extras.map((extra) => [...base, extra])];
    variants.forEach((combination) => {
      const colourFit = evaluateOutfit(combination, undertone);              // step 5
      const styleFit =
        combination.reduce((sum, item) => sum + styleScore(item, style), 0) / combination.length;
      const seasonFit = combination.every((item) => seasonFits(item, season)) ? 100 : 70;
      const moodFit = moodScore(combination, mood, (key) => colour(key).neutral);
      // step 6 — weighted sum: colour 45%, style 22%, mood 20%, season 13%
      const score = Math.round(colourFit.score * 0.45 + styleFit * 0.22 + moodFit * 0.2 + seasonFit * 0.13);
      candidates.push({
        id: combination.map((item) => item.id).join('-'),
        items: combination,
        score,
        occasion,
        style,
        mood,
        season,
        notes: [...colourFit.notes,
          moodFit >= 95 ? `Matches a ${mood.toLowerCase()} mood` : `Leans ${mood.toLowerCase()}`, style === 'All' ? 'Mixes freely across styles' : styleFit >= 90 ? `Reads as ${style.toLowerCase()}` : `Close to ${style.toLowerCase()}`]
      });
    });
  });

  // Step 7: highest scoring first, and never two suggestions with the same base
  // (same top+bottom, or same dress+shoes).
  const seen = new Set();
  const suggestions = candidates
    .sort((a, b) => b.score - a.score)
    .filter((candidate) => {
      const key = candidate.items.slice(0, 2).map((item) => item.id).join('-');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);

  return { suggestions, missing: [] };
}