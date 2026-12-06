/**
 * Relationships (section 4.4):
 *   User 1 -- * ClothingItem
 *   User 1 -- * Outfit
 *   Outfit * -- * ClothingItem   (through OutfitItem)
 *   User 1 -- * PlannerEntry
 *   PlannerEntry * -- 1 Outfit
 *   User 1 -- * BagItem          (shopping bag: products not bought yet)
 */

/** Categories a clothing item can belong to. */
export const CATEGORIES = ['Top', 'Bottom', 'Dress', 'Shoes', 'Outerwear', 'Accessory'];

/**
 * A generated outfit is built on one of two bases:
 *   Top + Bottom + Shoes,  or  Dress + Shoes.
 */
export const REQUIRED_CATEGORIES = ['Top', 'Bottom', 'Shoes'];   // classic base
export const DRESS_BASE = ['Dress', 'Shoes'];                    // dress base

/** Optional categories the generator may add when the occasion suits them. */
export const OPTIONAL_CATEGORIES = ['Outerwear', 'Accessory'];

export const STYLES = ['Casual', 'Formal', 'Sporty', 'Classic'];

/**
 * Style choices shown in the generator and the Add-item form.
 * 'All' on an item = it goes with every style; 'All' in the generator = any style.
 */
export const STYLE_CHOICES = ['All', ...STYLES];
export const SEASONS = ['All', 'Summer', 'Winter', 'Spring', 'Autumn'];
export const OCCASIONS = ['EveryDay', 'University', 'Work', 'Gathering', 'Sport', 'Travel'];

/** Mood the user is dressing for â€” a second axis alongside style. */
export const MOODS = ['Bright', 'Calm', 'Bold', 'Soft', 'Energetic'];

/** Which base shape the generator should build. */
export const OUTFIT_SHAPES = ['Any', 'Separates', 'Dress'];
export const SHAPE_LABELS = { Any: 'Any', Separates: 'Top + bottom', Dress: 'Dress' };

/** Whether looks get an outerwear / accessory piece. */
export const EXTRAS_MODES = ['Include', 'Auto', 'None'];
export const EXTRAS_LABELS = { Include: 'Include accessories', Auto: 'Auto (by occasion)', None: 'No extras' };

/** Skin undertones used by the colour-matching service. */
export const UNDERTONES = ['Warm', 'Cool', 'Neutral'];

/**
 * Local calendar date as 'YYYY-MM-DD'.
 * Do NOT use toISOString() for dates: it converts to UTC, so in Saudi Arabia
 * (UTC+3) local midnight becomes the previous day and the planner shifts by one.
 */
