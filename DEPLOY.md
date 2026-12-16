# FindIt in production: Vercel + Render + Neon

| Part | Where | Address |
|---|---|---|
| Website (React, `findit-frontend/`) | **Vercel** (free Hobby plan) | https://findit-gold-delta.vercel.app |
| API (Spring Boot, `findit-backend/`) | **Render** (free web service, Docker) | https://findit-813y.onrender.com |
| Database (Postgres) | **Neon** (free plan) | used by the API only |

The website calls the API on Render. The API asks the stores, records each product's price once a
day in Neon (that's what the price-history chart shows for live products) and keeps search results
in Neon so they survive Render's free plan going to sleep. Neon also holds the website's accounts
(sign-in page), saved products and price alerts; until Neon is connected, accounts are kept in each
visitor's browser only. Without store keys everything still works with demo data.

Files that set this up: `findit-frontend/vercel.json` (Vercel build), `render.yaml` + `Dockerfile` (Render),
`findit-backend/src/main/resources/db/migration/` (Neon tables, created automatically).

Every connection string and key goes into the **Render or Vercel settings page only**. Never into a file
in the repository, and never into a chat.

## 1. Neon: create the database (5 min)

1. Sign up at https://console.neon.tech/signup (the GitHub button is quickest). The free plan needs no card.
2. **Create project**: name `findit`, Postgres version as suggested, region **AWS Asia Pacific (Singapore)**
   (same region as the Render API, so it's fast).
3. On the project dashboard click **Connect**. Keep **Connection pooling** off, and copy the connection
   string. It looks like `postgresql://neondb_owner:••••@ep-….ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require`.
   You paste it in step 2.3, nowhere else.

## 2. Render: connect the API to Neon (2 min)

1. https://dashboard.render.com > service **findit** > **Environment**.
2. Click **Add Environment Variable**: key `DATABASE_URL`, value = the Neon string from step 1.3.
3. Check that `CORS_ORIGIN` is `https://findit*.vercel.app` (the blueprint sets it). Click **Save, rebuild and deploy**.
4. When it's live, https://findit-813y.onrender.com/api/health shows `"database":true`.

## 3. Vercel: put the website online (5 min)

1. Sign up at https://vercel.com/signup with **Continue with GitHub** (Hobby plan, free).
2. **Add New… > Project**, then **Import** the `findit` repository (allow Vercel to see it if asked).
3. On the configure screen set **Root Directory** to `findit-frontend` (click **Edit**). Everything else comes
   from `vercel.json`: framework Vite, build `npm run build:live`, output `dist`. No environment variables needed.
4. **Deploy**. After about a minute you get the address, e.g. `https://findit-xxxx.vercel.app`.

Live since 2026-12-16: Vercel project `findit` (Hobby), production address
https://findit-gold-delta.vercel.app. It already matches `CORS_ORIGIN` (`https://findit*.vercel.app`), so
sign-up, login and search reach the Render API with no extra settings.

If you name the Vercel project something that doesn't start with `findit`, or add your own domain
(e.g. `findit.in`), add that address to `CORS_ORIGIN` on Render, comma-separated:
`https://findit*.vercel.app,https://findit.in`.

## Updating

Push to `main` on GitHub (or ask Claude to): Vercel rebuilds the website and Render rebuilds the API by
themselves. Pull requests get a Vercel preview link.

## Free plan limits to know

- **Render** sleeps after 15 minutes without requests; the first search after that waits 30 to 60 s while
  it wakes (the website shows demo data if the API doesn't answer). A paid Starter instance stays awake.
- **Neon** suspends the database when idle and wakes it in about a second on the next query. The free
  plan's storage (0.5 GB) holds years of daily prices for thousands of products.
- **Vercel** Hobby is for personal, non-commercial projects. Once FindIt earns affiliate commission, Vercel
  expects the Pro plan.

## Store API keys (later)

Render > `findit` > **Environment**: `FLIPKART_AFFILIATE_ID`, `FLIPKART_AFFILIATE_TOKEN`,
`AMAZON_CREDENTIAL_ID`, `AMAZON_CREDENTIAL_SECRET`, `AMAZON_PARTNER_TAG` > **Save, rebuild and deploy**.
Price history starts filling the day live prices start.

## Everything on one server instead

The Render service also serves the website itself (https://findit-813y.onrender.com), so Vercel is optional.
On your PC with Docker Desktop: `docker build -t findit .` then `docker run -p 8787:8787 findit` and open
http://localhost:8787.
