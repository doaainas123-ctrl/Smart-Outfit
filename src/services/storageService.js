/**
 * StorageService — section 4.5 (Data Storage Design).
 *
 * The whole application state is serialized as JSON under a single
 * localStorage key. Every read/write in the application goes through this
 * module, so replacing localStorage with a REST API backed by PostgreSQL
 * later means rewriting this file only — no user-interface change.
 */

import { createUser } from '../models/index.js';

/** The single application key described in section 4.5. */
export const STORAGE_KEY = 'smartOutfit.v1';

/**
 * @typedef {Object} AppState
 * @property {import('../models/index.js').User} user
 * @property {import('../models/index.js').ClothingItem[]} clothingItems
 * @property {import('../models/index.js').Outfit[]} outfits
 * @property {import('../models/index.js').OutfitItem[]} outfitItems
 * @property {import('../models/index.js').PlannerEntry[]} plannerEntries
 * @property {import('../models/index.js').CommunityPost[]} communityPosts
 */

/** Empty state used on first run or when stored data cannot be parsed. */
export function emptyState() {
  return {
    user: createUser({ id: 'u1', name: 'Douaa', email: 'douaa@example.com', undertone: 'Warm' }),
    clothingItems: [],
    outfits: [],
    outfitItems: [],
    plannerEntries: [],
    communityPosts: []
  };
}

/** True when a localStorage implementation is reachable. */
function hasStorage() {
  try { return typeof localStorage !== 'undefined'; } catch { return false; }
}

/**
 * Read the persisted state.
 * Unknown or corrupt content never throws — the empty state is returned.
 * @returns {AppState}
 */
export function loadState() {
  const base = emptyState();
  if (!hasStorage()) return base;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    return { ...base, ...parsed, user: { ...base.user, ...(parsed.user || {}) } };
  } catch (error) {
    console.warn('[storageService] could not read state, starting fresh:', error);
    return base;
  }
}

/**
 * Persist the state. Quota errors are reported but never crash the UI.
 * @param {AppState} state
 */
export function saveState(state) {
  if (!hasStorage()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('[storageService] could not save state:', error);
  }
}

/** Remove all stored application data (used by "reset demo data"). */
export function clearState() {
  if (hasStorage()) localStorage.removeItem(STORAGE_KEY);
}