export function localIso(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

/** Days used by the weekly planner, starting on Sunday (Saudi working week). */
export const WEEK_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Generate a short unique id.
 * crypto.randomUUID() is used when available, with a timestamp fallback.
 * @returns {string}
 */
export function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID().slice(0, 8);
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/**
 * @typedef {Object} User
 * @property {string} id
 * @property {string} name
 * @property {string} email
 * @property {'Warm'|'Cool'|'Neutral'} undertone
 * @property {{ favouriteStyle: string, community: boolean }} preferences
 */

/** Create a User record. @returns {User} */
export function createUser({ id = newId(), name = '', email = '', undertone = 'Neutral', preferences = {} } = {}) {
  return {
    id,
    name,
    email,
    undertone,
    preferences: { favouriteStyle: 'Casual', community: false, ...preferences }
  };
}

/**
 * @typedef {Object} ClothingItem
 * @property {string} id
 * @property {string} userId    owner (User 1 -- * ClothingItem)
 * @property {string} name
 * @property {string} category  one of CATEGORIES
 * @property {string} color     colour key, see services/colourMatchingService.js
 * @property {string} style     one of STYLES
 * @property {string} season    one of SEASONS
 * @property {string} image     data URL or remote URL; '' when none supplied
 * @property {boolean} available false hides the item from the generator (laundry etc.)
 * @property {string} createdAt  'YYYY-MM-DD' the item was added (for the 30-day reminder)
 */

/** Create a ClothingItem record. @returns {ClothingItem} */
export function createClothingItem({
  id = newId(), userId, name = '', category = 'Top', color = 'black',
  style = 'Casual', season = 'All', image = '', available = true, createdAt = localIso()
} = {}) {
  return { id, userId, name: name.trim(), category, color, style, season, image, available, createdAt };
}

/**
 * @typedef {Object} Outfit
 * @property {string} id
 * @property {string} userId
 * @property {string} name
 * @property {string} occasion
 * @property {string} style
 * @property {number} score      compatibility score kept for display (0-100)
 * @property {string[]} notes    human-readable reasons produced by the scorer
 * @property {boolean} favourite true when the user liked / saved the outfit
 * @property {boolean} published true when the outfit is shared to the community
 * @property {string} createdAt  ISO timestamp
 */

/** Create an Outfit record. @returns {Outfit} */
export function createOutfit({
  id = newId(), userId, name = 'Untitled outfit', occasion = 'University',
  style = 'Casual', mood = 'Calm', score = 0, notes = [],
  favourite = false, published = false, createdAt = new Date().toISOString()
} = {}) {
  return { id, userId, name, occasion, style, mood, score, notes, favourite, published, createdAt };
}

/**
 * A community post: an outfit shared by a user, with its author, like count
 * and follow state. Liking a post copies its outfit into the reader's
 * favourites (see wardrobeRepository.likePost).
 *
 * @typedef {Object} CommunityPost
 * @property {string} id
 * @property {string} authorName
 * @property {string} authorInitials  used as the avatar when no photo exists
 * @property {string} outfitName       a meaningful name, e.g. "Quiet campus morning"
 * @property {string} occasion
 * @property {string} style
 * @property {string} category         the lead category of the look
 * @property {string} undertone        the author's undertone
 * @property {string[]} colors         palette keys shown as swatches
 * @property {number} likes
 * @property {boolean} liked
 * @property {boolean} following
 * @property {boolean} mine            true for the reader's own published looks
 */
export function createCommunityPost({
  id = newId(), authorName = '', authorInitials = '', outfitName = '',
  occasion = 'University', style = 'Casual', category = 'Top', undertone = 'Neutral',
  colors = [], likes = 0, liked = false, following = false, mine = false, userId=''
} = {}) {
  return { id, authorName, authorInitials, outfitName, occasion, style, category, undertone, colors, likes, liked, following, mine };
}

/**
 * Join record implementing Outfit * -- * ClothingItem.
 * @typedef {Object} OutfitItem
 * @property {string} outfitId
 * @property {string} clothingItemId
 */

/** Create an OutfitItem join record. @returns {OutfitItem} */
export function createOutfitItem({ outfitId, clothingItemId }) {
  return { outfitId, clothingItemId };
}

/**
 * A product in the Shopping bag: something the user is thinking of buying,
 * added from a shop's product link or a screenshot. It is NOT part of the
 * wardrobe (the user does not own it yet); "I bought it" turns it into a
 * ClothingItem (see wardrobeRepository.bagItemBought).
 *
 * @typedef {Object} BagItem
 * @property {string} id
 * @property {string} userId     owner (User 1 -- * BagItem)
 * @property {string} name
 * @property {string} brand
 * @property {string} category   one of CATEGORIES
 * @property {string} color      palette key
 * @property {string} image      data URL of the product photo
 * @property {string} productUrl the shop's product page ('' for a screenshot)
 * @property {string} price      as shown by the shop, e.g. '129.00'
 * @property {string} currency   e.g. 'SAR'
 * @property {string} addedAt    'YYYY-MM-DD'
 */

/** Create a BagItem record. @returns {BagItem} */
export function createBagItem({
  id = newId(), userId, name = '', brand = '', category = 'Top', color = 'black', image = '',
  productUrl = '', price = '', currency = '', addedAt = localIso()
} = {}) {
  return {
    id, userId, name: String(name).trim(), brand: String(brand).trim(), category, color, image,
    productUrl, price: String(price || ''), currency: String(currency || ''), addedAt
  };
}

/**
 * @typedef {Object} PlannerEntry
 * @property {string} id
 * @property {string} userId
 * @property {string} outfitId
 * @property {string} date   ISO date (YYYY-MM-DD)
 * @property {string} note
 */

/** Create a PlannerEntry record. @returns {PlannerEntry} */
export function createPlannerEntry({ id = newId(), userId, outfitId, date, note = '' } = {}) {
  return { id, userId, outfitId, date, note };
}