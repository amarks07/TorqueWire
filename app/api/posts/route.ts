import { requireAdmin } from "@/lib/admin-auth";
import { toPostInput, type PostPayload } from "@/lib/post-input";
import { countPosts, hasDatabase, upsertPost } from "@/lib/posts";

/**
 * Publishes posts. Needs "Authorization: Bearer $ADMIN_TOKEN".
 * Body: one post or a list of posts as JSON (see PostPayload), or raw Markdown
 * with Content-Type text/markdown. A post with an existing slug is updated.
 */
export async function POST(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  if (!hasDatabase) return Response.json({ error: "No database is configured." }, { status: 503 });

  let payloads: PostPayload[];
  try {
    const type = request.headers.get("content-type") ?? "";
    if (type.includes("json")) {
      const data = await request.json();
      payloads = Array.isArray(data) ? data : [data];
    } else {
      payloads = [{ markdown: await request.text() }];
    }
  } catch {
    return Response.json({ error: "Could not read the request body." }, { status: 400 });
  }
  if (payloads.length === 0 || payloads.length > 100) {
    return Response.json({ error: "Send between 1 and 100 posts at a time." }, { status: 400 });
  }

  const results = [];
  for (const [i, payload] of payloads.entries()) {
    try {
      const { post, created } = await upsertPost(toPostInput(payload));
      results.push({ ok: true, created, slug: post.slug, url: `/posts/${post.slug}`, publishedAt: post.publishedAt });
    } catch (err) {
      results.push({ ok: false, index: i, error: err instanceof Error ? err.message : String(err) });
    }
  }
  const failed = results.filter((r) => !r.ok).length;
  return Response.json(
    { results, failed, total: await countPosts() },
    { status: failed === results.length ? 400 : 200 },
  );
}
