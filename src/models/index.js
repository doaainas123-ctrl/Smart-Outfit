
/** Categories a clothing item can belong to. */
export const CATEGORIES = ['Top', 'Bottom', 'Shoes', 'Dress', 'Outerwear', 'Accessory'];

/** Categories that a generated outfit must always contain. */
export const REQUIRED_CATEGORIES = ['Top', 'Bottom','Shoes']||['dress', 'Shoes'];

/** Optional categories the generator may add when the occasion suits them. */
export const OPTIONAL_CATEGORIES = ['Outerwear', 'Accessory'];

export const STYLES = ['Casual', 'Formal', 'Sporty', 'Classic'];
export const SEASONS = ['All', 'Summer', 'Winter', 'Spring', 'Autumn'];
export const OCCASIONS = ['EveryDay','University','Work', 'Gathering', 'Travel', 'Sport'];

/** Mood the user is dressing for — a second axis alongside style. */
export const MOODS = ['Bright', 'Calm', 'Bold', 'Soft', 'Energetic'];

/** Skin undertones used by the colour-matching service. */
export const UNDERTONES = ['Warm', 'Cool', 'Neutral'];

/** Days used by the weekly planner, starting on Sunday (Saudi working week). */
export const WEEK_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID().slice(0, 8);
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** Create a User record*/
export function createUser({ id = newId(), name = '', email = '', undertone = 'Neutral', preferences = {} } = {}) {
  return {
    id,
    name,
    email,
    undertone,
    preferences: { favouriteStyle: 'Casual', community: false, ...preferences }
  };
}

/** Create a ClothingItem record*/
export function createClothingItem({
  id = newId(), userId, name = '', category = 'Top', color = 'black',
  style = 'Casual', season = 'All', image = '', available = true
} = {}) {
  return { id, userId, name: name.trim(), category, color, style, season, image, available };
}

/** Create an Outfit record*/
export function createOutfit({
  id = newId(), userId, name = 'Untitled outfit', occasion = 'EveryDay',
  style = 'Casual', mood = 'Calm', score = 0, notes = [],
  favourite = false, published = false, createdAt = new Date().toISOString()
} = {}) {
  return { id, userId, name, occasion, style, mood, score, notes, favourite, published, createdAt };
}

export function createCommunityPost({
  id = newId(), authorName = '', authorInitials = '', outfitName = '',
  occasion = 'University', style = 'Casual', category = 'Top', undertone = 'Neutral',
  colors = [], likes = 0, liked = false, following = false, mine = false
} = {}) {
  return { id, authorName, authorInitials, outfitName, occasion, style, category, undertone, colors, likes, liked, following, mine };
}

/** Create an OutfitItem join record*/
export function createOutfitItem({ outfitId, clothingItemId }) {
  return { outfitId, clothingItemId };
}

/** Create a PlannerEntry record*/
export function createPlannerEntry({ id = newId(), userId, outfitId, date, note = '' } = {}) {
  return { id, userId, outfitId, date, note };
}