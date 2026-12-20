import "server-only";
import { neon } from "@neondatabase/serverless";
import { connection } from "next/server";
import { seedPosts } from "./seed";
import type { FeedSort, Post, PostInput, StockImage } from "./types";

// Vercel's Neon integration sets DATABASE_URL (older setups use POSTGRES_URL).
const databaseUrl = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
const sql = databaseUrl ? neon(databaseUrl) : null;

export const hasDatabase = sql !== null;

// Creates and upgrades the tables on first use, so a fresh database needs no
// manual setup. Keep in step with db/schema.sql.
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
    await sql`alter table posts add column if not exists score integer not null default 0`;
    await sql`alter table posts add column if not exists created_at timestamptz not null default now()`;
    await sql`alter table posts add column if not exists updated_at timestamptz not null default now()`;
    await sql`create table if not exists votes (
      post_id integer not null references posts(id) on delete cascade,
      voter_id text not null,
      value smallint not null check (value in (-1, 1)),
      created_at timestamptz not null default now(),
      primary key (post_id, voter_id)
    )`;
    await sql`create index if not exists posts_published_at_idx on posts (published_at desc)`;
    await sql`create index if not exists posts_category_idx on posts (category, published_at desc)`;
    await sql`create index if not exists votes_post_id_idx on votes (post_id)`;
    await sql`create index if not exists votes_created_at_idx on votes (created_at desc)`;
    // Bring stored scores in line with votes cast before the score column existed.
    await sql`
      update posts p set score = v.total
      from (select post_id, sum(value)::int as total from votes group by post_id) v
      where v.post_id = p.id and p.score <> v.total
    `;
    await sql`create table if not exists stock_images (
      id serial primary key,
      url text not null unique,
      alt text not null default '',
      credit text not null default '',
      credit_url text,
      source text not null default '',
      license text not null default '',
      active boolean not null default true,
      created_at timestamptz not null default now()
    )`;
    await importStarterPosts();
    await importStarterImages();
  })().catch((err) => {
    schemaReady = null; // try again on the next request
    throw err;
  });
  return schemaReady;
}

// Loads the starter archive (content/starter-posts.json) into the database once,
// the first time the site runs against it. Afterwards posts come only through
// the publishing API; the marker row stops a second import even if posts are deleted.
async function importStarterPosts() {
  if (!sql) return;
  await sql`create table if not exists site_meta (key text primary key, value text, updated_at timestamptz not null default now())`;
  const claimed = (await sql`
    insert into site_meta (key, value) values ('starter_import', 'running')
    on conflict (key) do nothing
    returning key
  `) as { key: string }[];
  if (claimed.length === 0) return;
  try {
    const { default: posts } = await import("../content/starter-posts.json");
    await sql`
      insert into posts (slug, title, dek, body, category, author, ai_assisted, sources, image_url, published_at)
      select slug, title, dek, body, upper(category), author, "aiAssisted", sources, "imageUrl", "publishedAt"
      from jsonb_to_recordset(${JSON.stringify(posts)}::jsonb) as x(
        slug text, title text, dek text, body text, category text, author text,
        "aiAssisted" boolean, sources jsonb, "imageUrl" text, "publishedAt" timestamptz
      )
      on conflict (slug) do nothing
    `;
    await sql`update site_meta set value = 'done', updated_at = now() where key = 'starter_import'`;
  } catch (err) {
    await sql`delete from site_meta where key = 'starter_import'`; // let the next request retry
    throw err;
  }
}

// Loads the starter stock photos (content/stock-images.json) once, like the posts above.
async function importStarterImages() {
  if (!sql) return;
  const claimed = (await sql`
    insert into site_meta (key, value) values ('stock_import', 'running')
    on conflict (key) do nothing
    returning key
  `) as { key: string }[];
  if (claimed.length === 0) return;
  try {
    const { default: images } = await import("../content/stock-images.json");
    if (images.length > 0) {
      await sql`
        insert into stock_images (url, alt, credit, credit_url, source, license)
        select url, alt, credit, "creditUrl", source, license
        from jsonb_to_recordset(${JSON.stringify(images)}::jsonb) as x(
          url text, alt text, credit text, "creditUrl" text, source text, license text
        )
        on conflict (url) do nothing
      `;
    }
    await sql`update site_meta set value = 'done', updated_at = now() where key = 'stock_import'`;
  } catch (err) {
    await sql`delete from site_meta where key = 'stock_import'`;
    throw err;
  }
}

