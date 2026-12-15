# Live store data

FindIt gets real product photos, prices and buy links **from the stores themselves**, through their
official affiliate APIs. It does not scrape store pages: Amazon's and Flipkart's terms forbid that,
and a browser can't call those sites directly anyway.

```
browser ──/api/search?q=──▶ FindIt backend (Spring Boot, ../findit-backend) ──▶ Flipkart Affiliate API
        ◀── NDJSON stream ──                                              └─▶ Amazon Creators API
```

The server asks every configured store at once, streams a line as each store answers (that drives the
"Scanning stores…" bar), merges listings that are the same model into one product with an offer per
store, and caches each search for an hour.

## What each store gives

| | Flipkart Affiliate API | Amazon Creators API |
|---|---|---|
| Product photos | Yes | Yes |
| Price and MRP | Yes | Yes (buy box price) |
| Buy link with your affiliate tag | Yes | Yes |
| Ratings / review text | No | No |
| Who can use it | Any approved Flipkart affiliate | Amazon Associates with **10 qualifying sales in the last 30 days** |
| Limits | 20 calls/s | Starts at 1 call/s, 8,640/day |

Because neither API shares reviews, live products show no stars or AI verdict; the product page links to
each store's reviews instead. Real review text would need a licensed review data provider.
Price history also starts empty: the APIs only give today's price.

## 1. Get your keys

**Flipkart**: sign up at affiliate.flipkart.com, then Tools → API Token. You get an *Affiliate Tracking ID*
and an *API Token*.

**Amazon**: join Amazon Associates (affiliate-program.amazon.in). Once you have 10 qualifying sales in 30 days,
go to Tools → Creators API → Create Application → Add New Credential. Copy the *Credential ID*, *Credential
Secret* (shown once) and *Version* (3.2 for India), plus your *Partner Tag* (`yourname-21`).

You can start with Flipkart only: a store without keys is skipped.

## 2. Run it

Full steps (VS Code on Windows or Mac, terminal, keys) are in [`../findit-backend/README.md`](../findit-backend/README.md). In short:

```bash
# terminal 1: the backend (needs JDK 21). Put your keys in findit-backend/.env (copy .env.example; never commit it)
cd ../findit-backend
./mvnw spring-boot:run                                    # Windows: .\mvnw.cmd spring-boot:run
# terminal 2: the frontend
cd ../findit-frontend
npm run dev:live          # http://localhost:5173, proxies /api to the backend on port 8787
```

No keys yet? Start the backend with the sample profile: `./mvnw spring-boot:run -Dspring-boot.run.profiles=sample`
(Windows: `.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=sample"`). It serves SAMPLE Flipkart/Amazon
responses (made-up prices, no photos) through the same parsers, so you can see live mode working.

## 3. Deploy

```bash
npm run build:live                                        # frontend with live data on, in dist/
cd ../findit-backend && ./mvnw package                    # target/findit-backend-0.1.0.jar
java -jar target/findit-backend-0.1.0.jar                 # serves ../findit-frontend/dist and /api from one process
```

Put the keys in your host's secret settings (Render, Railway, Fly.io, a VPS…) as environment variables,
not in the code. If the frontend is on a different domain, build it with `VITE_API_BASE=https://your-api`
and set `CORS_ORIGIN=https://your-site` on the backend.

If the backend is down or has no keys, the site falls back to demo data and says so above the results.

## Store rules to follow

* Show the price you got with the store's link, and say prices can change (the footer does).
* Amazon: don't keep product data longer than 24 hours (FindIt caches 1 hour, the browser 24 hours),
  and check the Associates Operating Agreement before you turn on price-drop alerts for Amazon prices.
* Use the store badge artwork from each programme if you replace the logos.
* Add an affiliate disclosure page (linked in the footer).

## Tests

```bash
cd ../findit-backend && ./mvnw test      # store parsers, Amazon token flow, merging, streaming API, deals
```

## Deals endpoint
`GET /api/deals` returns JSON `{ ok, stores, failed, updatedAt, sections: [{ id, label, query, items }] }` for laptops, smartphones and audio: products at least 5% below MRP and in stock, biggest discount first. It reuses the search cache (1 h), so each store is asked at most once an hour per category. With no store keys it answers 503 `{ code: 'no-stores' }` and the home page shows demo deals. Try it with the backend's `sample` profile.
