# FindIt backend (Spring Boot)

The FindIt API, rebuilt in **Java 21 + Spring Boot 4.2**. It gets live product photos, prices and buy links
from the stores' official affiliate APIs (Flipkart Affiliate API, Amazon Creators API), merges the same
model across stores, and serves the React frontend in `../findit-frontend`.

It keeps the exact API the frontend already uses, so nothing changes on the frontend side:

| Endpoint | Returns |
|---|---|
| `GET /api/health` | `{ ok, stores, fixtures }`: which stores have keys |
| `GET /api/search?q=…` | NDJSON stream: a `start` line, one `store` line per store as it answers, then `done` with the merged products |
| `POST /api/auth/signup`, `POST /api/auth/login` | `{ name?, email, password, remember }` → `{ ok, token, user }`. 409 `email-taken`, 401 `bad-login`, 429 after 10 wrong passwords in 15 min |
| `GET /api/auth/me`, `POST /api/auth/logout` | with `Authorization: Bearer <token>` |
| `GET`/`PUT /api/me/saved` | `{ ids: [...] }`: the member's saved products |
| `GET`/`PUT /api/me/alerts` | `{ alerts: [{ id, title, target, anyStore, store, priceWhenSet, createdAt }] }`: price alerts |
| `GET /api/deals` | JSON `{ ok, stores, failed, updatedAt, sections }`: laptops, phones and audio at least 5% below MRP, biggest cut first. 503 `{ code: "no-stores" }` with no keys |

Port **8787**, the same as before, so the Vite dev server's `/api` proxy works unchanged.

## What you need

* **JDK 21** (or newer). Windows: `winget install Microsoft.OpenJDK.21`. Mac: `brew install --cask temurin@21`.
  Check with `java -version`.
* No Maven install needed: the project has the Maven wrapper (`mvnw` / `mvnw.cmd`), which downloads Maven the first time.

## Run it in VS Code (Windows or Mac)

1. Install the recommended extensions when VS Code asks (Extension Pack for Java, Spring Boot Extension Pack).
2. **File → Open Folder…** and pick `findit-backend` (on your PC: `D:\claude\findit-backend`). Wait for
   "Java: Ready" in the status bar.
3. Open **Run and Debug** (Ctrl+Shift+D / Cmd+Shift+D) and pick:
   * **FindIt backend (sample data, no keys)**: SAMPLE Flipkart/Amazon responses with made-up prices, or
   * **FindIt backend (real store APIs, keys from .env)**.
4. Press **F5**. You'll see `Tomcat started on port 8787`. Open http://localhost:8787/api/health.

Then start the frontend in a second terminal:

```bash
cd ../findit-frontend
npm run dev:live          # http://localhost:5173, /api goes to this backend
```

## Run it from a terminal

Windows (PowerShell or cmd):
```bat
cd D:\claude\findit-backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=sample"
```
That runs on sample data. With your keys in `.env`, run `.\mvnw.cmd spring-boot:run`. Tests: `.\mvnw.cmd test`.

Mac / Linux:
```bash
cd findit-backend
chmod +x mvnw             # first time only
./mvnw spring-boot:run -Dspring-boot.run.profiles=sample
./mvnw spring-boot:run
./mvnw test
```

## Keys

Copy `.env.example` to `.env` in this folder and fill in what you have (a store without keys is skipped).
`.env` is git-ignored: never commit it or paste keys in chat. In production, set the same names as
environment variables in your host's secret settings instead.

| Variable | What |
|---|---|
| `FLIPKART_AFFILIATE_ID`, `FLIPKART_AFFILIATE_TOKEN` | affiliate.flipkart.com → Tools → API Token |
| `AMAZON_CREDENTIAL_ID`, `AMAZON_CREDENTIAL_SECRET`, `AMAZON_CREDENTIAL_VERSION` (3.2 for India), `AMAZON_PARTNER_TAG`, `AMAZON_MARKETPLACE` | Amazon Associates → Tools → Creators API (needs 10 qualifying sales in 30 days) |
| `PORT` | default 8787 |
| `CACHE_TTL_MS` | search cache, default 1 hour (Amazon allows at most 24 h) |
| `CORS_ORIGIN` | the website's address when it is on another domain (Vercel), comma-separated, `*` allowed: `https://findit*.vercel.app` |
| `DATABASE_URL` | optional Neon Postgres connection string (`postgresql://user:password@host/db?sslmode=require`): turns on price history and a search cache that survives restarts |
| `FINDIT_FIXTURES` | `1` = sample data (same as the `sample` profile) |

