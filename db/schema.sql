-- Torque Wire database schema (Postgres)
create table if not exists posts (
  id serial primary key,
  slug text not null unique,
  title text not null,
  dek text not null default '',
  body text not null default '',
  category text not null default 'NEWS',
  author text,
  ai_assisted boolean not null default false,
  sources jsonb not null default '[]'::jsonb,
  image_url text,
  published_at timestamptz not null default now()
);

create table if not exists votes (
  post_id integer not null references posts(id) on delete cascade,
  voter_id text not null,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (post_id, voter_id)
);

create index if not exists posts_published_at_idx on posts (published_at desc);
create index if not exists votes_post_id_idx on votes (post_id);
