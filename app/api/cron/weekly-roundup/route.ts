import { timingSafeEqual } from "node:crypto";
import { toPostInput } from "@/lib/post-input";
import { hasDatabase, upsertPost } from "@/lib/posts";
import { buildWeeklyRoundup } from "@/lib/weekly-roundup";

// Reading feeds and writing the post with Claude takes a minute or two.
export const maxDuration = 300;

// Vercel Cron sends "Authorization: Bearer $CRON_SECRET". ADMIN_TOKEN also works,
// so you can run the job by hand.
function allowed(request: Request) {
  const given = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") ?? "")?.[1]?.trim() ?? "";
  return [process.env.CRON_SECRET, process.env.ADMIN_TOKEN].some((secret) => {
    if (!secret || !given) return false;
    const a = Buffer.from(given);
    const b = Buffer.from(secret);
    return a.length === b.length && timingSafeEqual(a, b);
  });
}

/**
 * Writes and publishes this week's news roundup. Runs every Sunday (see vercel.json).
 * Add ?dryRun=1 to see the post without publishing it. Running again the same day
 * updates that day's post instead of adding a second one.
 */
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET && !process.env.ADMIN_TOKEN) {
    return Response.json({ error: "Set CRON_SECRET in Vercel to turn on the weekly roundup." }, { status: 503 });
  }
  if (!allowed(request)) return Response.json({ error: "Wrong or missing token." }, { status: 401 });
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "Set ANTHROPIC_API_KEY in Vercel so the roundup can be written." }, { status: 503 });
  }
  const dryRun = new URL(request.url).searchParams.has("dryRun");
  if (!dryRun && !hasDatabase) return Response.json({ error: "No database is configured." }, { status: 503 });

  try {
    const { post, headlines, feedErrors } = await buildWeeklyRoundup();
    if (dryRun) return Response.json({ dryRun: true, headlines, feedErrors, post });
    const { post: saved, created } = await upsertPost(toPostInput(post));
    console.log(`Weekly roundup ${created ? "published" : "updated"}: /posts/${saved.slug} from ${headlines} headlines`);
    return Response.json({ ok: true, created, url: `/posts/${saved.slug}`, title: saved.title, headlines, feedErrors });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Weekly roundup failed:", message);
    return Response.json({ error: message }, { status: 500 });
  }
}
