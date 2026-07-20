# SWM Agent

An AI ordering assistant for Sprinkled with Mithaas (SWM) Cake Studio. Customers chat with it the
way they'd message a shop on WhatsApp — describe the cake they want, or just send a reference photo
— and once they confirm, the finished order lands straight in the studio's WhatsApp.

The repo has two apps in it:

- `client/` — the chat UI (React + Vite + MUI)
- `server/` — the API and the agent itself (Express + Mastra + Postgres)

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
- A Postgres database — the server creates whatever tables it needs on first boot, so an empty
  database is fine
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
cp .env.example .env
npm install
npm run dev
```

The client runs at `http://localhost:5173` and talks to the server at `http://localhost:4000` by
default. If you're running the server somewhere else, change `VITE_API_BASE_URL` in `client/.env`.

## Environment variables

Every secret the app needs lives in a local `.env` file, never in the code. `.gitignore` excludes
every `.env` file except `.env.example`, so copy the example and fill in your own values —
`.env.example` is safe to commit because it never holds real keys.

**server/.env**

| Variable | What it's for |
|---|---|
| `PORT` | Port the API listens on (defaults to 4000) |
| `CLIENT_ORIGIN` | The client's origin, for CORS |
| `DATABASE_URL` | Postgres connection string |
| `GEMINI_API_KEY` | Google Gemini key, used by the chat agent and the order-state extractor |
| `OLLAMA_MODEL` | Required for the server to start today; the active chat model is Gemini above |
| `OLLAMA_API_KEY` | Only produces a startup warning if it's missing |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary credentials for reference image uploads |
| `WHATSAPP_API_VERSION` | Graph API version (defaults to v22.0) |
| `WHATSAPP_BUSINESS_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN` | Your WhatsApp Cloud API app |
| `WHATSAPP_RECIPIENT_NUMBER` | The studio's number that should receive new orders |

**client/.env**

| Variable | What it's for |
|---|---|
| `VITE_API_BASE_URL` | Base URL of the server |

## Project layout

```
server/src
  routes/          Express routes — chat, threads, image upload
  lib/             Postgres, Cloudinary, session handling, order-state tracking
  mastra/
    agents/        The agent itself and its system prompt
    tools/         Tools the agent can call (currently: sending the WhatsApp order)

client/src
  api/             Fetch calls to the server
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
# server
cd server && npm run build && npm run start

# client
cd client && npm run build   # outputs to client/dist — serve it with whatever static host you use
```
