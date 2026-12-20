import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Photo from "@/components/Photo";
import PostCard from "@/components/PostCard";
import ShareButton from "@/components/ShareButton";
import VoteButtons from "@/components/VoteButtons";
import Markdown from "@/components/Markdown";
import { PageTransition, Reveal, SkeletonExit } from "@/components/Motion";
import { byline, timeAgo } from "@/lib/format";
import { getFeed, getPost } from "@/lib/posts";

export async function generateMetadata({ params }: PageProps<"/posts/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Story not found" };
  return {
    title: post.title,
    description: post.dek,
    openGraph: {
      title: post.title,
      description: post.dek,
      type: "article",
      images: post.imageUrl ? [post.imageUrl] : undefined,
    },
    twitter: { card: post.imageUrl ? "summary_large_image" : "summary" },
  };
}

export default function PostPage({ params }: PageProps<"/posts/[slug]">) {
  return (
    <PageTransition>
      <main className="wrap">
        <Suspense
          fallback={
            <SkeletonExit>
              <ArticleSkeleton />
            </SkeletonExit>
          }
        >
          <Reveal>
            <Article params={params} />
          </Reveal>
        </Suspense>
      </main>
    </PageTransition>
  );
}

function ArticleSkeleton() {
  return (
    <div className="article article--loading" aria-busy="true" aria-label="Loading story">
      <div className="article__head" aria-hidden="true">
        <span className="skeleton" style={{ width: 120, height: 14 }} />
        <span className="skeleton" style={{ width: "95%", height: 56 }} />
        <span className="skeleton" style={{ width: "70%", height: 56 }} />
        <span className="skeleton" style={{ width: "85%", height: 20 }} />
      </div>
      <div className="skeleton" style={{ aspectRatio: "16 / 9" }} aria-hidden="true" />
    </div>
  );
}

async function Article({ params }: { params: PageProps<"/posts/[slug]">["params"] }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();
  const path = `/posts/${post.slug}`;
  const more = (await getFeed("hot", 6)).posts.filter((p) => p.id !== post.id).slice(0, 3);

  return (
    <>
      <article className="article">
        <header className="article__head">
          <span className="eyebrow eyebrow--rust">{post.category}</span>
          <h1 className="cooper">{post.title}</h1>
          <p className="article__dek">{post.dek}</p>
          <span className="article__meta">
            {byline(post)} · {timeAgo(post.publishedAt)}
          </span>
        </header>

        <figure className="article__photo">
          <Photo post={post} ratio="16 / 9" tag={false} />
          {post.imageCredit && (
            <figcaption>
              Photo:{" "}
              {post.imageCredit.url ? (
                <a href={post.imageCredit.url} target="_blank" rel="noopener noreferrer">
                  {post.imageCredit.name}
                </a>
              ) : (
                post.imageCredit.name
              )}
              {post.imageCredit.source && ` / ${post.imageCredit.source}`} · Stock image
            </figcaption>
          )}
        </figure>

        <div className="article__layout">
          <div className="article__rail">
            <VoteButtons postId={post.id} initialScore={post.score} tone="light" />
          </div>
          <div className="article__body">
            <Markdown source={post.body} />
            {post.sources.length > 0 && (
              <div className="sources">
                <span className="eyebrow">Sources</span>
                <ul>
                  {post.sources.map((s) => (
                    <li key={s.name}>
                      {s.url ? (
                        <a href={s.url} target="_blank" rel="noopener noreferrer">
                          {s.name}
                        </a>
                      ) : (
                        s.name
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {post.aiAssisted && (
              <p className="ai-note">
                This story was written by AI from the sources above and published without human editing.{" "}
                <Link href="/about#ai">How we use AI</Link>
              </p>
            )}
          </div>
          <div className="article__share">
            <span className="eyebrow">Share with friends</span>
            <ShareButton path={path} title={post.title} label="Share this story" tone="light" />
          </div>
        </div>
      </article>

      {more.length > 0 && (
        <section className="more" aria-labelledby="more-title">
          <h2 id="more-title" className="cooper">Keep reading</h2>
          <div className="grid grid--3">
            {more.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
