import Link from "next/link";
import { Suspense } from "react";
import HotList, { HotListSkeleton } from "@/components/HotList";
import Photo from "@/components/Photo";
import PostCard from "@/components/PostCard";
import ShareButton from "@/components/ShareButton";
import ViewToggle from "@/components/ViewToggle";
import VoteButtons from "@/components/VoteButtons";
import { byline } from "@/lib/format";
import { getCoverStory, getFeed } from "@/lib/posts";
import type { FeedSort } from "@/lib/types";

const PAGE_SIZE = 12;

const TABS: { sort: FeedSort; label: string }[] = [
  { sort: "new", label: "Newest" },
  { sort: "hot", label: "Hottest" },
  { sort: "top", label: "Top this week" },
];

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="wrap home">
      <Suspense fallback={<div className="cover cover--loading" />}>
        <Cover />
      </Suspense>

      <div className="columns">
        <section className="feed" aria-labelledby="feed-title">
          <Suspense fallback={<FeedHeader sort="new" />}>
            <Feed searchParams={searchParams} />
          </Suspense>
        </section>

        <aside className="sidebar">
          <section className="hot" aria-labelledby="hot-title">
            <div className="hot__head">
              <h2 id="hot-title" className="cooper">The hot list</h2>
              <span>This week</span>
            </div>
            <Suspense fallback={<HotListSkeleton />}>
              <HotList />
            </Suspense>
          </section>

          <section className="brief" id="brief" aria-labelledby="brief-title">
            <span className="eyebrow">Subscribe · It&apos;s free</span>
            <h2 id="brief-title" className="cooper">One car story, every morning at 6.</h2>
            <label htmlFor="brief-email">Email address</label>
            <input id="brief-email" type="email" placeholder="you@example.com" disabled />
            <button type="button" className="btn btn--dark" disabled>
              Coming soon
            </button>
          </section>

          <section className="editor">
            <span className="eyebrow">From the editor</span>
            <p className="cooper">
              &ldquo;We read the day&apos;s car news so you don&apos;t have to, and we drive the cars when we can.&rdquo;
            </p>
            <span>Adam Marks, Chicago</span>
          </section>
        </aside>
      </div>
    </main>
  );
}

async function Cover() {
  const post = await getCoverStory();
  if (!post) return null;
  const href = `/posts/${post.slug}`;
  return (
    <section className="cover" aria-labelledby="cover-title">
      <Link href={href} tabIndex={-1} aria-hidden="true">
        <Photo post={post} ratio="21 / 9" tag={false} />
      </Link>
      <div className="cover__panel">
        <div className="cover__head">
          <span className="eyebrow eyebrow--gold">Hottest right now</span>
          <h1 id="cover-title" className="cooper">
            <Link href={href}>{post.title}</Link>
          </h1>
        </div>
        <div className="cover__body">
          <p>{post.dek}</p>
          <div className="cover__actions">
            <span>{byline(post)}</span>
            <VoteButtons postId={post.id} initialScore={post.score} tone="dark" />
            <ShareButton path={href} title={post.title} tone="dark" />
          </div>
        </div>
      </div>
    </section>
  );
}

async function Feed({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const { sort: raw, page: rawPage } = await searchParams;
  const sort: FeedSort = raw === "hot" || raw === "top" ? raw : "new";
  const page = Math.min(1000, Math.max(1, Number.parseInt(String(rawPage ?? "1"), 10) || 1));
  const { posts, hasMore } = await getFeed(sort, PAGE_SIZE, page);
  return (
    <>
      <FeedHeader sort={sort} />
      {posts.length === 0 ? (
        <p className="empty">Nothing here yet. Check back after the morning story goes up.</p>
      ) : (
        <div className="grid feed-grid">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      )}
      {(page > 1 || hasMore) && (
        <nav className="pager" aria-label="More stories">
          {page > 1 ? (
            <Link href={feedHref(sort, page - 1)} className="btn btn--line">
              ← Newer stories
            </Link>
          ) : (
            <span />
          )}
          <span className="pager__page">Page {page}</span>
          {hasMore ? (
            <Link href={feedHref(sort, page + 1)} className="btn btn--line">
              Older stories →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}

function feedHref(sort: FeedSort, page = 1) {
  const q = new URLSearchParams();
  if (sort !== "new") q.set("sort", sort);
  if (page > 1) q.set("page", String(page));
  const qs = q.toString();
  return qs ? `/?${qs}#feed-title` : "/#feed-title";
}

function FeedHeader({ sort }: { sort: FeedSort }) {
  return (
    <div className="feed__head">
      <h2 id="feed-title" className="cooper">On the lift</h2>
      <div className="feed__controls">
        <nav className="tabs" aria-label="Sort stories">
        {TABS.map((t) => (
          <Link
            key={t.sort}
            href={t.sort === "new" ? "/" : `/?sort=${t.sort}`}
            className={`tabs__tab${t.sort === sort ? " is-on" : ""}`}
            aria-current={t.sort === sort ? "page" : undefined}
            scroll={false}
          >
            {t.label}
          </Link>
        ))}
        </nav>
        <ViewToggle />
      </div>
    </div>
  );
}
