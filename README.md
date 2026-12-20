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

## How it's put together

- `app/page.tsx`: home page (cover story, "On the lift" feed with Newest / Hottest / Top this week, the hot list)
- `app/posts/[slug]/page.tsx`: story page with the vote rail, share menu, sources and AI note
- `app/actions.ts`: the vote server action
- `lib/posts.ts`: all database reads and writes (falls back to `lib/seed.ts`)
- `db/schema.sql`: tables for posts and votes

"Hottest" ranks by votes weighted by age; "Top this week" is the most votes in the last seven days.
