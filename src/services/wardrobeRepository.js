/**
 * WardrobeRepository — the CRUD layer over AppState.
 *
 * Every function is pure: it receives the current state and returns a NEW
 * state object. That keeps React re-renders predictable and makes the same
 * functions usable from any other front end.
 */

import { createBagItem, createClothingItem, createOutfit, createOutfitItem, createPlannerEntry } from '../models/index.js';
import { evaluateOutfit } from './colourMatchingService.js';

/* --------------------------------------------------- ClothingItem (CRUD) */

/** Add one clothing item to the wardrobe. */
export function addClothingItem(state, values) {
  const item = createClothingItem({ ...values, userId: state.user.id });
  return { ...state, clothingItems: [item, ...state.clothingItems] };
}

/** Patch an existing clothing item by id. */
export function updateClothingItem(state, id, patch) {
  return {
    ...state,
    clothingItems: state.clothingItems.map((item) => (item.id === id ? { ...item, ...patch } : item))
  };
}

/**
 * Delete a clothing item and cascade.
 * Only the outfits that CONTAINED the item are affected: they lose the join
 * record, and if what is left is no longer a complete look (checkLook) the
 * outfit is removed together with its planner entries. Outfits that never
 * used the item — including looks saved from the community, which have no
 * join records — are left untouched.
 */
export function deleteClothingItem(state, id) {
  const clothingItems = state.clothingItems.filter((item) => item.id !== id);
  const outfitItems = state.outfitItems.filter((link) => link.clothingItemId !== id);
  const affected = new Set(state.outfitItems.filter((link) => link.clothingItemId === id).map((link) => link.outfitId));
  const broken = new Set([...affected].filter((outfitId) => {
    const rest = outfitItems
      .filter((link) => link.outfitId === outfitId)
      .map((link) => clothingItems.find((item) => item.id === link.clothingItemId))
      .filter(Boolean);
    return checkLook(rest) !== '';
  }));
  return {
    ...state,
    clothingItems,
    outfitItems: outfitItems.filter((link) => !broken.has(link.outfitId)),
    outfits: state.outfits.filter((outfit) => !broken.has(outfit.id)),
    plannerEntries: state.plannerEntries.filter((entry) => !broken.has(entry.outfitId))
  };
}

/** Toggle the availability flag used by the generator's filter step. */
export function toggleAvailability(state, id) {
  const item = state.clothingItems.find((candidate) => candidate.id === id);
  return item ? updateClothingItem(state, id, { available: !item.available }) : state;
}

/* --------------------------------------------------------------- Outfits */

/**
 * Save a generated suggestion as an Outfit plus its OutfitItem join rows.
 * @param {object} state
 * @param {{items: object[], score: number, notes: string[], occasion: string, style: string}} suggestion
 * @param {string} [name]
 */
export function saveOutfit(state, suggestion, name) {
  const outfit = createOutfit({
    userId: state.user.id,
    name: name || suggestion.items.map((item) => item.name).join(' + '),
    occasion: suggestion.occasion,
    style: suggestion.style,
    score: suggestion.score,
    notes: suggestion.notes
  });
  const links = suggestion.items.map((item) =>
    createOutfitItem({ outfitId: outfit.id, clothingItemId: item.id })
  );
  return {
    ...state,
    outfits: [outfit, ...state.outfits],
    outfitItems: [...state.outfitItems, ...links],
    lastSavedOutfitId: outfit.id
  };
}

/** Delete an outfit, its join rows and its planner entries. */
export function deleteOutfit(state, outfitId) {
  return {
    ...state,
    outfits: state.outfits.filter((outfit) => outfit.id !== outfitId),
    outfitItems: state.outfitItems.filter((link) => link.outfitId !== outfitId),
    plannerEntries: state.plannerEntries.filter((entry) => entry.outfitId !== outfitId)
  };
}

/**
 * Resolve the clothing items of an outfit by walking the join table.
 * @returns {object[]}
 */
export function getOutfitItems(state, outfitId) {
  const ids = state.outfitItems.filter((link) => link.outfitId === outfitId).map((link) => link.clothingItemId);
  return ids
    .map((id) => state.clothingItems.find((item) => item.id === id))
    .filter(Boolean);
}

/* --------------------------------------------------------------- Planner */

/** Assign an outfit to a date; one entry per date (the newer one wins). */
export function setPlannerEntry(state, date, outfitId, note = '') {
  const entry = createPlannerEntry({ userId: state.user.id, outfitId, date, note });
  return {
    ...state,
    plannerEntries: [...state.plannerEntries.filter((existing) => existing.date !== date), entry]
  };
}

/** Remove whatever outfit is planned for a date. */
export function clearPlannerEntry(state, date) {
  return { ...state, plannerEntries: state.plannerEntries.filter((entry) => entry.date !== date) };
}

/** Update the user profile (name, undertone, preferences…). */
export function updateUser(state, patch) {
  return { ...state, user: { ...state.user, ...patch } };
}

/* ----------------------------------------------------------- Derived data */

