import { requireAdmin } from "@/lib/admin-auth";
import { addStockImages, hasDatabase } from "@/lib/posts";

type Payload = { url?: unknown; alt?: unknown; credit?: unknown; creditUrl?: unknown; source?: unknown; license?: unknown };
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/**
 * Adds stock photos used for posts that have none. Needs "Authorization: Bearer $ADMIN_TOKEN".
 * Body: one photo or a list: { url, alt, credit, creditUrl, source, license }.
 */
export async function POST(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  if (!hasDatabase) return Response.json({ error: "No database is configured." }, { status: 503 });
  let data: Payload | Payload[];
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "Send JSON." }, { status: 400 });
  }
  const list = Array.isArray(data) ? data : [data];
  const images = list.map((d) => ({
    url: text(d.url),
    alt: text(d.alt),
    credit: text(d.credit),
    creditUrl: text(d.creditUrl) || null,
    source: text(d.source),
    license: text(d.license),
  }));
  const bad = images.find((i) => !/^https:\/\//.test(i.url) || (i.creditUrl && !/^https?:\/\//.test(i.creditUrl)));
  if (bad || images.length === 0 || images.length > 200) {
    return Response.json({ error: "Each photo needs an https url (1 to 200 per request)." }, { status: 400 });
  }
  return Response.json({ saved: await addStockImages(images) });
}
