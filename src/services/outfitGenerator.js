/**
 * OutfitGenerator — section 4.6 (Outfit Generation Logic).
 *
 * Rule-based, not machine-learned, so every suggestion can be explained.
 *
 *  1. Style fit      every piece gets a 0-100 fit for the wanted style. It comes
 *                    from the style saved on the piece AND from its name
 *                    ("running sneakers" reads sporty, "blazer" formal, "jeans"
 *                    casual, in English and Arabic). The occasion adds its own
 *                    style: Sport wants sporty pieces, Work formal, Gathering
 *                    classic. Pieces that clearly do not fit are left out
 *                    whenever the wardrobe has better ones.
 *  2. Shape          'Separates' = top + bottom + shoes, 'Dress' = dress + shoes,
 *                    'Any' = both, with at least one dress look when the
 *                    wardrobe has a dress.
 *  3. Score          colour 40% · style 30% · mood 15% · season 15%.
 *  4. Variety        the chosen looks avoid repeating the same pieces.
 *  5. New each time  `exclude` holds the looks already shown, so pressing
 *                    Generate again brings other looks; when all were shown
 *                    it starts again from the best (`cycled`).
 *  6. Extras         Winter: every look gets an outerwear piece.
 *                    Accessories: 'Include' = one per look, the one whose colour
 *                    and style match best (a different one per look when
 *                    possible); 'Auto' = for Work, Gathering and Travel only;
 *                    'None' = none.
 */

import { colour, evaluateOutfit } from './colourMatchingService.js';

/* ------------------------------------------------------------- style fit */

/** Styles close enough to stand in for each other. */
const STYLE_NEIGHBOURS = {
  Casual: ['Classic', 'Sporty'],
  Formal: ['Classic'],
  Sporty: ['Casual'],
  Classic: ['Formal', 'Casual']
};

/** The style an occasion asks for (none = the occasion does not decide it). */
const OCCASION_STYLE = { Sport: 'Sporty', Work: 'Formal', Gathering: 'Classic' };

/**
 * Words in a piece's name that tell its real style, in English and Arabic,
 * with how well that kind of piece fits each style. Checked in this order.
 */
const KINDS = [
  ['sporty', /sneaker|trainer|running|runner|jogger|track ?suit|tracksuit|legging|sweat ?pant|gym|athletic|training|sports? bra|jersey|windbreaker|\bcap\b|headband|nike|adidas|puma|reebok|asics|new balance|under armour|lululemon|gymshark|رياض|سنيكر|جري|ليقنز|ليجنز|لقنز|جوقر|جوغر|بدلة رياضية|تمارين/i,
    { Sporty: 100, Casual: 70, Classic: 20, Formal: 5 }],
  ['formal', /blazer|\bsuit\b|tailor|dress shirt|oxford|heel|pump|stiletto|\btie\b|pencil skirt|gown|evening|satin|silk|waistcoat|formal|بليزر|بدلة|كعب|رسمي|سهرة|ستان|حرير|قماش/i,
    { Formal: 100, Classic: 85, Casual: 35, Sporty: 5 }],
  ['jewel', /earring|necklace|bracelet|\bring\b|pendant|jewel|brooch|anklet|حلق|أقراط|اقراط|عقد|سوار|خاتم|مجوهرات|إسوارة|اسوارة|قلادة/i,
    { Classic: 95, Formal: 90, Casual: 65, Sporty: 10 }],
  ['casual', /jean|denim|t-?shirt|\btee\b|hoodie|sweatshirt|cargo|shorts|flip ?flop|slide|sandal|graphic|oversize|جينز|تيشيرت|تي شيرت|هودي|كارغو|كارقو|شورت|صندل|شبشب|اوفر ?سايز/i,
    { Casual: 100, Sporty: 40, Classic: 50, Formal: 15 }],
  ['classic', /trench|cardigan|knit|sweater|polo|loafer|ballet|chino|blouse|midi|pleat|shirt|coat|tote|كارديغان|كارديجان|تريكو|صوف|بلوز|قميص|معطف|ترنش|لوفر|ميدي|بليسيه|شنطة|حقيبة/i,
    { Classic: 100, Formal: 70, Casual: 75, Sporty: 20 }]
];

