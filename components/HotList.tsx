import Link from "next/link";
import { getHotList } from "@/lib/posts";

export default async function HotList() {
  const posts = await getHotList(5);
  return (
    <ol className="hot__list">
      {posts.map((p, i) => (
        <li key={p.id} className="hot__item">
          <span className="hot__rank cooper">{i + 1}</span>
          <span className="hot__text">
            <Link href={`/posts/${p.slug}`}>{p.title}</Link>
            <span className="hot__votes">{p.score.toLocaleString("en-US")} votes</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function HotListSkeleton() {
  return (
    <ol className="hot__list" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <li key={i} className="hot__item">
          <span className="hot__rank cooper">{i + 1}</span>
          <span className="skeleton skeleton-line" />
        </li>
      ))}
    </ol>
  );
}
