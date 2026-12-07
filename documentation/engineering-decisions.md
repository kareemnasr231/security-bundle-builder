# Engineering decisions

## Architecture

- **Static-first frontend.** The API is optional, so the prototype runs and can be reviewed
  without Python.
- **One catalog file, two validators.** Zod and Pydantic enforce the same contract with tests
  on both sides, so the API cannot serve data the frontend would reject.
- **Store only the configuration.** Counts, review lines and totals are derived, so they stay
  consistent by construction.
- **Granular subscriptions, no blanket memoisation.** Components select only what they show
  (see [architecture](architecture.md#state-subscriptions-and-rendering)). `memo` is used only
  on the per-product and per-line wrappers, where the props are stable.
- **No valid catalog is an error state, not a blank page.** Invalid bundled data is caught at
  load time; the user sees a generic message and the details go to the console.

## Business rules

- **Catalog prices are the source of truth.** Every figure is calculated from the catalog
  rather than copied from the design's examples. The design's Pan v3 review figures imply a
  different unit price, so the default total is $209.87 instead of the design's $187.89;
  compare-at ($260.79) and savings ($50.92) follow from the catalog.
- **Total due today includes the plan's first month**; the plan line keeps its `/mo` label.
- **Shipping's compare-at price is not counted as savings.**
- **Colours have independent quantities.** Switching colour changes which quantity a card
  edits, never another colour's quantity. Step counts are distinct products, not units.
- **The plan is a single optional subscription** (0 or 1). Its card and review steppers are
  synced and capped at 1.
- **The Sense Hub is removable.** The brief defines no product dependencies, so none is
  enforced; sensors can be configured without a hub. Adding a rule would be a product decision.
- **"Learn More" shows only catalog data** (name, image, badge, description, price, colours);
  no copy was invented.
- **Financing is informational:** a neutral "Financing available" label, because the design's
  monthly figure could not be derived from any formula.
- **Checkout is a prototype confirmation** and processes no payment.

## Persistence

- **Manual save only.** The brief asks for "Save for later", so there is no autosave and no
  unload prompt. An "unsaved changes" message appears only while the configuration differs
  from the last successful save, including a saved empty one.
- **Versioned `localStorage`, validated on load,** so a saved bundle survives catalog changes.
  No database or server-side persistence is needed.

## Layout and interaction

- **Two-column from 1024 px.** The written brief asks for builder and review side by side; the
  design's separate full-width 1440 px frame is not used.
- **Steps 2–4 reuse the data-driven product card.** The design shows the plan, sensors and
  accessory only in the review panel, without an add control. Rendering them with the same
  card makes every step interactive; no products, prices or copy were invented.
- **Interpolated layouts.** Sizes the design does not cover (tablet, narrow phones, wide
  screens) are interpolated from the supplied desktop and mobile frames.
- **Browser target:** current evergreen browsers, as the layout uses CSS subgrid, container
  queries and `@starting-style`. End-to-end tests and CI cover Chromium only.
- **Sticky review with a scrolling list.** Previously the whole panel was one nested scroller
  taller than common laptop viewports, so it scrolled a little and then handed scrolling to
  the page, and Checkout could scroll out of view. Now only the list scrolls and the header
  and summary stay visible. Native scrolling only, no wheel interception; short viewports fall
  back to a static panel.
- **Mobile and tablet checkout bar** keeps the total and Checkout in reach on stacked layouts;
  content is padded so the bar never covers it.
- **Review rows on a shared subgrid** align every stepper without hard-coded offsets.
- **Accessibility:** native `<dialog>` for checkout and Learn More (focus containment, Escape,
  focus return); unavailable stepper buttons stay focusable with `aria-disabled`; focus moves
  to the review heading when a line is removed; 44 × 44 px stepper touch areas; text colours
  darkened where needed for WCAG AA; all motion disabled under `prefers-reduced-motion`.
- **Announcements tied to the interaction.** Only the pressed stepper announces, once, so
  synced steppers do not repeat each other and nothing is announced on load or restore.
- **The selected colour chip is always highlighted,** because it identifies which colour the
  card's stepper edits. Review lines show the colour name.
- **Manrope** replaces the design's commercial typefaces.

## Tooling

- **Cross-platform scripts.** Root commands run through small Node scripts rather than shell
  chains, so failures propagate the same way on Windows, macOS and Linux.
- **Project-local tooling.** Playwright browsers live in `node_modules` and the API uses
  `backend/.venv`; nothing is installed globally.
- **Python 3.12 baseline.** CI runs 3.12. Python 3.13 was verified locally with the same pinned
  requirements (pytest, Ruff, a live server check), so the setup script accepts 3.12 or 3.13.
  Newer versions are not accepted until verified.
- **Visual captures are separate from the test run** (`npm run capture:visual`); they write
  gitignored screenshots for manual comparison and assert nothing the responsive specs do not.
- **Not hosted.** The project runs locally; hosting is out of scope by decision, so the
  repository contains no deployment configuration.
