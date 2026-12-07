# The Labyrinth of Alexandria — Client

Angular front end for **The Labyrinth of Alexandria**.

## Prerequisites

- **Node.js** `>=22.22.3` (or `>=24.15.0` / `>=26.0.0`, required by Angular CLI 22)
- **npm**

## Commands

```bash
npm install          # install dependencies
npm start            # dev server at http://localhost:4200
npm run build        # production build to dist/
npm test             # run unit tests (Vitest)
```

## Structure

- `src/app/core/` — API clients, HTTP utilities, state, audio, assets, and event helpers
- `src/app/features/` — feature views (`home`, `setup`, `game`)
- `src/app/shared/` — reusable components and TypeScript models
- `src/environments/` — environment configuration (`apiBaseUrl`)
- `public/assets/` — static audio and sprite assets served at `/assets/...`
