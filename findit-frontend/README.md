# FindIt — AI price & review aggregator

React 18 + TypeScript + React Router + Vite 5 + Tailwind CSS 3 + Lucide icons. Live product photos, prices and buy links come from the
**Spring Boot backend in `../findit-backend`** (Java 21), which calls the stores' official affiliate APIs.
Without the backend, the app runs on demo data.

Visitors sign in first (`/login`). In live builds accounts live on the backend (Postgres): saved products and
price alerts follow the account to any device (`src/lib/account.ts`, `src/hooks/useAuth.ts`). In demo builds, or
when the server has no database, the account is kept in the browser only.

```bash
npm install
npm run dev            # demo data: http://localhost:5173/ (opens on the home page)
npm run typecheck      # TypeScript check
npm run build          # type check + production build in dist/
npm run build:single   # one self-contained dist/index.html (for sharing a preview)
```

Live store data: see [LIVE-DATA.md](LIVE-DATA.md).

## Design system
All colors, fonts, radii and shadows come from **`src/styles/tokens.css`** (CSS variables),
mapped to Tailwind names in `tailwind.config.js` (`bg-brand`, `text-ink-muted`, `bg-navy`, `rounded-lg`, …).
Current values follow the supplied e-commerce template: monochrome black & white, black primary buttons,
outline secondary buttons, light-gray product tiles (`#F6F6F6`), a near-black hero (`#211C24`), a black footer,
Inter with light + bold headline pairs, and 8–9px corners. Swap the values in `tokens.css` to re-theme everything.

Light and dark themes: `tokens.css` has a `:root` (light) block and a `:root[data-theme='dark']` block with the same token names
(dark mode inverts the primary to white buttons with black text). The header toggle (light / dark / system) sets `<html data-theme>`
and remembers the choice in `localStorage` (`findit:theme`); an inline script in `index.html` applies it before first paint.
Currency/locale lives in `src/lib/format.js` (`CURRENCY`).

## Pages
* **Home page** (`#/`, `src/components/Home.jsx`): the site always opens here. A welcome section (`Welcome.jsx`) animates in: the logo draws itself, the headline cycles through categories, the big search box types example searches, then trending searches and category cards rise in (all motion off under reduced motion). Below it: live/demo status with refresh, biggest discounts today, the deals carousel, then every electronics deal in one swipeable row per category (laptops, smartphones, audio), and a how-it-works band. Deals come from the server's `GET /api/deals` (`src/hooks/useDeals.js`, re-checked every 10 min) and fall back to the demo catalog when live data is off or the server has no keys. `#/deals` uses the same feed.
* Routes (React Router, `src/lib/route.ts`): `/` home, `/search?q=…` results, `/search?saved=1` saved products, `/product/<id>`, `/deals`, `/alerts`, `/account`, `/login`, `/about`, `/how-it-works`, `/disclosure`, `/privacy` (pages in `src/pages/`). Real paths need the host to answer every page with `index.html`: `vercel.json` rewrites do that on Vercel, and the Spring Boot backend does it when it serves the site. Review the disclosure and privacy text before launch.
* **Search results** (`?q=laptop`): auto-scrolling dark deals carousel (best value, biggest drop, top rated, lowest price, most reviewed; 5 s per slide, pauses on hover/touch/focus, pause button, swipe, off under reduced motion), breadcrumbs, filter sidebar, product grid/list.
* **Product detail** (`#p-<product-id>`): gallery, spec tiles, AI review summary, all store prices, wishlist + buy buttons, related products.
* **Logo**: `src/components/Logo.jsx` draws the mark and wordmark as inline SVG (no image files). The mark's gradient reads `--logo-1..5` from `tokens.css` and switches to brighter stops in dark mode; the "it" uses `--color-logo`. On narrow phones the header shows the mark only. Ready-made logo files (SVG + PNG, light/dark, horizontal/stacked, app icon, favicon) are in `brand/`.
* **Saved products**: the heart in the header shows products you saved (stored in `localStorage`, `findit:saved`).

## Structure
```
src/
  App.jsx                    page layout + filter/sort/compare state
  hooks/useSearch.js         simulated live multi-store scan (replace with your API/stream)
  data/products.js           mock results (laptops, phones, audio) + tiny query resolver
  data/stores.js             store list + monogram badges (set `logo` to real image URLs)
  lib/filters.js             filtering, sorting, facets, chips
  lib/format.js              currency + time helpers
  components/
    Header.jsx               sticky header, autocomplete, recent searches, category pills, "Scanning stores…" bar
    Filters.jsx              price dual-slider, rating, review threshold, stores, AI tags, dynamic spec accordions
    MobileFilters.jsx        bottom-sheet filter drawer (< lg)
    Hero.jsx                 dark hero banner (AI best-value pick)
    ProductDetail.jsx        product detail page
    Results.jsx              results header (count, "Updated just now", sort, grid/list), active chips, empty state
    ProductCard.jsx          product card (grid + list) and skeleton card
    CompareDrawer.jsx        sticky compare bar + side-by-side table (2–4 items)
    PriceHistoryModal.jsx    price chart with hover tooltip + price-drop alert form
    Footer.jsx, ui.jsx       footer, store badge, stars, section title, generated product art, checkbox
```

## Images, logos and reviews
* **Product photos**: `src/data/productImages.js` maps product ids to photos in `src/assets/products/` (Wikimedia Commons, free licences; credits in `IMAGE_CREDITS.md` and under each photo on the product page). Products without a photo fall back to a generated illustration, as does any photo that fails to load.
* **Store logos**: `src/data/stores.js` (`glyph` = SVG path, or set `logoUrl` to official badge artwork).
* **Reviews**: `src/data/reviews.js` builds the rating breakdown, per-store ratings and **sample** review cards (labelled as samples in the UI). Real review text must come from a licensed source, not copied from store pages.

## Wiring a real backend
* Done for Flipkart and Amazon: `../findit-backend` (Spring Boot) + `src/lib/api.js` + `src/hooks/useSearch.js` (see LIVE-DATA.md). To add a store, see "To add a store" in `../findit-backend/README.md`.
* Product shape: see `PRODUCTS` in `data/products.js` (`offers[]` sorted by price, `priceHistory[]`, `sentiment`, `tags`, `specs`, `images[]` with `{ src, alt, note, credit }`, `reviews` as described in `data/reviews.js`).
* Dynamic filter accordions come from `FACETS_BY_CATEGORY` and the specs present in the results.
* Outbound links use `rel="noopener noreferrer sponsored"`; put your affiliate URLs in `offers[].url`.
* Price alerts are stored in `localStorage` (`findit:alerts`); post them to your API in `PriceHistoryModal.save`.

## Try these states
`?q=laptop` · `?q=gaming laptop` · `?q=laptop under 60000` · `?q=headphones` · `?q=smartphone` · `?q=zzqx` (empty state).
Filtering everything out shows the "no matches for these filters" state.