All of them are mapped in `src/main/resources/application.properties`.

## Database (Neon Postgres, optional)

With `DATABASE_URL` set, the server creates its tables on startup (Flyway, `src/main/resources/db/migration`) and:

- records each live product's lowest price once a day (`price_point`), and sends the last 90 days as
  `priceHistory` with every product, so the website's price-history chart shows real prices;
- keeps merged search results in `search_cache` for the cache period, so a restart or a second server
  doesn't ask the stores again;
- holds the website's accounts (`app_user`, passwords as PBKDF2 hashes), sign-in sessions (`user_session`,
  token hashes only, 30 days with "remember me", else 1 day), saved products (`saved_product`) and price
  alerts (`price_alert`). Without a database the account endpoints answer 503 `no-database` and the website
  keeps accounts in the browser only.

Sample (fixture) prices are never recorded. Without `DATABASE_URL`, or if the database can't be reached
at startup, the server runs as before. `/api/health` says `"database": true` when it is connected.
To run the database test locally: `FINDIT_TEST_DATABASE_URL=postgresql://postgres:pw@localhost:5432/findit ./mvnw test`.

## Deploy

Production: website on Vercel, this API on Render, database on Neon. See `../DEPLOY.md`.
It also works as one server for site + API:

```bash
cd findit-frontend && npm run build:live          # builds dist/ with live data on
cd ../findit-backend && ./mvnw package            # builds target/findit-backend-0.1.0.jar (runs the tests)
java -jar target/findit-backend-0.1.0.jar         # serves ../findit-frontend/dist and /api on port 8787
```

`FINDIT_DIST=/path/to/dist/` points it at the frontend build elsewhere. Any host that runs Java 21 works
(Render, Railway, Fly.io, a VPS…).

## Code map

```
src/main/java/com/findit/
  FinditApplication.java     entry point
  FinditProperties.java      settings (keys, cache, CORS, fixtures)
  StoreConfig.java           picks the active stores; CORS
  SearchService.java         parallel store search, per-store progress, merge, 1 h cache
  DealsService.java          home page deals (laptops, smartphones, audio)
  web/ApiController.java     /api/health, /api/search (NDJSON), /api/deals
  web/AccountController.java /api/auth/*, /api/me/saved, /api/me/alerts
  web/SiteController.java    page paths (/search, /product/…) → index.html when serving the built site
  store/FlipkartStore.java   Flipkart Affiliate API adapter + parser
  store/AmazonStore.java     Amazon Creators API adapter (OAuth token, 1 call/s throttle) + parser
  store/FixtureStore.java    sample data mode
  lib/Merge.java             same-model matching across stores → products with one offer per store
  lib/Specs.java             RAM / storage / processor… pulled from store text; category detection
  lib/TtlCache.java          in-memory cache
  db/DatabaseConfig.java     Neon/Postgres connection (DATABASE_URL), Flyway migrations
  db/JdbcPriceStore.java     daily prices + shared search cache
  db/AccountStore.java       accounts, sessions, saved products, price alerts
  lib/Passwords.java         PBKDF2 password hashes, session tokens
  http/                      HTTP client (swapped for a fake in tests)
src/main/resources/fixtures/ SAMPLE store responses (made-up prices)
src/test/java/com/findit/    15 tests: parsers, Amazon token flow, merging, streaming API, deals, database
```

To add a store: write a class implementing `StoreAdapter` (`id()`, `isConfigured()`, `search(query, category)`
returning `Listing`s) and add it to the list in `StoreConfig.stores`.

## Store rules to follow
Same as before (see `../findit-frontend/LIVE-DATA.md`): no scraping, official APIs only; Amazon product data
cached at most 24 h; show the store's link with the price.
