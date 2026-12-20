import { redirect } from "next/navigation";
import { getFeed } from "@/lib/posts";

// The weekly roundup job publishes with category "Weekly roundup" (stored upper-case).
const WEEKLY_CATEGORY = "WEEKLY ROUNDUP";

/** "Weekly brief" button: opens the newest weekly roundup, or the brief section until one exists. */
export async function GET() {
  const {
    posts: [latest],
  } = await getFeed("new", 1, 1, WEEKLY_CATEGORY);
  redirect(latest ? `/posts/${latest.slug}` : "/#brief");
}
