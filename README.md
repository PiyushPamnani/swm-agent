# SWM Agent

An AI ordering assistant for Sprinkled with Mithaas (SWM) Cake Studio. Customers chat with it the
way they'd message a shop on WhatsApp — describe the cake they want, or just send a reference photo
— and once they confirm, the finished order lands straight in the studio's WhatsApp.

The repo has two apps in it:

- `client/` — the chat UI (React + Vite + MUI) — deployed at `https://swm-agent-ykp3.vercel.app`
- `server/` — the API and the agent itself (Express + Mastra + Postgres) — deployed at
  `https://swm-agent.vercel.app`

Both deploy to Vercel as two separate projects. See [Deploying](#deploying-to-vercel) below.

## How it works

- The customer talks to the agent in the browser. It walks them through name, delivery date, an
  optional reference image, cake type, tiers/flavours, delivery or pickup, and a phone number — one
  question at a time, skipping anything it already knows.
- If a reference image is attached, the agent can see it directly and uses it to work out the cake
  type and whether it's tiered, instead of asking.
- Conversation history and a running "order state" both live in Postgres, so a customer can leave
  mid-order and pick up where they left off.
- Reference images are uploaded to Cloudinary.
- Once the customer confirms, the order is saved to Postgres and pushed to the studio's WhatsApp
  number through the WhatsApp Cloud API — the order details as a text message, plus the reference
  photo itself if one was attached.

## Requirements

- Node 20 or newer
- A Postgres database. Running locally, the server creates whatever tables it needs on first boot,
  so an empty database is fine. On Vercel there is no boot step — run `npm run migrate` once
  yourself (see [Database migrations](#database-migrations))
- A Cloudinary account (the free tier is enough) for image uploads
- A Google AI Studio API key — Gemini powers both the chat agent and the order-state tracking
- A WhatsApp Cloud API app, if you want order notifications. The app still works without one; it
  just logs a warning and skips that step

## Running it locally

**Server**

```
cd server
cp .env.example .env   # fill in the values, see below
npm install
npm run dev
```

**Client**, in a separate terminal:

```
cd client
npm install
npm run dev
```

The client runs at `http://localhost:5173`.

> **Heads up:** to run against a local server, edit that file to `http://localhost:4000` — and remember to change it back
> before committing, or the deployed frontend will call your laptop.

## Environment variables

Every secret the app needs lives in a local `.env` file, never in the code. `.gitignore` excludes
every `.env` file except `.env.example`, so copy the example and fill in your own values —
`.env.example` is safe to commit because it never holds real keys.

The same variables must also be set in the Vercel dashboard for the deployed backend.

**server/.env**

| Variable | What it's for |
|---|---|
| `PORT` | Port the API listens on locally (defaults to 4000). Ignored on Vercel |
| `CLIENT_ORIGIN` | Allowed browser origin(s) for CORS. Accepts a comma-separated list; trailing slashes are ignored. **Must** be set in production or browser requests are blocked |
| `DATABASE_URL` | Postgres connection string. Use a **pooled** endpoint in production (see below) |
| `PG_POOL_MAX` | Max Postgres connections per instance (defaults to 3, tuned for serverless) |
| `GEMINI_API_KEY` | Google Gemini key, used by the chat agent and the order-state extractor |
| `OLLAMA_MODEL` | Is optional - the active chat model is Gemini above |
| `OLLAMA_API_KEY` | Only produces a startup warning if it's missing |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary credentials for reference image uploads |
| `WHATSAPP_API_VERSION` | Graph API version (defaults to v22.0) |
| `WHATSAPP_BUSINESS_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN` | Your WhatsApp Cloud API app |
| `WHATSAPP_RECIPIENT_NUMBER` | The studio's number that should receive new orders |

`DATABASE_URL`, and `GEMINI_API_KEY` are hard requirements — the server throws on
startup without them.

### Database migrations

Every statement is idempotent, so this is safe to re-run:

```
cd server
npm run migrate
```

Locally this also runs automatically before the server starts. On Vercel it does not — there is no
long-lived boot step — so run it yourself against the production database whenever the schema
changes.

## Deploying to Vercel

The backend is an Express app served by a **single serverless function**, not a long-lived server.
The whole app is bundled into one self-contained ESM file that Vercel runs as that function.

| File | Why it exists |
|---|---|
| `server/esbuild.config.mjs` | Bundles `src/index.ts` and all dependencies into `api/index.js` as **ESM** |
| `server/api/index.js` | The function entrypoint — **generated** by the build, git-ignored, never committed |
| `server/vercel.json` | Runs the bundle step (`buildCommand`), keeps the static output empty, and rewrites every path to the function |
| `server/public/` | An intentionally empty static output directory. Without it Vercel auto-detects `dist/` as static output and serves the compiled source instead of running the function |
| `server/.vercelignore` | Keeps `dist/`, `node_modules/`, and `.env` files out of the deployment |

`server/src/index.ts` exports the Express app and only calls `app.listen()` when `process.env.VERCEL`
is unset, so the same source works locally and on Vercel.

**Why an ESM bundle, specifically.** `package.json` sets `"type": "module"`, so Node loads every
`.js` as ESM. The build therefore emits ESM (`format: "esm"`). Emitting CommonJS instead is what
caused the recurring "This Serverless Function has crashed" — a CJS bundle uses `module.exports`,
which does not exist in an ESM context (`ReferenceError: module is not defined`). Bundling everything
into one file also means there is **no runtime module resolution** on Vercel, which avoids the
`Cannot find module '../src/index'` failures seen with un-bundled dynamic imports.

**Build the exact artifact locally before deploying:**

```
cd server
npm run vercel-build          # produces api/index.js (ESM)
head -c 80 api/index.js       # first line must start with `import ... from 'module'` (ESM),
                              # not `module.exports` (CJS) — CJS is the crash.
```

### Project setup

Two Vercel projects, each with its **Root Directory** set to the matching folder:

| Project | Root Directory | Framework preset |
|---|---|---|
| Backend | `server` | Other |
| Frontend | `client` | Vite |

Set every `server/.env` variable on the backend project, plus `NODE_ENV=production` and
`CLIENT_ORIGIN` pointing at the frontend origin (no trailing slash, no path):

```
CLIENT_ORIGIN=https://swm-agent-ykp3.vercel.app
NODE_ENV=production
```

### Continuous deployment

`.github/workflows/main.yml` deploys both projects on every push to `master` via the Vercel CLI. It
needs these repository secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_BACKEND`, and
`VERCEL_PROJECT_ID_FRONTEND`.

### Things to watch

- **Postgres connections.** Every concurrent invocation is its own process with its own pool, so
  point `DATABASE_URL` at a pooled/PgBouncer endpoint (Neon's `-pooler` host, Supabase's pooler).
  `PG_POOL_MAX` defaults to 3 per instance.
- **Streaming timeouts.** `/api/chat` holds an SSE connection open while the agent replies.
  `vercel.json` sets `maxDuration` to 60s, the Hobby-plan ceiling. A long turn (image plus tool
  calls) can be cut off mid-stream; Pro allows up to 300s. This is the least comfortable part of
  running a streaming agent on serverless.
- **Cross-site cookies.** The session cookie is `SameSite=None; Secure` when `NODE_ENV=production`,
  so the API must be served over HTTPS and `CLIENT_ORIGIN` must match exactly.

### Health check

```
curl -s https://swm-agent.vercel.app/api/health
```

```json
{ "ok": true, "allowedOrigins": ["https://swm-agent-ykp3.vercel.app"], "missingEnvVars": [] }
```

A non-empty `missingEnvVars` names exactly what still needs setting.

## Project layout

```
server
  api/index.ts     Vercel serverless entrypoint (default export + boot error boundary)
  public/          Empty static output dir, so all routes fall through to the function
  vercel.json      Routing, build and function config
  src/
    index.ts       Express app — exported for Vercel, listens only when run directly
    migrate.ts     Standalone, idempotent schema migration (npm run migrate)
    routes/        Express routes — chat, threads, image upload
    lib/           Postgres, Cloudinary, session handling, order-state tracking
    mastra/
      agents/      The agent itself and its system prompt
      tools/       Tools the agent can call (currently: sending the WhatsApp order)

client/src
  api/             Fetch calls to the server (config.ts holds the backend URL)
  components/      Chat UI pieces
  hooks/           useChat — the streaming chat state machine
  pages/           Routed pages
  types/           Shared TS types
```

## A note on the agent's behaviour

Most of what the agent asks, in what order, and how it talks about pricing, hours, and links lives
in `server/src/mastra/agents/system-prompt.ts` as one long prompt, not as code branches. If you need
to change the order flow, the questions, or the wording, that's the file to edit — the surrounding
TypeScript just wires up streaming, memory, and the WhatsApp tool call.

## Building for production

```
# server — only needed for a traditional always-on host; Vercel builds the function itself
cd server && npm run build && npm run start

# client
cd client && npm run build   # outputs to client/dist
```
