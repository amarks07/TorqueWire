import { requireAdmin } from "@/lib/admin-auth";
import { deletePost, hasDatabase } from "@/lib/posts";

/** Removes a post and its votes. Needs "Authorization: Bearer $ADMIN_TOKEN". */
export async function DELETE(request: Request, { params }: RouteContext<"/api/posts/[slug]">) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  if (!hasDatabase) return Response.json({ error: "No database is configured." }, { status: 503 });
  const { slug } = await params;
  const deleted = await deletePost(slug);
  return Response.json({ deleted }, { status: deleted ? 200 : 404 });
}
