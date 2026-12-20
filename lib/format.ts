import type { Post } from "./types";

export function timeAgo(iso: string): string {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  const date = new Date(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
    timeZone: "America/Chicago",
  });
}

export function byline(post: Post): string {
  if (post.author) return `By ${post.author}`;
  const names = post.sources.map((s) => s.name).slice(0, 2).join(", ");
  return names ? `AI-assisted · ${names}` : "AI-assisted";
}