/** Count of items per category — used by the dashboard summary. */
export function wardrobeSummary(state) {
  return state.clothingItems.reduce((totals, item) => {
    totals[item.category] = (totals[item.category] || 0) + 1;
    return totals;
  }, {});
}

/**
 * Search + filter the wardrobe for the Digital Wardrobe screen.
 * @param {object} state
 * @param {{query?: string, category?: string, style?: string, season?: string}} filters
 */
export function filterWardrobe(state, { query = '', category = 'All', style = 'All', season = 'All' } = {}) {
  const needle = query.trim().toLowerCase();
  return state.clothingItems.filter((item) => {
    if (needle && !`${item.name} ${item.color} ${item.category}`.toLowerCase().includes(needle)) return false;
    if (category !== 'All' && item.category !== category) return false;
    if (style !== 'All' && item.style !== style && item.style !== 'All') return false;
    if (season !== 'All' && item.season !== season && item.season !== 'All') return false;
    return true;
  });
}

/* ---------------------------------------------------- Favourites / likes */

/**
 * Toggle the favourite flag of an outfit. The "like" button on a generated
 * or saved outfit calls this — a liked outfit is a favourite outfit.
 */
export function toggleFavourite(state, outfitId) {
  return {
    ...state,
    outfits: state.outfits.map((outfit) =>
      outfit.id === outfitId ? { ...outfit, favourite: !outfit.favourite } : outfit)
  };
}

/** Publish (or unpublish) a saved outfit to the community feed. */
export function togglePublished(state, outfitId) {
  const outfit = state.outfits.find((candidate) => candidate.id === outfitId);
  if (!outfit) return state;
  const publishing = !outfit.published;
  const outfits = state.outfits.map((candidate) =>
    candidate.id === outfitId ? { ...candidate, published: publishing } : candidate);
  if (!publishing) {
    return { ...state, outfits, communityPosts: state.communityPosts.filter((post) => post.sourceOutfitId !== outfitId) };
  }
  const items = getOutfitItems(state, outfitId);
  const post = {
    id: 'post-' + outfitId,
    sourceOutfitId: outfitId,
    authorName: state.user.name,
    authorInitials: (state.user.name || '?').slice(0, 1).toUpperCase(),
    outfitName: outfit.name,
    occasion: outfit.occasion,
    style: outfit.style,
    category: items[0] ? items[0].category : 'Top',
    undertone: state.user.undertone,
    colors: items.map((item) => item.color),
    // The clothes themselves (photo + colour), so the feed shows real items.
    pieces: items.map((item) => ({ name: item.name, category: item.category, color: item.color, image: item.image || '' })),
    likes: 0,
    liked: false,
    following: false,
    mine: true
  };
  return { ...state, outfits, communityPosts: [post, ...state.communityPosts] };
}

/**
 * Like a community post. Liking adds the post's look straight into the
 * reader's favourite outfits (the requirement: "that button will transform
 * that outfit to favourite outfits directly").
 */
export function likePost(state, postId) {
  const post = state.communityPosts.find((candidate) => candidate.id === postId);
  if (!post) return state;
  const communityPosts = state.communityPosts.map((candidate) =>
    candidate.id === postId
      ? { ...candidate, liked: !candidate.liked, likes: candidate.likes + (candidate.liked ? -1 : 1) }
      : candidate);

  if (post.liked) {
    // Un-liking removes the copy that the like created.
    return {
      ...state,
      communityPosts,
      outfits: state.outfits.filter((outfit) => outfit.sourcePostId !== postId),
      outfitItems: state.outfitItems.filter((link) => link.outfitId !== 'fav-' + postId)
    };
  }

  const outfit = createOutfit({
    id: 'fav-' + postId,
    userId: state.user.id,
    name: post.outfitName,
    occasion: post.occasion,
    style: post.style,
    score: 0,
    notes: ['Saved from ' + post.authorName + ' in the community'],
    favourite: true
  });
  return { ...state, communityPosts, outfits: [{ ...outfit, sourcePostId: postId, colors: post.colors, pieces: post.pieces || [] }, ...state.outfits] };
}

/** Follow / unfollow every post by the same author. */
export function toggleFollow(state, authorName) {
  return {
    ...state,
    communityPosts: state.communityPosts.map((post) =>
      post.authorName === authorName ? { ...post, following: !post.following } : post)
  };
}

/**
 * Search + filter the community feed.
 * The search word is matched against the outfit name (per the requirement);
 * undertone defaults to the reader's own undertone.
 */
export function filterCommunity(state, { query = '', occasion = 'All', style = 'All', category = 'All', undertone = 'All' } = {}) {
  const needle = query.trim().toLowerCase();
  return state.communityPosts.filter((post) => {
    if (needle && !post.outfitName.toLowerCase().includes(needle)) return false;
    if (occasion !== 'All' && post.occasion !== occasion) return false;
    if (style !== 'All' && post.style !== style) return false;
    if (category !== 'All' && post.category !== category) return false;
    if (undertone !== 'All' && post.undertone !== undertone) return false;
    return true;
  });
}

