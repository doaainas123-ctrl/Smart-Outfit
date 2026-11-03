/**
 * ProductService — the Shopping bag's logic (no React, like the other services).
 *
 *  fetchProduct()     asks the server to read a shop's product page (POST /api/product)
 *  photoFromDataUrl() turns the downloaded photo into the app's standard 600x800 frame
 *  guessCategory()    "Linen shirt" -> 'Top', "Wide-leg jeans" -> 'Bottom', …
 *  matchingPieces()   wardrobe pieces whose colour goes well with a bag item
 *  suggestPieces()    the best wardrobe pieces to try the bag item on with
 *
 * Try links (Phase 2 — brands):
 *  captureTryLink()   reads #try=1&url=…&image=…&name=… when the app opens
 *  hasPendingTry()    true while a product from a try link is waiting
 *  takePendingTry()   hands that product to the Bag screen (once)
 *  productFromTryLink() loads its photo and details
 */
import { request } from './api.js';
import { prepareItemImage } from './imageService.js';
import { evaluateOutfit, scorePair } from './colourMatchingService.js';

/**
 * Read a product from a shop link.
 * @returns {Promise<{name, brand, price, currency, category, url, imageUrl, image}>}
 * @throws Error with .status 400 (bad link), 502 (shop blocked), 422 (no photo)
 */
export function fetchProduct(url) {
  return request('/api/product', { method: 'POST', body: { url: url.trim() } });
}

/** A downloaded photo (data URL) -> the standard 600x800 JPEG used for every item. */
export async function photoFromDataUrl(dataUrl) {
  const blob = await (await fetch(dataUrl)).blob();
  return prepareItemImage(new File([blob], 'product', { type: blob.type || 'image/jpeg' }));
}

/* ------------------------------------------------------------ category */

const words = (list) => new RegExp('\\b(' + list.join('|') + ')(es|s)?\\b', 'i');

/**
 * Checked in this order, so "shirt dress" is a Dress, "denim jacket" is
 * Outerwear and "tank top" is a Top. Arabic words are matched anywhere.
 */
const RULES = [
  ['Dress', words(['dress', 'gown', 'abaya', 'jumpsuit', 'playsuit', 'kaftan', 'caftan', 'jalabiya']), /فستان|فساتين|عباي|عباء|جمبسوت|قفطان|جلابي/],
  ['Outerwear', words(['jacket', 'coat', 'blazer', 'trench', 'parka', 'cardigan', 'puffer', 'gilet', 'overshirt', 'windbreaker', 'anorak', 'bomber']), /جاكيت|جاكت|معطف|بليزر|كارديغان|كارديجان|سترة/],
  // 'shorts' only in the plural, so "short-sleeve shirt" stays a Top
  ['Bottom', /\b(jeans?|trousers?|pants?|skirts?|shorts|leggings?|joggers?|chinos?|culottes?|sweatpants?)\b/i, /بنطلون|بنطال|جينز|تنورة|شورت|سروال/],
  ['Shoes', words(['shoe', 'sneaker', 'trainer', 'boot', 'sandal', 'heel', 'loafer', 'pump', 'slipper', 'mule', 'flat', 'clog', 'espadrille', 'slide', 'footwear']), /حذاء|أحذية|جزمة|صندل|كعب|سنيكرز/],
  ['Accessory', words(['bag', 'handbag', 'backpack', 'tote', 'clutch', 'belt', 'scarf', 'scarve', 'hat', 'beanie', 'watch', 'sunglass', 'necklace', 'earring', 'bracelet', 'wallet', 'shawl', 'hijab']), /حقيبة|شنطة|حزام|وشاح|قبعة|ساعة|نظارة|طرحة|شال|حجاب|سلسال|قلادة/],
  ['Top', words(['shirt', 't-shirt', 'tee', 'top', 'blouse', 'sweater', 'jumper', 'hoodie', 'sweatshirt', 'polo', 'tank', 'cami', 'camisole', 'bodysuit', 'tunic', 'vest', 'knit', 'pullover']), /قميص|بلوزة|تيشيرت|تي شيرت|كنزة|سويتر|هودي|توب/]
];

/**
 * Guess the category from the product name, then the shop's own category
 * text, then the link (shops put the product name in the URL).
 * @param {...string} texts
 * @returns {string} one of CATEGORIES ('Top' when nothing matches)
 */
export function guessCategory(...texts) {
  for (const text of texts) {
    const value = String(text || '').replace(/[-_/]+/g, ' ');
    const hit = RULES.find(([, latin, arabic]) => latin.test(value) || arabic.test(value));
    if (hit) return hit[0];
  }
  return 'Top';
}

/* ------------------------------------------- matching with the wardrobe */

/** Wardrobe pieces of another category whose colour goes well with the bag item. */
export function matchingPieces(bagItem, wardrobe) {
  return wardrobe.filter((item) => item.category !== bagItem.category
    && scorePair(bagItem.color, item.color).score >= 85);
}

