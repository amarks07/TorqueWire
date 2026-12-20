import Link from "next/link";
import type { Post } from "@/lib/types";
import { byline, timeAgo } from "@/lib/format";
import Photo from "./Photo";
import ShareButton from "./ShareButton";
import VoteButtons from "./VoteButtons";

export default function PostCard({ post }: { post: Post }) {
  const href = `/posts/${post.slug}`;
  return (
    <article className="card">
      <Link href={href} className="card__photo" tabIndex={-1} aria-hidden="true">
        <Photo post={post} />
      </Link>
      <div className="card__text">
      <h3 className="card__title cooper">
        <Link href={href}>{post.title}</Link>
      </h3>
      {post.dek && <p className="card__dek">{post.dek}</p>}
      <span className="card__meta">
        {byline(post)} · {timeAgo(post.publishedAt)}
      </span>
      <div className="card__actions">
        <VoteButtons postId={post.id} initialScore={post.score} />
        <ShareButton path={href} title={post.title} />
      </div>
      </div>
    </article>
  );
}
