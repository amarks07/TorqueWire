// Sends Markdown stories to the live site's publishing API, so new posts need no code change.
//
//   SITE_URL=https://your-site.vercel.app ADMIN_TOKEN=... \
//     npm run publish -- path/to/story.md path/to/folder [--category "Monthly recap"] [--author "Adam Marks"]
//
// Each file is "# Title", the story in Markdown, and an optional last line
// "*Sources: Name · Name · [Name](https://link)*". Optional front matter
// (slug, category, author, date, dek, image) goes between --- lines at the top.
// Files named like 2024-09-September.md are treated as monthly recaps: they get
// the slug "september-2024-recap" and are dated the last day of that month.
// Publishing the same slug again updates the post and keeps its votes.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  if (i === -1) return undefined;
  const [, value] = args.splice(i, 2);
  return value;
};
const category = flag("category");
const author = flag("author");
const dryRun = args.includes("--dry-run") && args.splice(args.indexOf("--dry-run"), 1);

const site = (process.env.SITE_URL ?? "").replace(/\/$/, "");
const token = process.env.ADMIN_TOKEN;
if (!dryRun && (!site || !token)) {
  console.error("Set SITE_URL and ADMIN_TOKEN first (the same ADMIN_TOKEN as in Vercel).");
  process.exit(1);
}

const files = args.flatMap((p) =>
  statSync(p).isDirectory()
    ? readdirSync(p).filter((f) => f.endsWith(".md")).sort().map((f) => join(p, f))
    : [p],
);
if (files.length === 0) {
  console.error("Name at least one .md file or folder.");
  process.exit(1);
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

const payloads = files.map((file) => {
  const payload = { markdown: readFileSync(file, "utf8") };
  const recap = /(\d{4})-(\d{2})-[A-Za-z]+\.md$/.exec(basename(file));
  if (recap) {
    const [, year, month] = recap.map(Number);
    payload.slug = `${MONTHS[month - 1]}-${year}-recap`;
    payload.category = "Monthly recap";
    // Last day of the month, 6 PM Chicago time, but never in the future.
    const end = new Date(Date.UTC(year, month, 0, 23, 0, 0));
    payload.publishedAt = new Date(Math.min(end.getTime(), Date.now() - 60_000)).toISOString();
  }
  if (category) payload.category = category;
  if (author) payload.author = author;
  return payload;
});

if (dryRun) {
  for (const p of payloads) console.log(p.slug ?? "(slug from title)", p.publishedAt ?? "", p.markdown.split("\n")[0]);
  process.exit(0);
}

let failed = 0;
for (let i = 0; i < payloads.length; i += 25) {
  const res = await fetch(`${site}/api/posts`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify(payloads.slice(i, i + 25)),
  });
  const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (!data.results) {
    console.error(`Request failed: ${data.error}`);
    process.exit(1);
  }
  for (const r of data.results) {
    if (r.ok) console.log(`${r.created ? "added  " : "updated"} ${site}${r.url}`);
    else {
      failed++;
      console.error(`failed  ${files[i + r.index]}: ${r.error}`);
    }
  }
  if (i + 25 >= payloads.length) console.log(`\n${data.total} posts on the site.`);
}
process.exit(failed ? 1 : 0);
