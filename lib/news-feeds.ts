import "server-only";
import { XMLParser } from "fast-xml-parser";

/** A news outlet's RSS or Atom feed. */
export type Feed = { name: string; url: string };

/** One headline pulled from a feed. */
export type FeedItem = { source: string; title: string; url: string; summary: string; publishedAt: string };

// Where the weekly roundup looks for stories. Set NEWS_FEEDS in Vercel to replace
// this list: one feed per line, "Name | https://feed-url".
export const DEFAULT_FEEDS: Feed[] = [
  { name: "Google News (autos)", url: "https://news.google.com/rss/search?q=automotive+OR+automaker+OR+carmaker+when:7d&hl=en-US&gl=US&ceid=US:en" },
  { name: "Motor1", url: "https://www.motor1.com/rss/news/all/" },
  { name: "Car and Driver", url: "https://www.caranddriver.com/rss/all.xml/" },
  { name: "Road & Track", url: "https://www.roadandtrack.com/rss/all.xml/" },
  { name: "MotorTrend", url: "https://www.motortrend.com/feed/" },
  { name: "The Drive", url: "https://www.thedrive.com/feed" },
  { name: "Jalopnik", url: "https://jalopnik.com/rss" },
  { name: "Carscoops", url: "https://www.carscoops.com/feed/" },
  { name: "Autocar", url: "https://www.autocar.co.uk/rss" },
  { name: "Electrek", url: "https://electrek.co/feed/" },
  { name: "InsideEVs", url: "https://insideevs.com/rss/news/all/" },
];

export function configuredFeeds(): Feed[] {
  const custom = (process.env.NEWS_FEEDS ?? "")
    .split("\n")
    .map((line) => line.split("|").map((s) => s.trim()))
    .filter(([name, url]) => name && url && /^https?:\/\//.test(url))
    .map(([name, url]) => ({ name, url }));
  return custom.length > 0 ? custom : DEFAULT_FEEDS;
}

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", textNodeName: "#text" });

const list = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

// Feed fields can be plain text, CDATA, or an object with "#text".
function text(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (typeof v === "object" && "#text" in v) return text((v as { "#text": unknown })["#text"]);
  return "";
}

function clean(s: string, max: number): string {
  const plain = s
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > max ? `${plain.slice(0, max - 1).trimEnd()}…` : plain;
}

function atomLink(v: unknown): string {
  for (const l of list(v as Record<string, string> | Record<string, string>[])) {
    if (typeof l === "string") return l;
    if (!l["@_rel"] || l["@_rel"] === "alternate") return l["@_href"] ?? "";
  }
  return "";
}

/** Reads one feed. Returns the items published at or after `since`. */
export async function readFeed(feed: Feed, since: Date): Promise<FeedItem[]> {
  const res = await fetch(feed.url, {
    headers: { "User-Agent": "TorqueWireBot/1.0 (+weekly roundup)", Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  }).catch((err) => {
    throw new Error(`${feed.name}: ${err instanceof Error ? err.message : String(err)}`);
  });
  if (!res.ok) throw new Error(`${feed.name}: HTTP ${res.status}`);
  const doc = parser.parse(await res.text());

  const rssItems = list(doc?.rss?.channel?.item).map((it: Record<string, unknown>) => {
    // Google News names the real publisher in <source> and puts it after " - " in the title.
    const publisher = text(it.source);
    let title = text(it.title);
    if (publisher && title.endsWith(` - ${publisher}`)) title = title.slice(0, -(publisher.length + 3));
    return {
      source: publisher || feed.name,
      title,
      url: text(it.link),
      summary: text(it.description) || text(it["content:encoded"]),
      date: text(it.pubDate) || text(it["dc:date"]),
    };
  });
  const atomItems = list(doc?.feed?.entry).map((it: Record<string, unknown>) => ({
    source: feed.name,
    title: text(it.title),
    url: atomLink(it.link),
    summary: text(it.summary) || text(it.content),
    date: text(it.published) || text(it.updated),
  }));

  return [...rssItems, ...atomItems]
    .map((it) => ({ ...it, time: new Date(it.date).getTime() }))
    .filter((it) => it.title && /^https?:\/\//.test(it.url) && !Number.isNaN(it.time) && it.time >= since.getTime())
    .slice(0, 40)
    .map((it) => ({
      source: clean(it.source, 60),
      title: clean(it.title, 200),
      url: it.url.trim(),
      summary: clean(it.summary, 300),
      publishedAt: new Date(it.time).toISOString(),
    }));
}

/** Reads every feed at once. A feed that fails is reported and skipped. */
export async function gatherHeadlines(since: Date, feeds = configuredFeeds()) {
  const results = await Promise.allSettled(feeds.map((f) => readFeed(f, since)));
  const errors: string[] = [];
  const seen = new Set<string>();
  const items: FeedItem[] = [];
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      errors.push(r.reason instanceof Error ? r.reason.message : `${feeds[i].name}: ${String(r.reason)}`);
      return;
    }
    for (const item of r.value) {
      const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (seen.has(key) || seen.has(item.url)) continue;
      seen.add(key);
      seen.add(item.url);
      items.push(item);
    }
  });
  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return { items: items.slice(0, 300), errors };
}
