# Security System Bundle Builder

A React prototype of a four-step "build your security system" flow with a live review panel,
built as a recruitment take-home. An optional FastAPI service can serve the catalog; the
frontend falls back to its bundled copy when the API is unavailable. It runs locally and is not
hosted; checkout places no order.

## Differences from the design

- **Two-column layout from 1024 px.** The written brief asks for the builder and review side
  by side, so it takes precedence over the design's separate full-width 1440 px frame.
- **Sticky review panel (desktop) and a fixed checkout bar (below 1024 px)** are UX additions.
- **Default total is $209.87, not the design's $187.89.** The design's review figures for Wyze
  Cam Pan v3 contradict its own card price; every figure is calculated from catalog prices
  ($260.79 compare-at, $50.92 savings).
- **The plan has a review stepper capped at 1**, kept in sync with its card.
- **"Learn More"** opens a dialog built only from the product's catalog data.
- **Steps 2–4 reuse the product card** so the plan, sensors and accessory can be added and
  removed; the design shows those items only in the review panel.
- **Intermediate layouts** (tablet, narrow phones, wide screens) are interpolated.
- **The Sense Hub is removable** like any product; no dependency rule is enforced.
- **Font:** Manrope (OFL) replaces the design's commercial typefaces.
- **Checkout is a prototype;** saving is manual, to `localStorage` only.

## Features

- Data-driven accordion and cards; each colour has its own quantity; synced steppers.
- Derived pricing in integer cents (plan's first month and shipping included).
- Versioned save and restore with unsaved-changes and failed-save feedback.
- Keyboard operable, WCAG AA contrast, reduced motion, responsive from 320 px.

## Stack

React 19, TypeScript (strict), Vite 8, Tailwind CSS 4, Zustand, TanStack Query, Zod ·
optional Python FastAPI / Pydantic 2 API · Vitest, Testing Library, Playwright, axe-core,
pytest · ESLint, Prettier, Ruff.

## Prerequisites

Node.js 22.12+ (`.nvmrc`) with npm 10; Python 3.12 (3.13 also verified) for the optional API.

## Quick start (frontend only)

```sh
npm ci
npm run dev        # http://localhost:5173, uses the bundled catalog, no Python needed
npm run build      # type-checks and writes the static site to frontend/dist/
```

## Optional API and full stack

```sh
npm run setup:api  # once: creates backend/.venv with the pinned requirements
npm run dev:full   # API on http://127.0.0.1:8000 plus Vite pointed at it
```

The API allows `http://localhost:5173` and `http://127.0.0.1:5173` by default. If Vite starts
on another port (for example because 5173 is in use), add that origin to `CORS_ORIGINS`;
otherwise the browser blocks the request and the app falls back to the bundled catalog. See
[`backend/README.md`](backend/README.md).

## Environment

All optional; copy the `.env.example` files. No secrets are required.

| Variable            | Where            | Purpose                                                         |
| ------------------- | ---------------- | --------------------------------------------------------------- |
| `VITE_API_BASE_URL` | `frontend/.env*` | API origin, read at build time. Unset: standalone mode.         |
| `CORS_ORIGINS`      | `backend/.env`   | Comma-separated allowed browser origins (no wildcard).          |
| `CATALOG_PATH`      | `backend/.env`   | Catalog file served by the API (default `shared/catalog.json`). |

## Tests

```sh
npm run check            # Prettier, ESLint, type check, unit tests, build
npm run test:e2e:install # once: Playwright Chromium into node_modules
npm run test:e2e         # Playwright against a standalone production build
npm run test:e2e:api     # Playwright against the real API (needs setup:api)
npm run test:api         # pytest      ·   npm run lint:api   # Ruff
```

## Known limitations

- Targets current evergreen browsers (it uses CSS subgrid, container queries and
  `@starting-style`). End-to-end tests run in Chromium only, locally and in CI.
- No real screen-reader or physical-device testing: accessibility was checked with
  accessibility-tree assertions and axe, and mobile with browser emulation.
- Colour-chip touch areas are about 70 × 35 px (above the 24 px WCAG AA minimum, below 44 px).
- Switching steps closes the previous panel without animating it.
- The API setup accepts Python 3.12 and 3.13 only; newer versions are untested.

## Documentation

- [Architecture](documentation/architecture.md): structure, catalog, state, pricing, loading.
- [Engineering decisions](documentation/engineering-decisions.md): decisions and trade-offs.
- [Testing](documentation/testing.md): test suites, coverage and latest results.

## Assets and license

This repository is not affiliated with, or endorsed by, any brand it shows. The runtime images
in `frontend/public/images/` and the product names and copy in `shared/catalog.json` were
supplied with the assessment design and are included only so the prototype renders as
designed. Wyze and the product names, images and logos are the property of their respective
rights holders. This notice is an attribution, not a licence: it grants no right to reuse or
redistribute these assets. Manrope is used under the SIL Open Font License 1.1; the favicon and
inline UI glyphs are original to this project.

UNLICENSED. All rights reserved; not licensed for reuse.
