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

Open http://localhost:3000. Data (db.json + account.json) is stored in `./data`. Set `DATA_DIR` to override the storage directory.

## Deploy on Vercel

Import the repo at [vercel.com/new](https://vercel.com/new) — zero config needed. The app auto-detects its storage backend:

| Mode | When | Persistence |
|------|------|-------------|
| `blob` | `BLOB_READ_WRITE_TOKEN` is set (connect a Vercel Blob store) | **Persistent + encrypted at rest (AES-256-GCM)** |
| `tmp` | on Vercel without a Blob store | Works immediately, but data resets when serverless instances recycle |
| `file` | local / self-hosted (`./data` or `DATA_DIR`) | Persistent on your machine |

**Recommended (30 seconds):** Vercel Dashboard → your project → **Storage** → **Create Database/Blob** → pick **Blob** → connect it to this project → redeploy. The `BLOB_READ_WRITE_TOKEN` is injected automatically, and the app switches to permanent encrypted storage (a green banner confirms it; an amber banner shows until then).

### Environment variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `BLOB_READ_WRITE_TOKEN` | Recommended | Auto-set when you connect a Vercel Blob store — enables persistent encrypted storage |
| `AUTH_SECRET` | Recommended | Key for session cookies + blob encryption. Use a long random string (`openssl rand -hex 32`). Changing it invalidates sessions and previously stored blob data |
| `AUTH_EMAIL` + `AUTH_PASSWORD` | Optional | Hard-code the operator account. When unset, the first-run registration flow creates the account |

### Deployment protection

By default Vercel may gate preview URLs behind SSO login. To make the app publicly reachable at its URL, go to Project → **Settings** → **Deployment Protection** and disable SSO protection. The app still enforces its own login (signed session cookie, middleware-guarded routes).
