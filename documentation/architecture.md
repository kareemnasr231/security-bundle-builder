# Architecture

## Repository layout

```text
shared/catalog.json          canonical catalog: categories, steps, products, shipping, default configuration
frontend/
  src/app/                   App shell, query client, catalog gate (loading and error states)
  src/services/catalog/      Zod schema, line keys, bundled catalog, API fetch with fallback, query hook
  src/features/bundle-builder/
    model/                   pure functions: configuration updates, selection, pricing, formatting
    state/                   Zustand store, provider and selectors (holds only the configuration)
    persistence/             versioned save/restore in localStorage
    components/              accordion, product cards, review panel, checkout bar and dialogs
  src/components/ui/         presentational building blocks (stepper, chips, prices, dialog, live region)
  public/images/             runtime images referenced by the catalog and components
  tests/e2e/                 Playwright specs
backend/                     optional FastAPI catalog API with a Pydantic mirror of the schema
scripts/                     cross-platform task runners (workspace, checks, backend, dev:full)
```

## Catalog

`shared/catalog.json` is the single source of product data: categories, the four steps,
products with optional colour variants, shipping and the default configuration. Prices are
integer cents. The frontend validates it with Zod; the backend validates the same file with
Pydantic models that mirror the Zod schema (closed objects, integer cents, the same
cross-reference checks). Components contain no product-specific logic.

## Configuration

The whole state of the builder is one `BundleConfiguration`:

```json
{
  "version": 1,
  "items": { "wyze-cam-v4:white": 1, "wyze-cam-pan-v3:white": 2, "cam-unlimited": 1 },
  "activeVariant": { "wyze-cam-v4": "white", "wyze-cam-pan-v3": "white" }
}
```

- `items` maps a **line key** (`product` or `product:variant`) to a quantity, so every colour
  has its own quantity. Zero-quantity keys are removed.
- `activeVariant` records which colour each card shows, and therefore which quantity its
  stepper edits.
- Quantities are clamped to non-negative integers and to a product's optional `maxQuantity`
  (the plan is limited to 1).

Transient UI state (open step, dialogs, save message, last saved configuration) stays in
components. The catalog is server-style state loaded once through TanStack Query; the
configuration is client state in Zustand. The store is created only after a valid catalog is
available.

## State subscriptions and rendering

Components subscribe to the smallest slice they display:

| Component                       | Subscribes to                                                |
| ------------------------------- | ------------------------------------------------------------ |
| `BundleBuilder`                 | store actions and a derived "unsaved changes" boolean        |
| `BuilderAccordion`              | per-step "N selected" counts (shallow-compared)              |
| Product card (memoised wrapper) | its active colour, that colour's quantity, its selected flag |
| `ReviewPanel`                   | the list of selected line keys and the three totals          |
| Review line (memoised wrapper)  | its own quantity                                             |
| `CheckoutBar`                   | the three totals                                             |
| Checkout dialog body            | the configuration, mounted only while the dialog is open     |

Actions are created once, so memoised cards and lines receive stable props. Changing one
quantity re-renders that card and its review line, plus the components whose figures
legitimately change (step counts, totals, checkout bar); see
[testing](testing.md#render-scope).

## Derived pricing

Nothing price-related is stored. Selection counts, review groups and every figure are
calculated from the catalog and the configuration by pure functions in `model/selection.ts`
and `model/pricing.ts`, in integer cents until display.

- **Total due today** = one-time items + the first period of any recurring plan + shipping.
- **Compare-at total** = the same sum using each item's compare-at price where one exists.
  Shipping counts at its actual price; its compare-at price is shown but not counted as savings.
- **Savings** = compare-at total − total due today.

The default configuration gives $209.87 due today, $260.79 compare-at and $50.92 savings.

## Persistence

"Save my system for later" writes `{ version, items, activeVariant }` to `localStorage` under
`bundle-builder:configuration`. On load the value is parsed and validated: unreadable or
wrong-version data is ignored (the default is used), unknown products, colours and invalid
quantities are dropped individually, quantities are clamped, and a saved empty bundle
restores as empty. A failed write shows an inline error and does not count as saved.

## Catalog loading and error state

`VITE_API_BASE_URL` decides the source at build time:

- **Unset (standalone):** the bundled catalog is validated and used with no request.
- **Set:** one request to `${VITE_API_BASE_URL}/api/v1/catalog` (1.5 s timeout), validated
  with the same Zod schema. On any failure the app logs a warning and falls back to the bundled
  catalog.

The bundled catalog is validated lazily, when it is needed. If no valid catalog is available
(standalone with invalid bundled data, or the API and the bundled data both failing), loading
rejects, details are logged to the console, and the page shows a generic alert asking the user
to refresh. Internal error details are never rendered.

The API exposes `GET /health`, `GET /api/v1/catalog` (503 if its catalog file is missing or
invalid) and the generated OpenAPI documentation.

## Layout

- **Below 768 px:** stacked, full-bleed panels, with a fixed checkout bar.
- **768–1023 px:** the same stack in a 768 px column, with the checkout bar.
- **1024 px and wider:** builder (up to 768 px) and review (399 px) side by side, centred.

On desktop viewports at least 640 px tall, the review panel is `position: sticky` and limited
to the viewport height. It is a flex column: the header and the summary (total, Checkout,
Save) do not shrink, and only the list of lines between them scrolls when it does not fit
(`overflow-y: auto`, native scrolling, no scroll listeners). On shorter desktop viewports the
panel is static and scrolls with the page.

Review rows share one CSS grid through `subgrid` (item, stepper, price columns), so every
stepper, including the plan's, lines up regardless of price width.

## Announcements

One polite live region (`LiveAnnouncerProvider`) serves the page. A quantity stepper marks a
pending announcement when one of its own buttons is pressed and announces the new quantity
after the value changes, or "removed" when its review line unmounts. Synced steppers that were
not pressed, initial render, restore and the checkout bar announce nothing. The steppers'
visible quantity outputs are not live regions.

## Deployment configuration

`vercel.json` and `render.yaml` describe a static frontend and the optional API for hosting.
The project is intentionally not hosted; these files are kept for reference only.