// Stock photos change rarely, so each server instance keeps the list for a few minutes.
let stockCache: { at: number; images: StockImage[] } | null = null;
async function stockImages(): Promise<StockImage[]> {
  if (!sql) {
    const { default: starter } = await import("../content/stock-images.json");
    return starter.map((img, i) => ({ id: i + 1, ...img }));
  }
  if (stockCache && Date.now() - stockCache.at < 5 * 60_000) return stockCache.images;
  const rows = (await sql`
    select id, url, alt, credit, credit_url, source, license
    from stock_images where active order by id
  `) as { id: number; url: string; alt: string; credit: string; credit_url: string | null; source: string; license: string }[];
  const images = rows.map((r) => ({ ...r, creditUrl: r.credit_url }));
  stockCache = { at: Date.now(), images };
  return images;
}

/** Gives each post without its own photo a stock photo. The same post always gets the same one. */
async function withPhotos(posts: Post[]): Promise<Post[]> {
  if (posts.every((p) => p.imageUrl)) return posts;
  const images = await stockImages();
  if (images.length === 0) return posts;
  return posts.map((p) => {
    if (p.imageUrl) return p;
    const img = images[(p.id * 7919) % images.length];
    return {
      ...p,
      imageUrl: img.url,
      imageCredit: { name: img.credit, url: img.creditUrl ?? undefined, source: img.source || undefined },
    };
  });
}

