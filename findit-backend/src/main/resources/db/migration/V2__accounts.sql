-- FindIt accounts (the website's sign-in page), with each member's saved products and price alerts.

create table app_user (
  id            bigint generated always as identity primary key,
  email         text        not null unique,   -- stored lower-case
  name          text        not null,
  password_hash text        not null,          -- pbkdf2$<iterations>$<salt>$<hash>, never the password
  created_at    timestamptz not null default now()
);

-- Signed-in browsers. Only a SHA-256 hash of each token is stored.
create table user_session (
  token_hash text        primary key,
  user_id    bigint      not null references app_user (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index user_session_user on user_session (user_id);
create index user_session_expires on user_session (expires_at);

-- Heart button: product ids a member saved.
create table saved_product (
  user_id    bigint      not null references app_user (id) on delete cascade,
  product_id text        not null,
  saved_at   timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- Price alerts: tell me when this product drops to the target price (at any store, or one store).
create table price_alert (
  user_id        bigint        not null references app_user (id) on delete cascade,
  product_id     text          not null,
  title          text          not null,
  target         numeric(12,2) not null,
  any_store      boolean       not null,
  store          text          not null,
  price_when_set numeric(12,2),
  created_at     timestamptz   not null default now(),
  primary key (user_id, product_id)
);