/** Which categories complete a look around a piece of each category. */
const NEEDS = {
  Top: [['Bottom', 'Shoes']],
  Bottom: [['Top', 'Shoes']],
  Dress: [['Shoes']],
  Shoes: [['Top', 'Bottom'], ['Dress']],
  Outerwear: [['Top', 'Bottom', 'Shoes'], ['Dress', 'Shoes']],
  Accessory: [['Top', 'Bottom', 'Shoes'], ['Dress', 'Shoes']]
};

/**
 * Pick the wardrobe pieces that make the best look with the bag item:
 * for each missing category, the available piece with the best colour score.
 * Tries each possible base (separates or a dress) and keeps the better one.
 * @returns {object[]} the chosen wardrobe items (may be fewer if the wardrobe lacks a category)
 */
export function suggestPieces(bagItem, wardrobe, undertone) {
  const available = wardrobe.filter((item) => item.available !== false);
  const plans = (NEEDS[bagItem.category] || [[]]).map((categories) => {
    const picked = [];
    categories.forEach((category) => {
      const options = available.filter((item) => item.category === category);
      if (!options.length) return;
      const best = options
        .map((item) => ({ item, score: evaluateOutfit([bagItem, ...picked, item], undertone).score }))
        .sort((a, b) => b.score - a.score)[0];
      picked.push(best.item);
    });
    const complete = picked.length === categories.length;
    const score = picked.length ? evaluateOutfit([bagItem, ...picked], undertone).score : 0;
    return { picked, complete, score };
  });
  plans.sort((a, b) => (b.complete - a.complete) || (b.score - a.score));
  return plans[0].picked;
}

/* -------------------------------------------- try links (Phase 2: brands) */

const TRY_KEY = 'smartOutfit.pendingTry';
const TRY_FIELDS = ['url', 'image', 'name', 'brand', 'price', 'currency', 'category', 'color', 'ref'];

/**
 * Called once when the app opens. A shop's "Try on" button opens
 *   <app>/#try=1&url=<product page>&image=<photo>&name=…&brand=…&price=…&currency=…&category=…&color=…
 * The product details are after '#', so they are never sent to any server
 * (no server can block or log them). '?try=1&…' is accepted as well.
 * The product is kept in sessionStorage — so it survives sign-in and
 * onboarding — and the details are removed from the address bar.
 */
export function captureTryLink() {
  if (typeof window === 'undefined') return;
  const { pathname, search, hash } = window.location;
  const inHash = new URLSearchParams(hash.replace(/^#/, ''));
  const inQuery = new URLSearchParams(search);
  const params = inHash.has('try') ? inHash : inQuery.has('try') ? inQuery : null;
  if (!params) return;
  const product = {};
  TRY_FIELDS.forEach((key) => {
    const value = params.get(key);
    if (value) product[key] = value.trim().slice(0, 2000);
  });
  try { sessionStorage.setItem(TRY_KEY, JSON.stringify(product)); } catch { /* private mode: ignore */ }
  if (params === inHash) {
    window.history.replaceState(null, '', pathname + search);
  } else {
    ['try', ...TRY_FIELDS].forEach((key) => inQuery.delete(key));
    const rest = inQuery.toString();
    window.history.replaceState(null, '', pathname + (rest ? '?' + rest : '') + hash);
  }
}

/** True while a product from a try link is waiting to be shown. */
export function hasPendingTry() {
  try { return Boolean(sessionStorage.getItem(TRY_KEY)); } catch { return false; }
}

/** The waiting product (once — it is removed). */
export function takePendingTry() {
  try {
    const raw = sessionStorage.getItem(TRY_KEY);
    sessionStorage.removeItem(TRY_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const isWebLink = (value) => /^https?:\/\//i.test(value || '');
const sameOrigin = (value) => {
  try { return new URL(value, window.location.href).origin === window.location.origin; } catch { return false; }
};

/**
 * Load a try-link product: its photo in the app's standard frame + details.
 * A photo on this same site (the demo shop) is read by the browser; any other
 * goes through the server (POST /api/product), which also reads the page when
 * the link did not include the name or photo.
 * @throws Error with .status 400 (incomplete link), 422 (no photo), 502 (shop blocked)
 */
export async function productFromTryLink(link) {
  const url = isWebLink(link.url) ? link.url : '';
  let image;
  let details = {};
  if (link.image && sameOrigin(link.image)) {
    const response = await fetch(new URL(link.image, window.location.href));
    if (!response.ok) throw Object.assign(new Error('photo not found'), { status: 422 });
    const blob = await response.blob();
    image = await prepareItemImage(new File([blob], 'product', { type: blob.type || 'image/jpeg' }));
  } else {
    if (!url && !isWebLink(link.image)) throw Object.assign(new Error('incomplete try link'), { status: 400 });
    details = await request('/api/product', {
      method: 'POST',
      body: { url, image: link.image, name: link.name, brand: link.brand, price: link.price, currency: link.currency, category: link.category }
    });
    image = await photoFromDataUrl(details.image);
  }
  return {
    name: link.name || details.name || '',
    brand: link.brand || details.brand || '',
    price: link.price || details.price || '',
    currency: link.currency || details.currency || '',
    productUrl: url || details.url || '',
    image,
    category: link.category || '',
    categoryText: details.category || '',
    color: link.color || ''
  };
}