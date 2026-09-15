# Smart Outfit

Web-based outfit coordination system — prototype implementation of Chapter 4
of the TM471 report (*Smart Outfit*, Arab Open University – Saudi Arabia).

The application gives the user a **digital wardrobe**, generates **scored
outfit suggestions** with a rule-based engine, and lets the user save outfits
and assign them to days in a **weekly planner**. All data is persisted in the
browser's `localStorage` under one JSON key (section 4.5), behind a storage
service so a PostgreSQL/REST backend can replace it later without touching
the interface.

---

## 1. Run it

```bash
cd smart-outfit
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build
```

Requires Node.js 18 or newer. Open the folder in VS Code — recommended
extensions: ESLint, Prettier, "ES7+ React snippets".

## 2. Screens

| Screen | File | What it holds |
| --- | --- | --- |
| Home | `components/Home.jsx` | wardrobe collage on the left, "Same clothes / New possibilities" on the right, four counters |
| Wardrobe | `components/Wardrobe.jsx` | clothing items, *Add new item* form, filters (search, category, style, season) |
| Outfit | `components/OutfitScreen.jsx` | "A good day to get dressed", the *Your next outfit, waiting!!* generate box (style · mood · occasion), then each look with **Clothing items** (each with *Edit*), **Like** and **Add to plan**; favourites below |
| Community | `components/Community.jsx` | search by outfit name + Occasion / Style / Category / Undertone (pre-set to the user's own); each post has the author avatar, *Follow*, the named look and a *Like* that copies it into favourites |
| Planner | `components/Planner.jsx` | one week with ← → arrows and a `1/9/2026 – 7/9/2026` label, plus the closing line |
| Profile | `components/ProfileScreen.jsx` | photo, name, email, undertone; counters for items, favourites, days planned, likes, followers; *My community* |

## 3. Source tree

```
smart-outfit/
├── index.html                  HTML shell, mounts #root
├── package.json / vite.config.js
├── docs/ARCHITECTURE.md        class map, data flow, sequence walkthrough
├── docs/SOURCE-CONTROL.md      branching, commit convention, workflow
└── src/
    ├── main.jsx                React entry point
    ├── App.jsx                 screen router (the 7 screens of Table 4.2)
    ├── theme.css               design tokens (vendored, do not edit)
    ├── app.css                 layout only — every value comes from tokens
    ├── models/index.js         User, ClothingItem, Outfit, OutfitItem, PlannerEntry
    ├── services/
    │   ├── storageService.js         localStorage JSON persistence (4.5)
    │   ├── wardrobeRepository.js     pure CRUD over the application state
    │   ├── colourMatchingService.js  colour + undertone rules
    │   └── outfitGenerator.js        the 8 generation steps of 4.6
    ├── hooks/useAppData.js     single state container + actions
    ├── data/sampleWardrobe.js  demo items seeded on first run
    └── components/             Home, Wardrobe, OutfitScreen, Community,
                                Planner, ProfileScreen + ClothingItemForm
```

## 4. Classes implemented (Table 4.1)

| Report class | Where it lives | Notes |
| --- | --- | --- |
| User | `models/index.js` → `createUser` | id, name, email, undertone, preferences |
| ClothingItem | `models/index.js` → `createClothingItem` | + `available` flag used by the generator filter |
| Outfit | `models/index.js` → `createOutfit` | stores the compatibility score and its reasons |
| OutfitItem | `models/index.js` → `createOutfitItem` | join record for Outfit * — * ClothingItem |
| PlannerEntry | `models/index.js` → `createPlannerEntry` | one entry per date |
| CommunityPost | `models/index.js` → `createCommunityPost` | a shared outfit + author, likes, follow state |
| OutfitGenerator | `services/outfitGenerator.js` | `generateOutfits()`, `filterItems()` |
| ColourMatchingService | `services/colourMatchingService.js` | `scorePair()`, `scoreUndertone()`, `evaluateOutfit()` |

Relationships (section 4.4) are enforced by the repository: deleting a
clothing item cascades to `outfitItems`, and deleting an outfit cascades to
its planner entries.

## 5. Main functionalities

1. **Add / edit / delete clothing items** — `DigitalWardrobe.jsx`,
   `ClothingItemForm.jsx`, `wardrobeRepository.addClothingItem` (Fig 4.2).
2. **Search and filter the wardrobe** — `wardrobeRepository.filterWardrobe`.
3. **Generate outfits** — `outfitGenerator.generateOutfits` (Fig 4.3, 4.5).
4. **Score colour compatibility** — `colourMatchingService.evaluateOutfit`:
   60 % colour harmony over all pairs + 40 % undertone fit.
5. **Save an outfit** — `wardrobeRepository.saveOutfit` writes the Outfit and
   its OutfitItem rows.
6. **Weekly planner** — `WeeklyPlanner.jsx` + `setPlannerEntry` (Fig 4.4).
7. **Like = favourite** — `toggleFavourite` / `likePost`: liking a generated
   look or a community post puts it straight into the favourite outfits.
8. **Community feed** — `filterCommunity`, `toggleFollow`, `togglePublished`;
   publishing a favourite adds it to the feed and to *My community*.
9. **Profile / undertone** — `ProfileScreen.jsx`; the undertone drives every
   later suggestion score and the default community filter.

## 6. Scoring formula

```
colourScore  = 0.6 · mean(pairScore for every colour pair) + 0.4 · undertoneFit
outfitScore  = round(0.45 · colourScore + 0.22 · styleFit + 0.20 · moodFit + 0.13 · seasonFit)
```

Mood: a bright / bold / energetic mood rewards two or more saturated
colours; a calm / soft mood rewards neutrals.

Pair scores: tonal 90, neutral anchor 88, analogous (≤40°) 92,
complementary (≥150°) 85, competing hues (60–120°) 55, otherwise 70.

## 7. Next steps

- Replace `storageService` with a REST client over PostgreSQL tables.
- Add unit tests for `colourMatchingService` and `outfitGenerator` (Vitest).
- Image hosting instead of data-URL images (the colour blocks in the UI are
  placeholders for real item photographs).
- A real community service: posts, follows and likes over HTTP instead of the
  seeded feed in `data/sampleCommunity.js`.
- Cosmetics / make-up coordination module for female users (section 4.2).
