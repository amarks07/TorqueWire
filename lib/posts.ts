import "server-only";
import { neon } from "@neondatabase/serverless";
import { connection } from "next/server";
import { seedPosts } from "./seed";
import type { FeedSort, Post } from "./types";

// Vercel's Neon integration sets DATABASE_URL (older setups use POSTGRES_URL).
const databaseUrl = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
const sql = databaseUrl ? neon(databaseUrl) : null;

export const hasDatabase = sql !== null;

// Creates the tables on first use, so a fresh database needs no manual setup.
// Keep in step with db/schema.sql.
let schemaReady: Promise<void> | null = null;
function ensureSchema(): Promise<void> {
  if (!sql) return Promise.resolve();
  schemaReady ??= (async () => {
    await sql`create table if not exists posts (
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
    )`;
    await sql`create table if not exists votes (
      post_id integer not null references posts(id) on delete cascade,
      voter_id text not null,
      value smallint not null check (value in (-1, 1)),
      created_at timestamptz not null default now(),
      primary key (post_id, voter_id)
    )`;
    await sql`create index if not exists posts_published_at_idx on posts (published_at desc)`;
    await sql`create index if not exists votes_post_id_idx on votes (post_id)`;
  })().catch((err) => {
    schemaReady = null; // try again on the next request
    throw err;
  });
  return schemaReady;
}

type Row = {
  id: number;
  slug: string;
  title: string;
  dek: string;
  body: string;
  category: string;
  author: string | null;
  ai_assisted: boolean;
  sources: { name: string; url: string }[];
  image_url: string | null;
  published_at: string | Date;
  score: number | string;
};

const toPost = (r: Row): Post => ({
  id: r.id,
  slug: r.slug,
  title: r.title,
  dek: r.dek,
  body: r.body,
  category: r.category,
  author: r.author,
  aiAssisted: r.ai_assisted,
  sources: r.sources ?? [],
  imageUrl: r.image_url,
  publishedAt: new Date(r.published_at).toISOString(),
  score: Number(r.score),
});

// "Hot" blends votes with age, so a strong new story can beat an old one.
const hotRank = (p: Post) => {
  const hours = (Date.now() - new Date(p.publishedAt).getTime()) / 3600_000;
  return p.score / Math.pow(hours + 2, 1.5);
};

// In-memory votes for when there is no database (local dev, first preview).
const memoryVotes = new Map<string, 1 | -1>();
const memoryScore = (p: Post) => {
  let s = p.score;
  for (const [key, v] of memoryVotes) if (key.startsWith(`${p.id}:`)) s += v;
  return { ...p, score: s };
};

function sortPosts(posts: Post[], sort: FeedSort): Post[] {
  const weekAgo = Date.now() - 7 * 24 * 3600_000;
  if (sort === "hot") return [...posts].sort((a, b) => hotRank(b) - hotRank(a));
  if (sort === "top")
    return posts
      .filter((p) => new Date(p.publishedAt).getTime() >= weekAgo)
      .sort((a, b) => b.score - a.score);
  return [...posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

async function allRecentPosts(): Promise<Post[]> {
  await connection();
  if (!sql) return seedPosts.map(memoryScore);
  await ensureSchema();
  const rows = (await sql`
    select p.*, coalesce(sum(v.value), 0) as score
    from posts p left join votes v on v.post_id = p.id
    where p.published_at > now() - interval '60 days'
    group by p.id
    order by p.published_at desc
    limit 200
  `) as Row[];
  return rows.map(toPost);
}

export async function getFeed(sort: FeedSort, limit = 12): Promise<Post[]> {
  return sortPosts(await allRecentPosts(), sort).slice(0, limit);
}

export async function getHotList(limit = 5): Promise<Post[]> {
  return sortPosts(await allRecentPosts(), "top").slice(0, limit);
}

export async function getCoverStory(): Promise<Post | null> {
  const [top] = sortPosts(await allRecentPosts(), "hot");
  return top ?? null;
}

export async function getPost(slug: string): Promise<Post | null> {
  await connection();
  if (!sql) {
    const p = seedPosts.find((x) => x.slug === slug);
    return p ? memoryScore(p) : null;
  }
  await ensureSchema();
  const rows = (await sql`
    select p.*, coalesce(sum(v.value), 0) as score
    from posts p left join votes v on v.post_id = p.id
    where p.slug = ${slug}
    group by p.id
  `) as Row[];
  return rows[0] ? toPost(rows[0]) : null;
}

/**
 * Records a visitor's vote. Voting the same way twice takes the vote back.
 * Returns the post's new score and the visitor's current vote (1, -1 or 0).
 */
export async function castVote(postId: number, voterId: string, value: 1 | -1) {
  if (!sql) {
    const key = `${postId}:${voterId}`;
    const prev = memoryVotes.get(key);
    if (prev === value) memoryVotes.delete(key);
    else memoryVotes.set(key, value);
    const post = seedPosts.find((p) => p.id === postId);
    return { score: post ? memoryScore(post).score : 0, myVote: memoryVotes.get(key) ?? 0 };
  }
  await ensureSchema();
  const existing = (await sql`
    select value from votes where post_id = ${postId} and voter_id = ${voterId}
  `) as { value: number }[];
  let myVote = 0;
  if (existing[0]?.value === value) {
    await sql`delete from votes where post_id = ${postId} and voter_id = ${voterId}`;
  } else {
    await sql`
      insert into votes (post_id, voter_id, value) values (${postId}, ${voterId}, ${value})
      on conflict (post_id, voter_id) do update set value = excluded.value, created_at = now()
    `;
    myVote = value;
  }
  const [row] = (await sql`
    select coalesce(sum(value), 0) as score from votes where post_id = ${postId}
  `) as { score: number | string }[];
  return { score: Number(row?.score ?? 0), myVote };
}
