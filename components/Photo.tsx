/* eslint-disable @next/next/no-img-element -- images come from many news hosts */
import type { Post } from "@/lib/types";

const tints = ["#B9C4B0", "#E6B67A", "#C9A877", "#D88A5C", "#A9B7C2", "#D9C39C"];

export default function Photo({ post, ratio = "4 / 3", tag = true }: { post: Post; ratio?: string; tag?: boolean }) {
  return (
    <div className="photo" style={{ aspectRatio: ratio, background: tints[post.id % tints.length] }}>
      {post.imageUrl && <img src={post.imageUrl} alt="" loading="lazy" />}
      {tag && <span className="tag">{post.category}</span>}
    </div>
  );
}
