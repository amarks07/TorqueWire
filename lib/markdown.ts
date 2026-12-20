// Small, dependency-free Markdown helpers for post bodies.
// Supports what our posts use: ## and ### headings, paragraphs, "- " lists,
// "> " quotes, **bold**, *italic* and [links](https://...).

export type Block =
  | { type: "h2" | "h3" | "p" | "quote"; text: string }
  | { type: "ul"; items: string[] };

export function parseBlocks(md: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of md.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    const text = chunk.trim();
    if (!text) continue;
    const lines = text.split("\n").map((l) => l.trim());
    if (text.startsWith("### ")) blocks.push({ type: "h3", text: text.slice(4).trim() });
    else if (text.startsWith("## ")) blocks.push({ type: "h2", text: text.slice(3).trim() });
    else if (text.startsWith("# ")) blocks.push({ type: "h2", text: text.slice(2).trim() });
    else if (lines.every((l) => /^[-*] /.test(l)))
      blocks.push({ type: "ul", items: lines.map((l) => l.slice(2).trim()) });
    else if (lines.every((l) => l.startsWith(">")))
      blocks.push({ type: "quote", text: lines.map((l) => l.replace(/^>\s?/, "")).join(" ") });
    else blocks.push({ type: "p", text: lines.join(" ") });
  }
  return blocks;
}

export type Inline =
  | { type: "text"; text: string }
  | { type: "strong" | "em"; text: string }
  | { type: "link"; text: string; href: string };

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ type: "text", text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ type: "strong", text: m[1] });
    else if (m[2] !== undefined) out.push({ type: "em", text: m[2] });
    else out.push({ type: "link", text: m[3], href: m[4] });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

/** Plain text with Markdown marks removed, for descriptions and previews. */
export function stripInline(text: string): string {
  return parseInline(text).map((p) => p.text).join("");
}

export type ParsedPost = {
  title: string;
  dek: string;
  body: string;
  sources: { name: string; url?: string }[];
  meta: Record<string, string>;
};

/**
 * Turns a Markdown story into post fields:
 * - optional front matter between --- lines (slug, category, author, date, dek, image)
 * - "# Title" on the first line
 * - a closing "*Sources: A · B · C*" line becomes the sources list
 *   (a source can be a Markdown link to keep its URL)
 * - the dek is the front matter's dek, or the first sentence of the first paragraph
 */
export function parseMarkdownPost(md: string): ParsedPost {
  let text = md.replace(/\r\n/g, "\n").trim();
  const meta: Record<string, string> = {};
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (fm) {
    for (const line of fm[1].split("\n")) {
      const m = /^([A-Za-z_]+):\s*(.*)$/.exec(line.trim());
      if (m) meta[m[1].toLowerCase()] = m[2].replace(/^["']|["']$/g, "").trim();
    }
    text = text.slice(fm[0].length).trim();
  }

  let title = meta.title ?? "";
  const h1 = /^# (.+)\n?/.exec(text);
  if (h1) {
    title ||= h1[1].trim();
    text = text.slice(h1[0].length).trim();
  }

  let sources: ParsedPost["sources"] = [];
  const src = /\n*\*?Sources?:\s*([^\n]+?)\*?\s*$/i.exec(text);
  if (src) {
    sources = src[1]
      .split(/\s+·\s+|\s*;\s*/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        const link = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(s);
        return link ? { name: link[1], url: link[2] } : { name: s };
      });
    text = text.slice(0, src.index).trim();
  }

  let dek = meta.dek ?? meta.description ?? "";
  if (!dek) {
    const first = parseBlocks(text).find((b) => b.type === "p");
    if (first && first.type === "p") dek = summarize(stripInline(first.text));
  }

  return { title, dek, body: text, sources, meta };
}

const ABBREVIATIONS = /(?:\b[A-Z]\.|\b(?:Inc|Corp|Co|Ltd|No|Mr|Ms|Dr|St|vs|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.)$/;

/** Whole sentences from the start of a paragraph, about 90 to 240 characters. */
export function summarize(text: string, min = 90, max = 240): string {
  const sentences: string[] = [];
  let start = 0;
  for (const m of text.matchAll(/[.!?]["”’)]?(?=\s+["“(]?[A-Z0-9])/g)) {
    const end = m.index + m[0].length;
    const candidate = text.slice(start, end);
    if (ABBREVIATIONS.test(text.slice(0, end))) continue;
    sentences.push(candidate.trim());
    start = end;
  }
  if (start < text.length) sentences.push(text.slice(start).trim());

  let out = "";
  for (const sentence of sentences) {
    if (out && (out.length >= min || out.length + sentence.length + 1 > max)) break;
    out = out ? `${out} ${sentence}` : sentence;
  }
  if (out.length > max) out = `${out.slice(0, max).replace(/\s+\S*$/, "")}…`;
  return out;
}

export function slugify(s: string, maxWords = 10): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .slice(0, maxWords)
    .join("-");
}
