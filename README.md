# Torque Wire

A Chicago car news site: a home page with the newest and hottest stories, upvotes and downvotes, and easy sharing. Built with Next.js and hosted on Vercel.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without a database the site shows sample posts and keeps votes in memory.

## Connect a database (Vercel)

1. In the Vercel project, open **Storage** and create a **Neon** Postgres database, then connect it to the project. Vercel adds `DATABASE_URL` for you.
2. Redeploy. The site creates its tables on the first visit, and votes are saved, one per visitor (an anonymous cookie).

   (To create the tables ahead of time instead: `npx vercel env pull .env.local && npm run db:setup`.)

## Publishing posts

Posts live in the database, so adding or editing a story never needs a code change or a redeploy.

1. In Vercel, add an environment variable `ADMIN_TOKEN` with a long random value (`openssl rand -hex 32`) and redeploy once.
2. Publish Markdown files from your computer:

   ```bash
   SITE_URL=https://your-site.vercel.app ADMIN_TOKEN=... npm run publish -- content/monthly-recaps
   ```

   A story file is `# Title`, the story in Markdown (`## Subheading`, `**bold**`, `*italic*`, `[link](https://...)`, `- lists`), and an optional last line `*Sources: Name · Name · [Name](https://link)*`. Optional front matter between `---` lines sets `slug`, `category`, `author`, `date`, `dek` and `image`. Without an author the story is marked AI-assisted. Publishing the same slug again updates it and keeps its votes. A future `date` keeps the story hidden until then.

3. Anything else can publish over HTTP:

   ```bash
   curl -X POST https://your-site.vercel.app/api/posts \
     -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
     -d '{"title":"...","body":"Markdown...","category":"News","sources":[{"name":"Reuters","url":"https://..."}]}'
   ```

   Send a list to publish up to 100 at once, or raw Markdown with `Content-Type: text/markdown`. `DELETE /api/posts/<slug>` removes a story.

`content/monthly-recaps/` holds the starter archive (monthly recaps, June 2022 onward), and `content/starter-posts.json` is the same posts ready to load. The site loads that file into the database once, the first time it runs against a database, and records that in a `site_meta` table so it never happens again. After that, posts come only through the publishing API.

## Weekly news roundup

A Claude scheduled task (set up in the Torque Wire project on claude.ai) runs every Sunday morning. It researches the week's biggest automotive stories on the web, writes one roundup post in the house style, and publishes it through `POST /api/posts` with slug `week-in-review-YYYY-MM-DD` and category "Weekly roundup". Nothing in this repo or in Vercel needs to change for it, beyond `ADMIN_TOKEN` being set.

## How it's put together

- `app/page.tsx`: home page (cover story, "On the lift" feed with Newest / Hottest / Top this week, the hot list)
- `app/posts/[slug]/page.tsx`: story page with the vote rail, share menu, sources and AI note
- `app/actions.ts`: the vote server action
- `app/api/posts`: the publishing API (`lib/post-input.ts` checks posts, `lib/markdown.ts` parses and renders Markdown)
- `scripts/publish.mjs`: sends Markdown files to the publishing API
- `lib/posts.ts`: all database reads and writes (falls back to `lib/seed.ts`)
- `db/schema.sql`: tables for posts and votes

"Hottest" ranks by votes weighted by age; "Top this week" is the stories with the most votes cast in the last seven days. The feed pages through every story, 12 at a time.
