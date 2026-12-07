# Testing

## Commands

| Command                    | What it runs                                                                    |
| -------------------------- | ------------------------------------------------------------------------------- |
| `npm run check`            | Prettier check, ESLint, type check, unit tests and production build, in order   |
| `npm test`                 | Vitest unit and integration tests                                               |
| `npm run test:e2e:install` | Downloads Playwright's Chromium into `node_modules` (once)                      |
| `npm run test:e2e`         | Playwright against a fresh standalone production build                          |
| `npm run test:e2e:api`     | Playwright against the real API and an API-configured build (needs `setup:api`) |
| `npm run test:api`         | pytest for the API                                                              |
| `npm run lint:api`         | Ruff lint and format check                                                      |
| `npm run capture:visual`   | Full-page screenshots to `frontend/visual-captures/` (gitignored); not a test   |

## Unit and integration (Vitest)

- **Model:** configuration updates and clamping, selection and grouping, pricing in cents,
  formatting, persistence parsing and failure handling.
- **Catalog:** schema validation, the bundled catalog's content, API loading with timeout and
  fallback, and the case where no valid catalog exists (`App.catalogError.test.tsx` renders the
  error state with invalid bundled data and checks no details leak).
- **Components and app:** `App.test.tsx` covers behaviour (sync, variants, totals, plan, save
  and restore, unsaved changes, checkout); `App.api.test.tsx` covers the `VITE_API_BASE_URL`
  wiring through the app (standalone, API-backed, fallback). They overlap only in the default
  total they assert, so both are kept.
- **Announcements:** the pressed stepper announces once; its synced twin does not.

### Render scope

`src/app/rendering.test.tsx` counts quantity-stepper renders, one per product card and
review line, during real interactions:

| Interaction                  | Before (stepper renders)                        | After                       |
| ---------------------------- | ----------------------------------------------- | --------------------------- |
| Increase Pan v3 on its card  | all 5 cards (Pan v3 twice) + all 6 review lines | that card + its review line |
| Add Floodlight v2 (new line) | 6 card + 7 review                               | that card + the new line    |
| Switch Wyze Cam v4 to Black  | 5 card + 6 review                               | that card only              |

Components whose figures change with every edit (step counts, review totals, checkout bar)
still re-render, as they should.

## End-to-end (Playwright)

- **Responsive:** 12 widths from 320 px to 2560 px for layout per breakpoint, page and
  component-level overflow, and axe scans.
- **Sticky review:** at 1024×768, 1366×768, 1440×900 and 1920×1080, with the default and a long
  configuration, the panel is sticky; the heading, total, Checkout and Save are fully visible;
  only the list scrolls; and focus brings the last line into view. At 1280×600 the panel falls
  back to static and every control is reachable by page scrolling.
- **Alignment:** every review stepper, the plan's included, has the same right edge at 320,
  390, 768, 1024 and 1440 px.
- **Behaviour and accessibility:** save and restore after reload, checkout and Learn More
  dialog focus, card and review sync, keyboard-only journeys, touch-target sizes, accordion
  transitions and reduced motion, axe scans in interactive states, and one announcement per
  quantity change (pointer and keyboard, none on load).
- **API mode:** the catalog is requested from the real API and the app falls back when the API
  fails.

Skipped instances are intentional: viewport-specific specs set their own viewport and run in
one browser project instead of all three.

## Limitations

- Screen-reader behaviour is verified with accessibility-tree assertions, live-region content
  and axe. No real screen reader (NVDA, JAWS, VoiceOver, TalkBack) was used.
- Mobile behaviour is verified with browser emulation, not on physical devices.
- End-to-end tests run in Chromium only (unit tests use jsdom); other browsers were not
  re-verified for the final version.
- Python 3.13 was verified locally only; CI runs Python 3.12.

## Latest results

Local run on Windows (Node 22, Python 3.12, Chromium), with no failures:

| Suite                                  | Passed | Failed | Skipped |
| -------------------------------------- | ------ | ------ | ------- |
| Frontend unit and integration (Vitest) | 123    | 0      | 0       |
| Backend (pytest)                       | 38     | 0      | 0       |
| End-to-end, standalone (Playwright)    | 83     | 0      | 106     |
| End-to-end, API-backed (Playwright)    | 24     | 0      | 0       |

Prettier, ESLint (no warnings), the type check, the production build, Ruff and
`git diff --check` were clean in the same run. The backend suite and Ruff also passed on
Python 3.13 with the same pinned requirements.