/** Profile counters: items, favourites, days planned, likes, followers. */
export function profileStats(state) {
  const favourites = state.outfits.filter((outfit) => outfit.favourite).length;
  const mine = state.communityPosts.filter((post) => post.mine);
  return {
    items: state.clothingItems.length,
    favourites,
    planned: state.plannerEntries.length,
    likes: mine.reduce((sum, post) => sum + post.likes, 0),
    followers: state.communityPosts.filter((post) => post.following).length + mine.length * 3
  };
}

/* ------------------------------------------------ outfits built by hand */

/**
 * A look is wearable when it has Shoes plus either Top + Bottom or a Dress.
 * @returns {string} '' when valid, otherwise the message to show
 */
export function checkLook(items) {
  const has = (category) => items.some((item) => item.category === category);
  if (!has('Shoes')) return 'Add shoes to the look.';
  if (has('Dress') || (has('Top') && has('Bottom'))) return '';
  return 'A look needs a top + bottom, or a dress (plus shoes).';
}

/** Items of the wardrobe by id, in the given order. */
function pick(state, itemIds) {
  return itemIds.map((id) => state.clothingItems.find((item) => item.id === id)).filter(Boolean);
}

/**
 * Save an outfit the user put together from their own items.
 * It is scored like a generated look and goes straight to the favourites.
 * @param {{name: string, itemIds: string[], occasion: string, style: string}} values
 */
export function createCustomOutfit(state, { name, itemIds, occasion, style }) {
  const items = pick(state, itemIds);
  const { score, notes } = evaluateOutfit(items, state.user.undertone);
  const next = saveOutfit(state, { items, score, notes, occasion, style }, name || 'My outfit');
  return {
    ...next,
    outfits: next.outfits.map((outfit) =>
      outfit.id === next.lastSavedOutfitId ? { ...outfit, favourite: true, custom: true } : outfit)
  };
}

/**
 * Edit a saved outfit: change its name, occasion, style or swap its items.
 * The OutfitItem rows are replaced and the score is recalculated.
 */
export function updateOutfit(state, outfitId, { name, itemIds, occasion, style }) {
  const items = pick(state, itemIds);
  const { score, notes } = evaluateOutfit(items, state.user.undertone);
  return {
    ...state,
    outfits: state.outfits.map((outfit) => (outfit.id === outfitId
      ? { ...outfit, name: name || outfit.name, occasion, style, score, notes, pieces: undefined }
      : outfit)),
    outfitItems: [
      ...state.outfitItems.filter((link) => link.outfitId !== outfitId),
      ...items.map((item) => createOutfitItem({ outfitId, clothingItemId: item.id }))
    ]
  };
}

/** Remove one of the user's own community posts (the outfit itself stays). */
export function removePost(state, postId) {
  const post = state.communityPosts.find((candidate) => candidate.id === postId);
  if (!post || !post.mine) return state;
  return {
    ...state,
    communityPosts: state.communityPosts.filter((candidate) => candidate.id !== postId),
    outfits: state.outfits.map((outfit) =>
      outfit.id === post.sourceOutfitId ? { ...outfit, published: false } : outfit)
  };
}

/**
 * Automation: plan several days at once.
 * plans = [{ date, suggestion, name }] — each suggestion is saved as a
 * favourite outfit and put on its day (days that are already planned are
 * left untouched).
 */
export function autoPlanWeek(state, plans) {
  return plans.reduce((current, { date, suggestion, name }) => {
    if (current.plannerEntries.some((entry) => entry.date === date)) return current;
    const saved = saveOutfit(current, suggestion, name);
    const id = saved.lastSavedOutfitId;
    const withFav = { ...saved, outfits: saved.outfits.map((o) => (o.id === id ? { ...o, favourite: true } : o)) };
    return setPlannerEntry(withFav, date, id);
  }, state);
}

/* ---------------------------------------------------------- Shopping bag */

/** Add a product (from a shop link or a screenshot) to the shopping bag. */
export function addBagItem(state, values) {
  const item = createBagItem({ ...values, userId: state.user.id });
  return { ...state, bagItems: [item, ...(state.bagItems || [])] };
}

/** Patch a bag item by id (name, category, colour…). */
export function updateBagItem(state, id, patch) {
  return {
    ...state,
    bagItems: (state.bagItems || []).map((item) => (item.id === id ? { ...item, ...patch } : item))
  };
}

/** Remove a product from the bag. */
export function removeBagItem(state, id) {
  return { ...state, bagItems: (state.bagItems || []).filter((item) => item.id !== id) };
}

/**
 * "I bought it": the product leaves the bag and becomes a ClothingItem in the
 * wardrobe (style and season 'All', which the user can change later).
 */
export function bagItemBought(state, id) {
  const bag = (state.bagItems || []).find((item) => item.id === id);
  if (!bag) return state;
  const next = addClothingItem(state, {
    name: bag.name, category: bag.category, color: bag.color, image: bag.image, style: 'All', season: 'All'
  });
  return removeBagItem(next, id);
}