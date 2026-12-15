# Put FindIt live on Render (free)

The whole site runs as **one Render web service**. The `Dockerfile` in this folder builds the
React site, builds the Spring Boot API, and runs the API, which also serves the site. So the shop
and its `/api` live on the same address, e.g. `https://findit.onrender.com`.

Files that make this work (all in `D:\claude`):

| File | What it does |
|---|---|
| `Dockerfile` | Builds the site (`npm run build:live`) and the API (`mvn package`), runs them on Java 21 |
| `render.yaml` | Render Blueprint: one free Docker web service, Singapore region, health check `/api/health` |
| `.dockerignore`, `.gitignore` | Keep zips, `node_modules`, `target`, `dist` and `.env` files out |

Without store API keys the site works with **demo data** (it says so on the page). Add keys later
on Render (step 4) and it switches to live prices on the next deploy, no code change.

## 1. Put the code on GitHub (once)

Render deploys from a Git repository. The easiest way on Windows is **GitHub Desktop**
(it respects `.gitignore`, so the zips and `node_modules` stay off GitHub):

1. Make a free account at https://github.com/signup and install https://desktop.github.com.
2. In GitHub Desktop: **File > Add local repository** > choose `D:\claude`.
   It says it isn't a repository yet: click **create a repository** there, name it `findit`, click **Create repository**.
3. Click **Publish repository**. Keep **Keep this code private** ticked if you want. Click **Publish**.

Don't drag the folder into the GitHub website instead: the website ignores `.gitignore` and
uploads `node_modules` too.

## 2. Create the service on Render

1. Sign up at https://dashboard.render.com/register with **Sign in with GitHub** (no card needed for free).
2. **New > Blueprint**. Allow Render to see your `findit` repository, then pick it.
3. Render reads `render.yaml` and shows one service, `findit`. It asks for the store keys:
   **leave them all empty** for now. Click **Deploy Blueprint**.
4. The first build takes about 5 to 8 minutes. When the log says
   `Started FinditApplication`, open the address at the top of the page (`https://findit-xxxx.onrender.com`).

Check it works: `https://<your-address>/api/health` shows `{"ok":true,...}`.

## 3. Updating the site

Every time you change code in `D:\claude`, open GitHub Desktop, write a short summary,
click **Commit to main**, then **Push origin**. Render rebuilds and deploys by itself (`autoDeploy`).

## 4. Store API keys (later)

When you have Flipkart Affiliate or Amazon Creators API keys: Render dashboard > `findit` >
**Environment** > fill in `FLIPKART_AFFILIATE_ID`, `FLIPKART_AFFILIATE_TOKEN`, `AMAZON_CREDENTIAL_ID`,
`AMAZON_CREDENTIAL_SECRET`, `AMAZON_PARTNER_TAG` > **Save, rebuild and deploy**.
Type keys only there. Never put them in a file in the repository or paste them in a chat.

## Things to know about the free plan

- It **sleeps after 15 minutes** without visitors. The next visitor waits about 30 to 60 seconds
  while it wakes up. A paid instance (Starter) stays awake.
- 512 MB of memory: the container is tuned for that (it uses about 100 MB).
- 750 free instance hours a month, enough for one service running all month.
- A custom domain (e.g. `findit.in`) can be added under **Settings > Custom Domains**, free.

## Try the container on your PC (optional)

With Docker Desktop installed, in `D:\claude`:

```
docker build -t findit .
docker run -p 8787:8787 findit
```

then open http://localhost:8787.