export async function addStockImages(images: Omit<StockImage, "id">[]): Promise<number> {
  if (!sql) throw new Error("No database is configured.");
  await ensureSchema();
  const rows = (await sql`
    insert into stock_images (url, alt, credit, credit_url, source, license)
    select url, alt, credit, "creditUrl", source, license
    from jsonb_to_recordset(${JSON.stringify(images)}::jsonb) as x(
      url text, alt text, credit text, "creditUrl" text, source text, license text
    )
    on conflict (url) do update set alt = excluded.alt, credit = excluded.credit,
      credit_url = excluded.credit_url, source = excluded.source, license = excluded.license, active = true
    returning id
  `) as { id: number }[];
  stockCache = null;
  return rows.length;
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
  sources: Post["sources"];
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

function sortMemory(sort: FeedSort): Post[] {
  const posts = seedPosts.map(memoryScore);
  const byNew = (a: Post, b: Post) => b.publishedAt.localeCompare(a.publishedAt);
  if (sort === "hot") return posts.sort((a, b) => hotRank(b) - hotRank(a) || byNew(a, b));
  if (sort === "top") return posts.filter((p) => p.score > 0).sort((a, b) => b.score - a.score || byNew(a, b));
  return posts.sort(byNew);
}

export type FeedPage = { posts: Post[]; hasMore: boolean };

/** One page of the feed. Pages start at 1. Future-dated posts stay hidden until their time. */
export async function getFeed(
  sort: FeedSort,
  limit = 12,
  page = 1,
  category?: string,
  excludeId?: number,
): Promise<FeedPage> {
  await connection();
  const offset = (Math.max(1, page) - 1) * limit;
  if (!sql) {
    const all = sortMemory(sort).filter((p) => (!category || p.category === category) && p.id !== excludeId);
    return { posts: await withPhotos(all.slice(offset, offset + limit)), hasMore: all.length > offset + limit };
  }
  await ensureSchema();
  const take = limit + 1;
  const cat = category ?? null;
  const ex = excludeId ?? null;
  let rows: Row[];
  if (sort === "hot") {
    rows = (await sql`
      select * from posts
      where published_at <= now() and (${cat}::text is null or category = ${cat}) and (${ex}::int is null or id <> ${ex})
      order by score / power(extract(epoch from now() - published_at) / 3600 + 2, 1.5) desc,
               published_at desc
      limit ${take} offset ${offset}
    `) as Row[];
  } else if (sort === "top") {
    // Most net votes cast in the last 7 days, whenever the story was published.
    rows = (await sql`
      select p.* from posts p
      join (
        select post_id, sum(value) as week_score from votes
        where created_at > now() - interval '7 days'
        group by post_id
      ) w on w.post_id = p.id
      where w.week_score > 0 and p.published_at <= now()
        and (${cat}::text is null or p.category = ${cat}) and (${ex}::int is null or p.id <> ${ex})
      order by w.week_score desc, p.published_at desc
      limit ${take} offset ${offset}
    `) as Row[];
  } else {
    rows = (await sql`
      select * from posts
      where published_at <= now() and (${cat}::text is null or category = ${cat}) and (${ex}::int is null or id <> ${ex})
      order by published_at desc
      limit ${take} offset ${offset}
    `) as Row[];
  }
  return { posts: await withPhotos(rows.slice(0, limit).map(toPost)), hasMore: rows.length > limit };
}

/** The week's most-voted stories, topped up with the hottest ones while votes are thin. */
export async function getHotList(limit = 5): Promise<Post[]> {
  const top = (await getFeed("top", limit)).posts;
  if (top.length >= limit) return top;
  const seen = new Set(top.map((p) => p.id));
  const hot = (await getFeed("hot", limit * 2)).posts.filter((p) => !seen.has(p.id));
  return [...top, ...hot].slice(0, limit);
}

export async function getCoverStory(): Promise<Post | null> {
  const [top] = (await getFeed("hot", 1)).posts;
  return top ?? null;
}

export async function getPost(slug: string): Promise<Post | null> {
  await connection();
  if (!sql) {
    const p = seedPosts.find((x) => x.slug === slug);
    if (!p) return null;
    const [post] = await withPhotos([memoryScore(p)]);
    return post;
  }
  await ensureSchema();
  const rows = (await sql`
    select * from posts where slug = ${slug} and published_at <= now()
  `) as Row[];
  if (!rows[0]) return null;
  const [post] = await withPhotos([toPost(rows[0])]);
  return post;
}

/**
 * Creates a post, or updates the one with the same slug (its votes are kept).
 * Returns the saved post and whether it was new.
 */
export async function upsertPost(input: PostInput): Promise<{ post: Post; created: boolean }> {
  if (!sql) throw new Error("No database is configured.");
  await ensureSchema();
  const [row] = (await sql`
    insert into posts (slug, title, dek, body, category, author, ai_assisted, sources, image_url, published_at)
    values (
      ${input.slug}, ${input.title}, ${input.dek}, ${input.body}, ${input.category},
      ${input.author}, ${input.aiAssisted}, ${JSON.stringify(input.sources)}::jsonb,
      ${input.imageUrl}, ${input.publishedAt ?? new Date().toISOString()}::timestamptz
    )
    on conflict (slug) do update set
      title = excluded.title, dek = excluded.dek, body = excluded.body,
      category = excluded.category, author = excluded.author,
      ai_assisted = excluded.ai_assisted, sources = excluded.sources,
      image_url = excluded.image_url, published_at = excluded.published_at,
      updated_at = now()
    returning *, (xmax = 0) as created
  `) as (Row & { created: boolean })[];
  return { post: toPost(row), created: row.created };
}

export async function deletePost(slug: string): Promise<boolean> {
  if (!sql) throw new Error("No database is configured.");
  await ensureSchema();
  const rows = (await sql`delete from posts where slug = ${slug} returning id`) as { id: number }[];
  return rows.length > 0;
}

export async function countPosts(): Promise<number> {
  if (!sql) return seedPosts.length;
  await ensureSchema();
  const [row] = (await sql`select count(*)::int as n from posts`) as { n: number }[];
  return row?.n ?? 0;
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
    update posts set score = (select coalesce(sum(value), 0) from votes where post_id = ${postId})
    where id = ${postId}
    returning score
  `) as { score: number }[];
  return { score: Number(row?.score ?? 0), myVote };
}
