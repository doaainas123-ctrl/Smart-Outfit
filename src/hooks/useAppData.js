/**
 * useAppData — the single state container of the application.
 *
 * Owns the AppState loaded from storageService, exposes one action per use
 * case (wardrobe CRUD, generate, like, plan, community, profile) and writes
 * every change back to localStorage. Components stay presentational.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadState, saveState, clearState, loadRemoteState, saveRemoteState } from '../services/storageService.js';
import { USE_API } from '../services/api.js';
import { currentUser } from '../services/authService.js';
import * as repository from '../services/wardrobeRepository.js';
import { generateOutfits } from '../services/outfitGenerator.js';
import { colour } from '../services/colourMatchingService.js';
import { createCommunityPost } from '../models/index.js';
import { SAMPLE_POSTS } from '../data/sampleCommunity.js';

/**
 * Seed only the demo community feed when it is empty. The wardrobe is NOT
 * seeded: a new user starts with an empty wardrobe and adds their own items.
 */
function seed(state) {
  let next = state;
  if (!next.communityPosts.length) {
    next = { ...next, communityPosts: SAMPLE_POSTS.map((post) => createCommunityPost(post)) };
  }
  return next;
}

export function useAppData() {
  const [state, setState] = useState(() => seed(loadState()));

  // With the database on, nothing is sent to the server until this account's
  // state has been fetched, so a stale local copy can't overwrite it.
  const remoteReady = useRef(!USE_API);

  // Save on every change: localStorage always (section 4.5), PostgreSQL when on.
  useEffect(() => {
    saveState(state);
    if (remoteReady.current) saveRemoteState(state);
  }, [state]);

  /** Load the signed-in account's data (from PostgreSQL when the database is on). */
  const pull = useCallback(() => {
    setState(seed(loadState()));
    if (!USE_API) return;
    remoteReady.current = false;
    if (!currentUser()) return;
    loadRemoteState()
      .then((remote) => { remoteReady.current = true; setState(seed(remote)); })
      .catch((error) => console.warn('[useAppData] could not load from the server:', error));
  }, []);

  // First load (e.g. a page refresh while signed in): fetch from the database.
  useEffect(() => { if (USE_API) pull(); }, [pull]);

  /** Apply a pure repository function: update(fn, ...args) */
  const update = useCallback((fn, ...args) => setState((current) => fn(current, ...args)), []);

  /**
   * Save a suggestion once and mark it favourite, so Like and Add-to-plan
   * operate on the same Outfit record instead of duplicating it.
   * @returns {string} the outfit id
   */
  const ensureSaved = useCallback((suggestion) => {
    let id = null;
    setState((current) => {
      const existing = current.outfits.find((outfit) => outfit.suggestionId === suggestion.id);
      if (existing) { id = existing.id; return current; }
      const next = repository.saveOutfit(current, suggestion, suggestion.name);
      id = next.lastSavedOutfitId;
      return {
        ...next,
        outfits: next.outfits.map((outfit) =>
          outfit.id === id ? { ...outfit, suggestionId: suggestion.id, favourite: true } : outfit)
      };
    });
    return id;
  }, []);

  const actions = useMemo(() => ({
    /* wardrobe */
    addItem: (values) => update(repository.addClothingItem, values),
    updateItem: (id, patch) => update(repository.updateClothingItem, id, patch),
    deleteItem: (id) => update(repository.deleteClothingItem, id),
    toggleAvailability: (id) => update(repository.toggleAvailability, id),
    /** Inline "Edit" on an item inside a suggestion — rename in place. */
    renameItem: (item) => {
      const name = window.prompt('Rename this item', item.name);
      if (name && name.trim()) update(repository.updateClothingItem, item.id, { name: name.trim() });
    },

    /* outfits */
    likeSuggestion: (suggestion) => { ensureSaved(suggestion); },
    planSuggestion: (suggestion) => {
      const id = ensureSaved(suggestion);
      const date = new Date().toISOString().slice(0, 10);
      setState((current) => repository.setPlannerEntry(current, date, id));
    },
    toggleFavourite: (id) => update(repository.toggleFavourite, id),
    createOutfit: (values) => update(repository.createCustomOutfit, values),
    editOutfit: (id, values) => update(repository.updateOutfit, id, values),
    removePost: (id) => update(repository.removePost, id),
    togglePublished: (id) => update(repository.togglePublished, id),
    deleteOutfit: (id) => update(repository.deleteOutfit, id),

    /* community */
    likePost: (id) => update(repository.likePost, id),
    toggleFollow: (author) => update(repository.toggleFollow, author),

    /* planner + profile */
    planOutfit: (date, outfitId, note) => update(repository.setPlannerEntry, date, outfitId, note),
    clearPlan: (date) => update(repository.clearPlannerEntry, date),
    updateUser: (patch) => update(repository.updateUser, patch),
    /** Re-read the store — call after sign-in/out, when the account (and so
        the storage key) changes, so each user sees their own data. */
    reload: pull,
    reset: () => { clearState(); setState(seed(loadState())); }
  }), [update, ensureSaved, pull]);

  /** Run the generator against the current wardrobe. */
  const generate = useCallback(
    (request) => generateOutfits({ items: state.clothingItems, undertone: state.user.undertone, limit: 3, ...request }),
    [state.clothingItems, state.user.undertone]
  );

  return {
    state,
    actions,
    generate,
    /** Hex of a palette key — the colour blocks that stand in for photographs. */
    hex: (key) => colour(key).hex,
    stats: repository.profileStats(state),
    summary: repository.wardrobeSummary(state),
    myPosts: state.communityPosts.filter((post) => post.mine),
    getOutfitItems: (outfitId) => repository.getOutfitItems(state, outfitId),
    /**
     * What to draw for a community post or a look saved from one:
     * its pieces (with photos) when known, otherwise colour-only pieces.
     */
    postPieces: (post) => (post.pieces && post.pieces.length
      ? post.pieces
      : (post.colors || []).map((color) => ({ color, image: '', name: '' }))),
    /** Palette keys of an outfit — its own items, or those copied from a post. */
    outfitColors: (outfit) => {
      const items = repository.getOutfitItems(state, outfit.id);
      return items.length ? items.map((item) => item.color) : (outfit.colors || []);
    },
    filterWardrobe: (filters) => repository.filterWardrobe(state, filters),
    filterCommunity: (filters) => repository.filterCommunity(state, filters)
  };
}