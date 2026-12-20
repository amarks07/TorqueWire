import { parseMarkdownPost, slugify } from "./markdown";
import type { PostInput, Source } from "./types";

/** Fields the publishing API accepts. Send `markdown`, the separate fields, or both (fields win). */
export type PostPayload = {
  markdown?: string;
  slug?: string;
  title?: string;
  dek?: string;
  body?: string;
  category?: string;
  author?: string | null;
  aiAssisted?: boolean;
  sources?: (Source | string)[];
  imageUrl?: string | null;
  publishedAt?: string | null;
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/** Validates a payload and turns it into a post. Throws an Error with a readable message. */
export function toPostInput(payload: PostPayload): PostInput {
  if (!payload || typeof payload !== "object") throw new Error("Send a JSON object.");
  const parsed = payload.markdown ? parseMarkdownPost(String(payload.markdown)) : null;
  const meta = parsed?.meta ?? {};

  const title = str(payload.title) ?? parsed?.title;
  if (!title) throw new Error("A title is required (a `title` field or a `# Title` line).");
  const body = str(payload.body) ?? parsed?.body;
  if (!body) throw new Error("A body is required (a `body` field or Markdown text).");

  const slug = slugify(str(payload.slug) ?? meta.slug ?? title, 10);
  if (!slug) throw new Error("Could not make a slug from the title.");

  const rawSources = payload.sources ?? parsed?.sources ?? [];
  if (!Array.isArray(rawSources)) throw new Error("`sources` must be a list.");
  const sources: Source[] = rawSources
    .map((s) => (typeof s === "string" ? { name: s } : s))
    .filter((s): s is Source => !!s && typeof s.name === "string" && s.name.trim() !== "")
    .map((s) => {
      const url = str(s.url);
      if (url && !/^https?:\/\//.test(url)) throw new Error(`Source link must start with http(s): ${url}`);
      return url ? { name: s.name.trim(), url } : { name: s.name.trim() };
    });

  const rawDate = payload.publishedAt !== undefined ? payload.publishedAt : (meta.date ?? null);
  let publishedAt: string | null = null;
  if (rawDate) {
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) throw new Error(`Could not read the date: ${rawDate}`);
    publishedAt = d.toISOString();
  }

  const imageUrl = str(payload.imageUrl ?? undefined) ?? meta.image ?? null;
  if (imageUrl && !/^https?:\/\//.test(imageUrl)) throw new Error("`imageUrl` must start with http(s).");

  const author = payload.author !== undefined ? str(payload.author ?? undefined) ?? null : (meta.author ?? null);
  const aiMeta = meta.ai_assisted ?? meta.aiassisted;
  const aiAssisted =
    typeof payload.aiAssisted === "boolean" ? payload.aiAssisted : aiMeta ? aiMeta === "true" : !author;

  return {
    slug,
    title,
    dek: str(payload.dek) ?? parsed?.dek ?? "",
    body,
    category: (str(payload.category) ?? meta.category ?? "News").toUpperCase(),
    author,
    aiAssisted,
    sources,
    imageUrl,
    publishedAt,
  };
}
