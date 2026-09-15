# Managing the source code

## Repository setup

```bash
cd smart-outfit
git init
git add .
git commit -m "chore: initial Smart Outfit prototype (Chapter 4)"
git branch -M main
git remote add origin https://github.com/<user>/smart-outfit.git
git push -u origin main
```

`node_modules/` and `dist/` are already excluded by `.gitignore`, so only
source is versioned.

## Branches

| Branch | Purpose |
| --- | --- |
| `main` | always runs; what is demonstrated to the supervisor |
| `develop` | integration branch for the current milestone |
| `feature/<name>` | one feature, e.g. `feature/weekly-planner` |
| `fix/<name>` | a defect fix |

```bash
git switch -c feature/colour-scoring
# ... work ...
git add -p && git commit -m "feat(colour): weight undertone at 40%"
git switch develop && git merge --no-ff feature/colour-scoring
```

## Commit messages (Conventional Commits)

`<type>(<scope>): <imperative summary>` — types: `feat`, `fix`, `docs`,
`refactor`, `test`, `chore`. Examples:

```
feat(wardrobe): filter items by season
fix(planner): keep one entry per date
docs(chapter4): document the scoring formula
```

One logical change per commit; never commit a build output or a screenshot of
code.

## Tags and milestones

```bash
git tag -a v0.1-chapter4 -m "Chapter 4 prototype: wardrobe, generator, planner"
git push --tags
```

Tag each report milestone so the exact code discussed in a chapter can be
recovered later.

## Review checklist before merging

1. `npm run build` succeeds.
2. Every new service function has a JSDoc block.
3. No `localStorage` call outside `services/storageService.js`.
4. No hard-coded colour, font or spacing value — use the `var(--*)` tokens.
5. `README.md` / `docs/` updated when behaviour changed.