/** How well the style saved on a piece fits a wanted style (0-100). */
function declaredFit(itemStyle, wanted) {
  if (!itemStyle || itemStyle === 'All') return 85;
  if (itemStyle === wanted) return 100;
  if ((STYLE_NEIGHBOURS[wanted] || []).includes(itemStyle)) return 60;
  return 25;
}

/** The kind of piece its name shows (see KINDS), or null. */
function kindOf(item) {
  const text = `${item.name || ''} ${item.brand || ''}`;
  const hit = KINDS.find(([, words]) => words.test(text));
  return hit ? hit[2] : null;
}

/** Fit of one piece for one style: the saved style, corrected by its name. */
function affinity(item, wanted) {
  const saved = declaredFit(item.style, wanted);
  const kind = kindOf(item);
  return kind ? Math.round(saved * 0.45 + kind[wanted] * 0.55) : saved;
}

/**
 * The style a request asks for: the chosen style and the occasion's style.
 * @returns {{ fit: (item) => number, target: string|null }}
 */
function styleTarget(style, occasion) {
  const chosen = style && style !== 'All' ? style : null;
  const byOccasion = OCCASION_STYLE[occasion] || null;
  if (!chosen && !byOccasion) return { fit: () => 100, target: null, noticeStyle: null };
  if (!chosen) return { fit: (item) => affinity(item, byOccasion), target: byOccasion, noticeStyle: byOccasion };
  if (!byOccasion || byOccasion === chosen) return { fit: (item) => affinity(item, chosen), target: chosen, noticeStyle: chosen };
  // e.g. Casual for Sport: both count; Sport counts as much as the style.
  const share = occasion === 'Sport' ? 0.5 : 0.4;
  return {
    fit: (item) => Math.round(affinity(item, chosen) * (1 - share) + affinity(item, byOccasion) * share),
    target: chosen,
    noticeStyle: byOccasion   // what is missing is usually the occasion's kind of piece
  };
}

const GOOD = 70;   // clearly the wanted style
const OK = 50;     // close enough when nothing better exists

/**
 * The pieces of one category to build looks from.
 *  list      the best-fitting ones: the wanted style, or — only when the
 *            wardrobe has nothing better — close, then any pieces (`fallback`)
 *  wider     list + the close-enough ones, used once the best looks were all shown
 * strict: never fall back to pieces that do not fit (e.g. dresses for Sport).
 */
function candidates(list, fit, { max = 8, strict = false } = {}) {
  const scored = list.map((item) => ({ item, fit: fit(item) })).sort((a, b) => b.fit - a.fit);
  const good = scored.filter((x) => x.fit >= GOOD);
  const ok = scored.filter((x) => x.fit >= OK);
  const chosen = good.length ? good : ok.length || strict ? ok : scored;
  const wider = good.length ? ok : chosen;
  const items = (rows) => rows.slice(0, max).map((x) => x.item);
  return { list: items(chosen), wider: items(wider), fallback: !good.length && chosen.length > 0 };
}

/* ------------------------------------------------------- other scores */

function seasonFits(item, season) {
  return season === 'All' || item.season === 'All' || item.season === season;
}

/** Moods, as the colour character they favour. */
const MOOD_PREFERENCE = { Bright: 'vivid', Bold: 'vivid', Energetic: 'vivid', Calm: 'quiet', Soft: 'quiet' };

/** How well a look answers the requested mood (0-100). */
function moodScore(look, mood) {
  const want = MOOD_PREFERENCE[mood];
  if (!want) return 80;
  const neutrals = look.filter((item) => colour(item.color).neutral).length;
  const vivid = look.length - neutrals;
  if (want === 'vivid') return vivid >= 2 ? 100 : vivid === 1 ? 80 : 60;
  return neutrals >= look.length - 1 ? 100 : neutrals >= 1 ? 82 : 62;
}

/** Occasions where 'Auto' adds an accessory. */
const ACCESSORY_OCCASIONS = ['Work', 'Gathering', 'Travel'];

/** Pieces of a look, in a fixed order, as one key ("same look" = same key). */
const lookKey = (items) => items.map((item) => item.id).join('-');

/* --------------------------------------------------------------- main */

