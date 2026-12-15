-- FindIt database (Neon Postgres). Flyway runs this on startup.

-- Lowest price seen per product per day (India time), from live store results.
create table price_point (
  product_id text        not null,
  day        date        not null,
  price      numeric(12,2) not null,
  store      text        not null,
  mrp        numeric(12,2),
  title      text,
  primary key (product_id, day)
);
create index price_point_day on price_point (day);

-- Merged search results, so a restart (Render's free plan sleeps) doesn't re-ask the stores.
-- Kept for the cache period only (Amazon allows product data to be stored for at most 24 h).
create table search_cache (
  cache_key  text        primary key,
  body       jsonb       not null,
  expires_at timestamptz not null
);
create index search_cache_expires on search_cache (expires_at);
