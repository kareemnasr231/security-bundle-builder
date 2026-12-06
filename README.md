# Security System Bundle Builder

A React prototype of a multi-step "build your security system" flow, built as a frontend
take-home for a recruitment assessment. Shoppers choose cameras, a monitoring plan, sensors and
accessories in a four-step accordion, and a live review panel shows the selected items,
quantities, pricing and savings. The UI reproduces the supplied Figma design.

The frontend is self-contained and renders from a JSON catalog. As the optional bonus, a small
FastAPI service can serve the same catalog; the frontend falls back to its bundled copy if the
API is unavailable.

> **Status:** assessment prototype, not affiliated with any brand shown. Checkout is a
> confirmation dialog only; no payment or order is placed.

## Contents

- [Features](#features)
- [Technology](#technology)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Testing and performance](#testing-and-performance)
- [Architecture](#architecture)
- [Engineering decisions](#engineering-decisions)
- [Final UX improvements](#final-ux-improvements)
- [Design decisions and trade-offs](#design-decisions-and-trade-offs)
- [Assumptions](#assumptions)
- [Known limitations](#known-limitations)
- [Deployment](#deployment)
- [Continuous integration](#continuous-integration)
- [Assets and attribution](#assets-and-attribution)
- [License](#license)

## Features

- **Four-step accordion:** cameras, plan, sensors, extra protection. Step 1 is open on load,
  at most one step is open at a time, an open step can be collapsed, and each step's "Next"
  button opens and focuses the following step (the last one moves focus to the review panel).
- **Step headers** show "STEP X OF 4", an icon, the title, a chevron and the number of
  distinct products selected in that step.
- **Data-driven product cards:** every card, variant chip, badge and price comes from one
  JSON catalog. There is no per-product JSX.
- **Variant-level quantities:** each colour of a product has its own quantity. Switching
  colour changes which quantity the card edits; it never changes another colour's quantity.
- **Live review panel:** grouped as Cameras, Sensors, Accessories and Plan, with a thumbnail,
  name, colour, quantity stepper and line price for each selected item. Card and review
  steppers stay in sync, and a line disappears when its quantity reaches zero.
- **Derived pricing:** total due today, compare-at total, savings, shipping and the monthly
  plan are calculated from the configuration on every change.
- **Save for later:** an explicit button stores the configuration in `localStorage` and the
  app restores it on the next visit. Nothing is saved automatically.
- **Checkout confirmation:** an accessible modal summary of the order, including an empty
  state. It does not take payment.
- **Responsive layouts** from 320 px phones to wide desktops, with no horizontal overflow
  (see [Final UX improvements](#final-ux-improvements)).
- **Accessibility:** keyboard operable throughout, ARIA radio groups for colour chips, live
  announcements for quantity and save changes, managed focus for "Next", line removal and the
  dialog, and WCAG AA text contrast.
- **Optional catalog API** (FastAPI) with schema parity, CORS restricted to configured
  origins, and automatic frontend fallback.

## Technology

| Area     | Tools                                                                          |
| -------- | ------------------------------------------------------------------------------ |
| Frontend | React 19, TypeScript (strict), Vite 8, Tailwind CSS 4                          |
| State    | Zustand (configuration store), TanStack Query (catalog loading)                |
| Data     | Zod schema validation, shared JSON catalog                                     |
| Backend  | Python 3.12, FastAPI, Pydantic 2, Uvicorn (optional)                           |
| Testing  | Vitest, React Testing Library, Playwright, axe-core, pytest                    |
| Quality  | ESLint (type-aware), Prettier, Ruff                                            |
| Font     | Manrope Variable, self-hosted through `@fontsource-variable/manrope` (OFL-1.1) |

There are no other runtime dependencies: no UI kit, animation library or CSS-in-JS.

## Getting started

### Prerequisites

- **Node.js 22.12 or later** (see `.nvmrc`) with npm 10.
- **Python 3.12**, only for the optional API. The setup script uses `py -3.12` on Windows,
  `python3.12` elsewhere, or the interpreter in `$PYTHON`.

### Install

```sh
npm ci
```

The repository is an npm workspace: the root `package.json` holds the commands below and the
frontend lives in `frontend/`.

### Run the frontend (standalone)

```sh
npm run dev
```

Open the URL Vite prints (normally <http://localhost:5173>). Standalone mode uses the bundled
catalog and makes no network requests for data. Python is not required.

### Run with the optional API

```sh
npm run setup:api   # once: creates backend/.venv and installs the pinned requirements
npm run dev:full    # API on http://127.0.0.1:8000 plus the Vite dev server pointed at it
```

The API allows `http://localhost:5173` and `http://127.0.0.1:5173` by default. If Vite starts
on another port (for example because 5173 is already in use), add that frontend origin to
`CORS_ORIGINS` (see [Environment variables](#environment-variables)); otherwise the browser
blocks the API request and the app falls back to the bundled catalog.

`dev:full` stops both processes when either one exits or when you press Ctrl+C. To run the
API on its own, use `npm run dev:api`; its OpenAPI documentation is at
<http://127.0.0.1:8000/docs>. More detail is in [`backend/README.md`](backend/README.md).

### Production build

```sh
npm run build     # type-checks, then writes the static site to frontend/dist/
npm run preview   # serves the build locally
```

The build is a static site with no server requirement. To build an API-backed version, set
`VITE_API_BASE_URL` at build time (see below) and allow the site's origin in the API's
`CORS_ORIGINS`.

## Environment variables

All three are optional. Copy the `.env.example` files to use them; real `.env` files are
gitignored. No secrets are required anywhere in the project.

| Variable            | Where                                 | Default                                           | Purpose                                                                              |
| ------------------- | ------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `VITE_API_BASE_URL` | `frontend/.env.local` or build env    | unset (standalone)                                | Origin of the catalog API, e.g. `http://127.0.0.1:8000`. Read at build time by Vite. |
| `CORS_ORIGINS`      | `backend/.env` or process environment | `http://localhost:5173,http://127.0.0.1:5173`     | Comma-separated browser origins allowed to call the API. A wildcard is rejected.     |
| `CATALOG_PATH`      | `backend/.env` or process environment | `../shared/catalog.json` (relative to `backend/`) | Catalog file served by the API.                                                      |

## Testing and performance

| Command                    | What it runs                                                                    |
| -------------------------- | ------------------------------------------------------------------------------- |
| `npm run check`            | Prettier check, ESLint, type check, unit tests and production build, in order   |
| `npm test`                 | Vitest unit and integration tests                                               |
| `npm run test:e2e:install` | Downloads Playwright's Chromium into `node_modules` (once)                      |
| `npm run test:e2e`         | Playwright against a fresh standalone production build                          |
| `npm run test:e2e:api`     | Playwright against the real API and an API-configured build (needs `setup:api`) |
| `npm run test:api`         | pytest for the API                                                              |
| `npm run lint:api`         | Ruff lint and format check                                                      |
| `npm run format`           | Prettier write (frontend and repository files); `npm run format:api` for Python |

The end-to-end suites cover:

- 11 viewport widths (320 to 1920 px): layout per breakpoint, page and component-level
  overflow checks (including the content of every button), and axe accessibility scans.
- Behaviour: save and restore after reload, checkout dialog focus handling, review-to-card
  sync, keyboard-only journeys, touch-target sizes at 320 and 390 px, accordion transitions and
  reduced motion, and axe scans in interactive states.
- API mode: the catalog is requested once from the real API, and the app falls back to the
  bundled catalog when the API returns an error, invalid data or times out.

`tests/e2e/visual.spec.ts` also writes full-page screenshots of every layout to
`frontend/visual-captures/` (gitignored) for manual comparison with the design.

### Latest results

Local run on Windows (Node 22, Python 3.12, Chromium), with no failures:

| Suite                                  | Result                |
| -------------------------------------- | --------------------- |
| Frontend unit and integration (Vitest) | 99 passed             |
| Backend (pytest)                       | 38 passed             |
| End-to-end, standalone (Playwright)    | 66 passed, 87 skipped |
| End-to-end, API-backed (Playwright)    | 21 passed             |

The skipped end-to-end instances are intentional: viewport-specific specs set their own
viewport and run in a single browser project instead of all three. The dialog and keyboard
specs were also run in Firefox and WebKit during QA.

### CI and clean-clone verification

- **GitHub Actions:** all three jobs (frontend, backend and end-to-end) passed on Ubuntu
  (`ubuntu-latest`) in 2 minutes 29 seconds.
- **Clean clone on Windows:** a fresh clone from GitHub, set up with only the commands in this
  README, ran successfully in frontend-only mode, as the API on its own, with `dev:full`, as a
  production build and with the production preview. All 24 runtime images loaded.

### Lighthouse

Single local runs of Lighthouse 12.8 against the production build (desktop preset, and the
default mobile profile with simulated throttling). They are indicative local measurements, not
guaranteed production scores.

| Category       | Desktop | Mobile |
| -------------- | ------- | ------ |
| Performance    | 99      | 98     |
| Accessibility  | 100     | 100    |
| Best Practices | 100     | 100    |
| SEO            | 66      | 66     |

The SEO score is lower by design: `robots.txt` asks crawlers not to index this prototype, which
Lighthouse reports as "page is blocked from indexing". Cumulative layout shift was 0 in both
runs.

## Architecture

The frontend is organised by feature: everything specific to the builder lives in
`features/bundle-builder/`, split into pure model functions, state, persistence and components,
while `components/ui/` holds generic presentational pieces and `services/catalog/` owns catalog
loading.

```text
shared/catalog.json          canonical catalog: categories, steps, products, shipping, default configuration
frontend/
  src/services/catalog/      Zod schema, line keys, bundled catalog, API fetch with fallback, query hook
  src/features/bundle-builder/
    model/                   pure functions: configuration updates, selection, pricing, formatting
    state/                   Zustand store and provider (holds only the configuration)
    persistence/             versioned save/restore in localStorage
    components/              accordion, product cards, review panel, checkout dialog
  src/components/ui/         presentational building blocks (stepper, variant chips, prices, images)
  public/images/             runtime images referenced by the catalog and components
  tests/e2e/                 Playwright specs
backend/                     optional FastAPI catalog API with a Pydantic mirror of the schema
scripts/                     cross-platform task runners (workspace, checks, backend, dev:full)
```

### Catalog

`shared/catalog.json` is the single source of product data. The frontend imports it at build
time and validates it with Zod; the backend validates the same file with Pydantic models that
mirror the Zod schema (closed objects, integer cents, the same cross-reference checks). Prices
are stored as integer cents. Presentation-only metadata, such as an image scale for the
full-width layout, lives with each product so components contain no product-specific logic.

### Configuration and variant-level quantities

The whole state of the builder is one `BundleConfiguration` (abridged example):

```json
{
  "version": 1,
  "items": { "wyze-cam-v4:white": 1, "wyze-cam-pan-v3:white": 2, "cam-unlimited": 1 },
  "activeVariant": { "wyze-cam-v4": "white", "wyze-cam-pan-v3": "white" }
}
```

- `items` maps a **line key** to a quantity. A line key is `product` or `product:variant`,
  so every colour has its own independent quantity. Keys with a quantity of zero are removed.
- `activeVariant` records which colour each card is showing, and therefore which quantity its
  stepper edits.
- Quantities are clamped to non-negative integers and to a product's optional `maxQuantity`
  (the plan is limited to 1).

The Zustand store holds only this object. Its actions delegate to pure functions in
`model/configuration.ts` and skip no-op updates. Transient UI state (open step, dialog, save
message) stays in components.

Client and server state are kept apart: the catalog is server-style state loaded once through
TanStack Query, while the shopper's configuration is client state in Zustand. The store is
created only after the catalog is available, so it always starts from validated data.

### Derived pricing

Nothing price-related is stored. Selection counts, review groups and every figure in the
review panel and checkout are calculated from the catalog and the configuration by pure
functions in `model/selection.ts` and `model/pricing.ts`. All amounts are integer cents until
they are formatted for display, so totals never accumulate floating-point errors.

- **Total due today** = one-time items + the first period of any recurring plan + shipping.
- **Compare-at total** = the same sum using each item's compare-at price where one exists
  (otherwise its price). Shipping counts at its actual price: its compare-at price is shown but
  excluded from savings.
- **Savings** = compare-at total − total due today.

With the default configuration this gives **$209.87** due today, a **$260.79** compare-at
total and **$50.92** savings.

### Persistence

"Save my system for later" writes `{ version, items, activeVariant }` to `localStorage` under
`bundle-builder:configuration`. On load the saved value is parsed and validated:

- Unreadable, malformed or wrong-version data is ignored and the default configuration is used.
- Unknown products or colours and invalid quantities are dropped individually, and quantities
  are clamped to the catalog's limits, so a saved bundle survives catalog changes.
- A saved empty bundle restores as empty.
- Storage failures (for example a full or disabled storage) show an inline message; the
  confirmation is announced through a live region.

### Catalog loading and API fallback

Catalog loading is decided at build time by `VITE_API_BASE_URL`:

- **Unset (standalone):** the bundled catalog is used immediately with no request.
- **Set:** the app makes one request to `${VITE_API_BASE_URL}/api/v1/catalog` with a 1.5 s
  timeout and validates the response with the same Zod schema. On any failure (network,
  timeout, HTTP error, invalid JSON or schema mismatch) it falls back to the bundled catalog and
  logs a warning with the reason.

The catalog is loaded once and never refetched, so the configuration store is created exactly
once with a valid catalog. The API exposes `GET /health`, `GET /api/v1/catalog` (503 if its
catalog file is missing or invalid) and the generated OpenAPI documentation.

## Engineering decisions

- **Static-first frontend.** The API is optional so the prototype can be deployed as a
  static site and reviewed without Python.
- **One catalog file, two validators.** Zod and Pydantic enforce the same contract, with
  tests on both sides, so the API cannot serve data the frontend would reject.
- **Store only the configuration.** Everything else is derived, which keeps cards, review
  lines, counts and totals consistent by construction.
- **Explicit saving.** The brief asks for a "Save for later" action, so the app does not
  autosave; edits after saving clear the confirmation message.
- **Native `<dialog>`** for checkout: built-in focus containment, Escape handling and focus
  restoration, verified in Chromium, Firefox and WebKit.
- **Unavailable stepper buttons stay focusable** (`aria-disabled`), so keyboard focus is not
  lost when a quantity reaches zero or its limit.
- **Cross-platform scripts.** Root commands run through small Node scripts rather than shell
  chains, so failures propagate the same way on Windows, macOS and Linux.
- **Project-local tooling.** Playwright browsers are stored in `node_modules` and the API
  uses `backend/.venv`; nothing is installed globally.

## Final UX improvements

After manual QA, a final pass refined small-screen and interaction details without changing
the design:

- **Colour chips wrap** onto a second row on narrow screens (for example three chips at 320 px)
  instead of squeezing their labels out of the chip. Where they fit, chips keep the design's
  equal 65 px width.
- **Larger touch targets.** Quantity buttons keep their 20 px appearance but respond to a
  44 × 44 px area; colour chips respond slightly beyond their edges. Touch areas never overlap.
- **Accordion transitions.** Opening a step, and collapsing the open step from its header, use
  a 200 ms CSS height and opacity transition. A collapsing panel is inert and hidden from
  assistive technology while it closes.
- **Reduced motion.** With `prefers-reduced-motion: reduce`, nothing animates.
- **Keyboard and focus.** Every control is keyboard operable with a visible focus ring; "Next"
  moves focus to the step it opens, and focus is kept when a quantity reaches its limit or a
  review line is removed.
- **Down to 320 px.** Layouts are checked at 11 widths from 320 to 1920 px for overflow,
  overlapping controls and accessibility.

## Design decisions and trade-offs

The UI follows the supplied design. Where the design is silent or internally inconsistent, or
where accessibility required it, these decisions apply:

- **Catalog prices are the source of truth.** Every figure is calculated from the catalog
  rather than copied from the design's examples (see Pan v3 below).
- **Total due today includes the first month of the plan**; the plan line keeps its `/mo` label.
- **Shipping's compare-at price is not counted as savings**; savings come from products only.
- **Checkout is a prototype confirmation** and processes no payment.
- **Persistence is client-side** (`localStorage`), and the optional backend serves read-only
  catalog data, so no database is needed.

- **Text contrast:** a few text colours in the review panel are darkened to meet WCAG AA
  (muted text, group labels and the savings message). The chip border keeps the design colour.
- **Font:** the design's typefaces are commercial, so Manrope (OFL) is used as the closest
  freely licensed substitute. Some titles wrap differently as a result; the full-width layout
  is about 39 px taller than the design.
- **Pan v3 pricing:** the card price ($34.98, matching its "Save 12%" badge) is used
  everywhere. The design's review figures imply a different unit price, so the default total
  is $209.87 rather than the design's $187.89. Savings are unchanged.
- **Review lines show the colour name**, so two colours of the same product can be told apart.
- **Full-width cards** share one geometry (border, padding and top-aligned content), so titles
  line up and selecting a card does not shift its contents. Product images are scaled per
  product to compensate for differently padded source images.
- **Review rows** use a minimum price-column width so steppers line up in a column.
- **The selected colour chip is always highlighted**, including on unselected cards, because
  it identifies which colour the card's stepper edits.
- **Financing is informational:** a neutral "Financing available" label, because the design's
  monthly figure could not be derived from any formula.
- **"Learn More"** is plain text because the design gives it no destination.
- **Layouts the design does not cover** (tablet, 1024–1439 px, very narrow and very wide
  screens, the expanded mobile step) are interpolated from the provided frames.
- **Responsive layouts** adapt between the supplied desktop and mobile designs. Breakpoints:
  below 768 px mobile; 768–1023 px tablet; 1024–1439 px two-column (builder and review side by
  side); 1440 px and wider full-width (five cards per row, review below). The design provides
  both desktop layouts at the same 1440 px width, so the two-column layout is used up to
  1439 px.

## Assumptions

- The plan (Cam Unlimited) is a single optional subscription: quantity 0 or 1. Its review line
  has no stepper, as in the design; it can be added or removed on its card in step 2.
- The Sense Hub uses a normal stepper; no product dependencies are enforced.
- The design shows the plan, sensors and accessory only in the review panel, without cards.
  Steps 2–4 reuse the product card for exactly those products, so every step is functional;
  no products, prices or copy were invented.
- A card shows its selected state while any of its colours has a quantity above zero.
- Each "Next" button names the step it opens.

## Known limitations

- **Default total differs from the design's example:** $209.87 instead of $187.89, because the
  design's review figures for Pan v3 are inconsistent with its card price (see above).
- **Colour chip touch areas** are smaller than the 44 px enhanced target (about 70 × 35 px) to
  keep the card layout; they still exceed the 24 px WCAG AA minimum.
- **Switching steps closes the previous panel immediately** rather than animating it, so the
  newly opened step does not move while the page scrolls to it.
- **Mobile interaction** was verified with browser emulation, not on physical devices.
- **Screen-reader output** was checked through accessibility-tree assertions and axe, not with
  a screen reader on every platform.
- **Search engines** are asked not to index the site (`robots.txt`), as it is a prototype.

## Deployment

The frontend is a static site intended for **Vercel**; the optional API is intended for
**Render**. Neither is required by the other: without the API, the deployed site uses its
bundled catalog.

### Frontend on Vercel

`vercel.json` holds the build settings, so the project can be imported from the repository root
with no framework preset:

| Setting          | Value                                      |
| ---------------- | ------------------------------------------ |
| Root directory   | repository root                            |
| Install command  | `npm ci`                                   |
| Build command    | `npm run build`                            |
| Output directory | `frontend/dist`                            |
| Node.js version  | 22.x (Project Settings), matching `.nvmrc` |

Environment variable (optional, Production scope): `VITE_API_BASE_URL` = the Render service URL,
for example `https://bundle-builder-api.onrender.com`. It is read **at build time**, so redeploy
after changing it. Leave it unset to deploy in standalone mode.

### API on Render

`render.yaml` is a Render Blueprint for one free web service:

| Setting       | Value                                                                |
| ------------- | -------------------------------------------------------------------- |
| Runtime       | Python 3.12 (`PYTHON_VERSION=3.12.10`)                               |
| Build command | `pip install -r backend/requirements.txt`                            |
| Start command | `uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT` |
| Health check  | `/health`                                                            |

Commands run from the repository root because the API serves `shared/catalog.json`. Set
`CORS_ORIGINS` in the Render dashboard to the frontend's production origin, for example
`https://bundle-builder.vercel.app` (comma-separate several; a wildcard is rejected).

### Order and behaviour

1. Deploy the API on Render and note its URL.
2. Set `VITE_API_BASE_URL` on Vercel to that URL and deploy the frontend.
3. Set `CORS_ORIGINS` on Render to the Vercel production origin.

The site always works, even when the API does not answer:

- **Preview deployments** have their own origins, which are not in `CORS_ORIGINS`, so they use
  the bundled catalog.
- **Free Render services sleep** when idle and can take longer than the 1.5 s catalog timeout
  to wake, so the first visit after a pause may use the bundled catalog too.

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on pushes and pull requests:

- **Frontend:** Prettier check, ESLint, type check, unit tests and production build.
- **Backend:** Ruff lint, Ruff format check and pytest.
- **End-to-end:** Playwright in standalone mode and against the real API.

Dependencies install from the lockfile (`npm ci`) and pinned Python requirements. Playwright
reports are uploaded when an end-to-end job fails.

## Assets and attribution

This repository is a recruitment assessment prototype and is not affiliated with, or endorsed
by, any brand it shows. The runtime images in `frontend/public/images/` (product photos, colour swatches, the
satisfaction badge, the plan logo and the step and delivery icons) and the product names and
copy in `shared/catalog.json` were supplied with the assessment design. They are included only
so the prototype renders as designed. Wyze and the product names, images and logos are the
property of their respective rights holders; they are used here for assessment purposes only.
This notice is an attribution, not a licence: it grants no right to reuse or redistribute these
assets. The Manrope font is used under the SIL Open Font License 1.1; the favicon and the inline
UI glyphs are original to this project.

## License

UNLICENSED. All rights reserved. This repository is an assessment submission and is not
licensed for reuse. Third-party assets are covered by [Assets and attribution](#assets-and-attribution).