/**
 * Generate scored outfit suggestions.
 *
 * @param {object}   params
 * @param {object[]} params.items      the user's clothing items
 * @param {string}   params.occasion   EveryDay | University | Work | Gathering | Sport | Travel
 * @param {string}   params.style      All | Casual | Formal | Sporty | Classic
 * @param {string}   params.mood       see MOOD_PREFERENCE
 * @param {string}   params.season     'All' or a season (from the weather or the user)
 * @param {string}   params.shape      Any | Separates | Dress
 * @param {string}   params.extras     Include | Auto | None (accessories)
 * @param {string}   params.undertone  the user's undertone
 * @param {number}   [params.limit]    how many looks to return
 * @param {string[]} [params.exclude]  keys of looks already shown (see `key` on each suggestion)
 * @returns {{suggestions: object[], missing: string[], notices: object[], cycled: boolean}}
 *   missing  categories the wardrobe cannot supply for the chosen shape
 *   notices  things to tell the user, e.g. { code: 'winterNoOuterwear' }
 *   cycled   true when every look had been shown and the list started again
 */
export function generateOutfits({
  items, occasion = 'University', style = 'Casual', mood = 'Calm', season = 'All',
  shape = 'Any', extras = 'Auto', undertone = 'Neutral', limit = 4, exclude = []
}) {
  const { fit, target, noticeStyle } = styleTarget(style, occasion);
  const usable = items.filter((item) => item.available !== false && seasonFits(item, season));
  const of = (category) => usable.filter((item) => item.category === category);
  const notices = [];
  const fallbackCategories = new Set();
  const pickFrom = (category, options) => {
    const result = candidates(of(category), fit, options);
    if (result.fallback) fallbackCategories.add(category);
    return result;
  };
  const none = { list: [], wider: [] };

  // ---- 1-2. the pieces, and the shapes the user asked for.
  // With 'Any', a dress joins only when it suits the style (no evening dress for Sport).
  const wantSeparates = shape !== 'Dress';
  const wantDress = shape !== 'Separates';
  const topSet = wantSeparates ? pickFrom('Top') : none;
  const bottomSet = wantSeparates ? pickFrom('Bottom') : none;
  const dressSet = wantDress ? pickFrom('Dress', { strict: shape === 'Any' }) : none;
  const shoeSet = pickFrom('Shoes');
  const [tops, bottoms, dresses, shoes] = [topSet.list, bottomSet.list, dressSet.list, shoeSet.list];

  const missing = [];
  if (!shoes.length) missing.push('Shoes');
  if (shape === 'Dress') {
    if (!dresses.length) missing.push('Dress');
  } else if (shape === 'Separates' || !dresses.length) {
    if (!tops.length) missing.push('Top');
    if (!bottoms.length) missing.push('Bottom');
    if (shape === 'Any' && (!tops.length || !bottoms.length)) missing.push('or a Dress instead');
  }
  if (missing.length) return { suggestions: [], missing, notices, cycled: false };

  // ---- 3. every base look, scored
  const score = (look) => {
    const colourFit = evaluateOutfit(look, undertone);
    const styleFit = look.reduce((sum, item) => sum + fit(item), 0) / look.length;
    const seasonFit = look.every((item) => seasonFits(item, season)) ? 100 : 70;
    const moodFit = moodScore(look, mood);
    return {
      score: Math.round(colourFit.score * 0.4 + styleFit * 0.3 + moodFit * 0.15 + seasonFit * 0.15),
      colourNotes: colourFit.notes, styleFit, moodFit
    };
  };
  // Every base look from the wider sets; `best` = built only from the best-fitting pieces.
  const inBest = new Set([...tops, ...bottoms, ...dresses, ...shoes].map((item) => item.id));
  const bases = [];
  topSet.wider.forEach((top) => bottomSet.wider.forEach((bottom) => shoeSet.wider.forEach((shoe) => bases.push([top, bottom, shoe]))));
  dressSet.wider.forEach((dress) => shoeSet.wider.forEach((shoe) => bases.push([dress, shoe])));
  const ranked = bases
    .map((base) => ({
      base, key: lookKey(base), dress: base[0].category === 'Dress',
      best: base.every((item) => inBest.has(item.id)), ...score(base)
    }))
    .sort((a, b) => b.score - a.score);

  // ---- 5. leave out the looks already shown. The best-fitting looks come
  // first; then the close-enough ones; when all were shown, start again.
  const shown = new Set(exclude);
  const fresh = ranked.filter((look) => !shown.has(look.key));
  const used = new Map();
  const chosen = [];
  const reuse = (look) => look.base.reduce((sum, item) => sum + (used.get(item.id) || 0), 0);
  // ---- 4. choose varied looks: a piece already used costs points
  const fill = (pool) => {
    while (chosen.length < limit) {
      let best = null;
      let bestValue = -Infinity;
      pool.forEach((look) => {
        if (chosen.includes(look)) return;
        const value = look.score - 12 * reuse(look);
        if (value > bestValue) { best = look; bestValue = value; }
      });
      if (!best) return;
      chosen.push(best);
      best.base.forEach((item) => used.set(item.id, (used.get(item.id) || 0) + 1));
    }
  };
  fill(fresh.filter((look) => look.best));
  fill(fresh.filter((look) => !look.best));
  // Nothing (or not enough) new left: start again from the best looks.
  let cycled = false;
  if (chosen.length < limit && shown.size && chosen.length < ranked.length) {
    cycled = true;
    fill(ranked.filter((look) => look.best));
    fill(ranked);
  }
  // 'Any' with a suitable dress: at least one dress look.
  if (shape === 'Any' && chosen.length >= 2 && !chosen.some((look) => look.dress)) {
    const pool = cycled ? ranked : fresh;
    const dressLook = pool.find((look) => look.dress && !chosen.includes(look));
    if (dressLook) chosen[chosen.length - 1] = dressLook;
  }

  // ---- 6. extras: a warm layer in winter, an accessory when asked
  const winter = season === 'Winter';
  const outerwear = winter ? candidates(of('Outerwear'), fit).wider : [];
  if (winter && !outerwear.length) notices.push({ code: 'winterNoOuterwear' });
  const accessoriesAll = of('Accessory');
  const accessories = accessoriesAll.filter((item) => fit(item) >= OK);
  const wantAccessory = extras === 'Include' || (extras === 'Auto' && ACCESSORY_OCCASIONS.includes(occasion));
  if (extras === 'Include' && !accessoriesAll.length) notices.push({ code: 'noAccessory' });
  else if (extras === 'Include' && !accessories.length) notices.push({ code: 'noAccessoryStyle', style: noticeStyle });

  const usedExtra = new Map();
  /** The extra piece that makes this look best (a different one per look when possible). */
  const bestExtra = (look, options) => {
    let best = null;
    let bestValue = -Infinity;
    options.forEach((item) => {
      const value = score([...look, item]).score - 6 * (usedExtra.get(item.id) || 0);
      if (value > bestValue) { best = item; bestValue = value; }
    });
    if (best) usedExtra.set(best.id, (usedExtra.get(best.id) || 0) + 1);
    return best;
  };

  const suggestions = chosen.map((look) => {
    const pieces = [...look.base];
    const added = [];
    if (outerwear.length) { const layer = bestExtra(pieces, outerwear); pieces.push(layer); added.push('Warm layer for winter'); }
    if (wantAccessory && accessories.length) { const extra = bestExtra(pieces, accessories); pieces.push(extra); added.push('Accessory chosen to match the colours'); }
    const final = pieces.length === look.base.length ? look : score(pieces);
    const styleNote = !target ? 'Mixes freely across styles'
      : final.styleFit >= 85 ? `Reads as ${target.toLowerCase()}` : `Close to ${target.toLowerCase()}`;
    return {
      id: lookKey(pieces),
      key: look.key,
      items: pieces,
      score: final.score,
      occasion, style, mood, season,
      notes: [...final.colourNotes,
        final.moodFit >= 95 ? `Matches a ${mood.toLowerCase()} mood` : `Leans ${mood.toLowerCase()}`,
        styleNote, ...added]
    };
  });

  // Tell the user when a category had no piece in the wanted style.
  const shownCategories = ['Top', 'Bottom', 'Dress', 'Shoes'].filter((category) => fallbackCategories.has(category)
    && suggestions.some((s) => s.items.some((item) => item.category === category)));
  if (noticeStyle && shownCategories.length) notices.push({ code: 'styleFallback', style: noticeStyle, categories: shownCategories });
  if (cycled) notices.push({ code: 'cycled' });

  return { suggestions, missing: [], notices, cycled };
}