# Architecture

## Layers

```
components/*.jsx      presentation only — no storage access
        ↓ props
hooks/useAppData.js   application state + one action per use case
        ↓ pure functions
services/wardrobeRepository.js   CRUD over AppState (pure, testable)
services/outfitGenerator.js      rule-based suggestions (section 4.6)
services/colourMatchingService.js colour + undertone rules
        ↓
services/storageService.js       JSON ⇄ localStorage, one key (section 4.5)
```

A component never touches `localStorage`, and a service never touches React.
That separation is what makes the storage swap of section 4.5 cheap.

## Application state (the JSON document that is persisted)

```json
{
  "user": { "id": "u1", "name": "Douaa", "undertone": "Warm", "preferences": {} },
  "clothingItems": [ { "id": "a1", "userId": "u1", "name": "White cotton shirt",
                       "category": "Top", "color": "white", "style": "Classic",
                       "season": "All", "image": "", "available": true } ],
  "outfits":        [ { "id": "o1", "userId": "u1", "name": "...", "occasion": "Work",
                        "style": "Classic", "score": 88, "notes": [], "createdAt": "..." } ],
  "outfitItems":    [ { "outfitId": "o1", "clothingItemId": "a1" } ],
  "plannerEntries": [ { "id": "p1", "userId": "u1", "outfitId": "o1",
                        "date": "2026-09-13", "note": "" } ],
  "communityPosts": [ { "id": "c1", "authorName": "Lama A.", "outfitName": "Quiet campus morning",
                        "occasion": "University", "style": "Casual", "category": "Top",
                        "undertone": "Warm", "colors": ["beige","brown","white"],
                        "likes": 34, "liked": false, "following": false, "mine": false } ]
}
```

`outfitItems` is the many-to-many join of section 4.4 and maps one-to-one onto
a future SQL table `outfit_item(outfit_id, clothing_item_id)`.

## Sequence — generate an outfit (Figure 4.5)

| # | From → To | Message |
| --- | --- | --- |
| 1 | User → OutfitGeneratorScreen | selects occasion, style, season; presses *Generate* |
| 2 | OutfitGeneratorScreen → useAppData | `generate(request)` |
| 3 | useAppData → OutfitGenerator | `generateOutfits({ items, undertone, ...request })` |
| 4 | OutfitGenerator → itself | `filterItems()` — availability, season, category, style order |
| 5 | OutfitGenerator → ColourMatchingService | `evaluateOutfit(combination, undertone)` per candidate |
| 6 | ColourMatchingService → OutfitGenerator | `{ score, notes }` |
| 7 | OutfitGenerator → OutfitGeneratorScreen | top-N suggestions sorted by score |
| 8 | User → useAppData | *Save outfit* → `saveOutfit()` → Outfit + OutfitItem rows |
| 9 | useAppData → StorageService | `saveState()` — JSON written to localStorage |

## Activity — add a clothing item (Figure 4.2)

open form → fill fields → validate name → `createClothingItem()` →
`addClothingItem()` → state update → `saveState()` → wardrobe grid re-renders.

## Activity — plan an outfit (Figure 4.4)

open planner → pick a day → choose a saved outfit → `setPlannerEntry()`
(replaces any existing entry for that date) → `saveState()`.

## Design decisions

- **Plain objects, not ES classes.** Records must be JSON-serializable for
  section 4.5; factory functions give the same guarantees with no
  (de)hydration step.
- **Pure repository functions.** `fn(state, args) → newState` keeps React
  renders predictable and lets the same logic run outside the browser in tests.
- **Rule-based generator.** Section 4.6 — transparent, explainable, testable.

## Like, favourite and publish

```
generated look ──Like/Add to plan──► saveOutfit() + favourite: true ──► Favourite outfits
favourite ──────Publish────────────► togglePublished() ──► CommunityPost (mine: true) ──► My community
community post ─Like──────────────► likePost() ──► a favourite Outfit copy in the reader's list
```

One rule holds everywhere: **a liked outfit is a favourite outfit**. The like
button never creates a second concept — `ensureSaved()` in `useAppData` makes
sure one suggestion becomes exactly one `Outfit` record however many times the
user presses Like or Add to plan.

## Planner week window

`Planner.jsx` keeps a `weekOffset` in component state; `weekDates(offset)`
returns the seven ISO dates of that week starting on Sunday, and the arrows
move the offset by ±1. Only the displayed range changes — `plannerEntries` is
keyed by absolute date, so past and future weeks keep their outfits.
