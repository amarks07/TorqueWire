-- Torque Wire database schema (Postgres).
-- The site applies this itself on first use (see ensureSchema in lib/posts.ts).
create table if not exists posts (
  id serial primary key,
  slug text not null unique,
  title text not null,
  dek text not null default '',
  body text not null default '',          -- Markdown
  category text not null default 'NEWS',
  author text,
  ai_assisted boolean not null default false,
  sources jsonb not null default '[]'::jsonb,  -- [{ "name": "...", "url": "..." }]
  image_url text,
  published_at timestamptz not null default now(),  -- future dates stay hidden until then
  score integer not null default 0,       -- net votes, kept up to date on each vote
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists votes (
  post_id integer not null references posts(id) on delete cascade,
  voter_id text not null,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (post_id, voter_id)
);

create index if not exists posts_published_at_idx on posts (published_at desc);
create index if not exists posts_category_idx on posts (category, published_at desc);
create index if not exists votes_post_id_idx on votes (post_id);
create index if not exists votes_created_at_idx on votes (created_at desc);
