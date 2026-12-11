# Sellbird

Outreach platform: find clients, understand them, and send them the best offer.

- Connect any AI provider (OpenAI, Anthropic, Gemini, or any OpenAI-compatible endpoint)
- Connect Gmail / Workspace / SMTP mailboxes with warmup simulation
- 8-stage pipeline: Discovered → Researched → Contact found → Email verified → Draft ready → Approved → Sent → Replied

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · recharts · lucide-react
Node.js >= 20.9 (pinned via `.nvmrc` and `engines`)

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Data is stored in `data/db.json` (auto-created with seed data on first run). Set `DATA_DIR` to override the storage directory.

## Deploy on Vercel

Import the repo at [vercel.com/new](https://vercel.com/new) — zero config needed. The build was verified with a clean `npm install && npm run build`.

> Note: the JSON file store is fine for local/demo use, but on Vercel serverless the filesystem is ephemeral — data resets between invocations. Swap `src/lib/store.ts` for a database (e.g. Vercel Postgres, Upstash, Supabase) for production persistence.
