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
import { createCommunityPost, localIso } from '../models/index.js';
import { SAMPLE_POSTS } from '../data/sampleCommunity.js';

/**
 * Free Unsplash photos (free for commercial use) of single garments, by
 * category and colour, for the demo community posts: a top, a bottom and a
 * pair of shoes. '_' is used when there is no photo for that colour.
 */
const DEMO_PHOTOS = {
  "Top": {
    "white": "https://images.unsplash.com/photo-1581655353564-df123a1eb820?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "black": "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "navy": "https://images.unsplash.com/photo-1740711152088-88a009e877bb?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "blue": "https://images.unsplash.com/photo-1740711152088-88a009e877bb?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "grey": "https://images.unsplash.com/photo-1564584217132-2271feaeb3c5?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "_": "https://images.unsplash.com/photo-1603252109303-2751441dd157?fm=jpg&q=70&w=500&auto=format&fit=crop"
  },
  "Bottom": {
    "blue": "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "navy": "https://images.unsplash.com/photo-1602293589930-45aad59ba3ab?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "black": "https://images.unsplash.com/photo-1718252540617-6ecda2b56b57?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "red": "https://images.unsplash.com/photo-1590159983013-d4ff5fc71c1d?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "pink": "https://images.unsplash.com/photo-1590159983013-d4ff5fc71c1d?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "_": "https://images.unsplash.com/photo-1624378441864-6eda7eac51cb?fm=jpg&q=70&w=500&auto=format&fit=crop"
  },
  "Shoes": {
    "black": "https://images.unsplash.com/photo-1543508282-6319a3e2621f?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "white": "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "red": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "brown": "https://images.unsplash.com/photo-1549298916-b41d501d3772?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "camel": "https://images.unsplash.com/photo-1549298916-b41d501d3772?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "grey": "https://images.unsplash.com/photo-1491553895911-0055eca6402d?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "olive": "https://images.unsplash.com/photo-1539185441755-769473a23570?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "green": "https://images.unsplash.com/photo-1539185441755-769473a23570?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "pink": "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?fm=jpg&q=70&w=500&auto=format&fit=crop",
    "_": "https://images.unsplash.com/photo-1512374382149-233c42b6a83b?fm=jpg&q=70&w=500&auto=format&fit=crop"
  }
};
const DEMO_SHAPE = ['Top', 'Bottom', 'Shoes'];
const demoPhoto = (category, color) => (DEMO_PHOTOS[category] || DEMO_PHOTOS.Top)[color] || (DEMO_PHOTOS[category] || DEMO_PHOTOS.Top)._;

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
    renameItem: (item, question = 'Rename this item') => {
      const name = window.prompt(question, item.name);
      if (name && name.trim()) update(repository.updateClothingItem, item.id, { name: name.trim() });
    },

    /* outfits */
    likeSuggestion: (suggestion) => { ensureSaved(suggestion); },
    planSuggestion: (suggestion) => {
      const id = ensureSaved(suggestion);
      const date = localIso();
      setState((current) => repository.setPlannerEntry(current, date, id));
    },
    toggleFavourite: (id) => update(repository.toggleFavourite, id),
    createOutfit: (values) => update(repository.createCustomOutfit, values),
    editOutfit: (id, values) => update(repository.updateOutfit, id, values),
    removePost: (id) => update(repository.removePost, id),
    togglePublished: (id) => update(repository.togglePublished, id),
    deleteOutfit: (id) => update(repository.deleteOutfit, id),

    /* shopping bag */
    addBagItem: (values) => update(repository.addBagItem, values),
    updateBagItem: (id, patch) => update(repository.updateBagItem, id, patch),
    removeBagItem: (id) => update(repository.removeBagItem, id),
    bagItemBought: (id) => update(repository.bagItemBought, id),

    /* community */
    likePost: (id) => update(repository.likePost, id),
    toggleFollow: (author) => update(repository.toggleFollow, author),

    /* planner + profile */
    planOutfit: (date, outfitId, note) => update(repository.setPlannerEntry, date, outfitId, note),
    clearPlan: (date) => update(repository.clearPlannerEntry, date),
    autoPlanWeek: (plans) => update(repository.autoPlanWeek, plans),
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
      // Demo posts only have colours: show them as a real outfit —
      // top, bottom and shoes photos in those colours.
      : (post.colors || []).slice(0, 3).map((color, i) => ({
        color, name: '', category: DEMO_SHAPE[i],
        image: demoPhoto(DEMO_SHAPE[i], color)
      }))),
    /** Palette keys of an outfit — its own items, or those copied from a post. */
    outfitColors: (outfit) => {
      const items = repository.getOutfitItems(state, outfit.id);
      return items.length ? items.map((item) => item.color) : (outfit.colors || []);
    },
    filterWardrobe: (filters) => repository.filterWardrobe(state, filters),
    filterCommunity: (filters) => repository.filterCommunity(state, filters)
  };
}