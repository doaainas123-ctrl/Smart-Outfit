/**
 * StorageService — section 4.5 (Data Storage Design).
 *
 * The application state is one JSON document per account.
 *  - localStorage always holds a copy (instant load, works offline).
 *  - With the database on (VITE_USE_DB=true) the document is also loaded
 *    from and saved to PostgreSQL through the API, which splits it into the
 *    normalised tables of server/schema.sql.
 * Every read/write in the app goes through this module, so the screens do
 * not know which storage is behind them.
 */

import { createUser } from '../models/index.js';
import { USE_API, request } from './api.js';

/** Base application key (section 4.5). */
export const STORAGE_KEY = 'smartOutfit.v1';

/** Session key written by authService — the signed-in account's email. */
const SESSION_KEY = 'smartOutfit.session.v1';

/**
 * The effective key: one store PER ACCOUNT ("smartOutfit.v1:mail@x.com"),
 * so every user keeps their own wardrobe, outfits, planner and preferences.
 * Without a session the base key is used.
 */
function storageKey() {
  try {
    const email = localStorage.getItem(SESSION_KEY);
    return email ? STORAGE_KEY + ':' + email : STORAGE_KEY;
  } catch { return STORAGE_KEY; }
}

/**
 * @typedef {Object} AppState
 * @property {import('../models/index.js').User} user
 * @property {import('../models/index.js').ClothingItem[]} clothingItems
 * @property {import('../models/index.js').Outfit[]} outfits
 * @property {import('../models/index.js').OutfitItem[]} outfitItems
 * @property {import('../models/index.js').PlannerEntry[]} plannerEntries
 * @property {import('../models/index.js').CommunityPost[]} communityPosts
 * @property {import('../models/index.js').BagItem[]} bagItems
 */

/** Empty state used on first run or when stored data cannot be parsed. */
export function emptyState() {
  return {
    user: createUser({ id: 'u1', name: 'Douaa', email: 'douaa@example.com', undertone: 'Warm' }),
    clothingItems: [],
    outfits: [],
    outfitItems: [],
    plannerEntries: [],
    communityPosts: [],
    bagItems: []
  };
}

/** Merge a stored/remote document over the empty state. */
function withDefaults(parsed) {
  const base = emptyState();
  return { ...base, ...parsed, user: { ...base.user, ...(parsed.user || {}) } };
}

/** True when a localStorage implementation is reachable. */
function hasStorage() {
  try { return typeof localStorage !== 'undefined'; } catch { return false; }
}

/**
 * Read the local copy of the state.
 * Unknown or corrupt content never throws — the empty state is returned.
 * @returns {AppState}
 */
export function loadState() {
  if (!hasStorage()) return emptyState();
  try {
    const raw = localStorage.getItem(storageKey());
    return raw ? withDefaults(JSON.parse(raw)) : emptyState();
  } catch (error) {
    console.warn('[storageService] could not read state, starting fresh:', error);
    return emptyState();
  }
}

/**
 * Save the local copy. Quota errors are reported but never crash the UI.
 * @param {AppState} state
 */
export function saveState(state) {
  if (!hasStorage()) return;
  try {
    localStorage.setItem(storageKey(), JSON.stringify(state));
  } catch (error) {
    console.warn('[storageService] could not save state locally:', error);
  }
}

/** Remove the local copy for the current account. */
export function clearState() {
  if (hasStorage()) localStorage.removeItem(storageKey());
}

/**
 * Load the signed-in account's state from PostgreSQL.
 * Resolves to null when the database is off.
 * @returns {Promise<AppState|null>}
 */
export async function loadRemoteState() {
  if (!USE_API) return null;
  return withDefaults(await request('/api/state'));
}

let saveTimer = null;

/**
 * Save the state to PostgreSQL. Debounced: rapid changes (typing a name)
 * become one request 600 ms after the last change.
 * @param {AppState} state
 */
export function saveRemoteState(state) {
  if (!USE_API) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    request('/api/state', { method: 'PUT', body: state })
      .catch((error) => console.warn('[storageService] could not save to the server:', error));
  }, 600);
}