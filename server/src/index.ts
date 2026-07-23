import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import chatRouter from "./routes/chat";
import threadsRouter from "./routes/threads";
import uploadRouter from "./routes/upload";

import { migrateOrderDb } from "./lib/orderDb";

const app = express();
const PORT = Number(process.env.PORT ?? 4000);

const normalizeOrigin = (value: string) => value.trim().replace(/\/+$/, "");
const CLIENT_ORIGINS = (process.env.CLIENT_ORIGIN ?? "http://localhost:5173")
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

if (!process.env.CLIENT_ORIGIN && process.env.NODE_ENV === "production") {
  console.warn(
    "\n⚠️  CLIENT_ORIGIN is not set — falling back to http://localhost:5173, " +
      "so browser requests from the deployed frontend will fail CORS.\n",
  );
}

if (!process.env.OLLAMA_API_KEY) {
  console.warn(
    "\n⚠️  OLLAMA_API_KEY is not set. Copy server/.env.example to server/.env and add your key.\n",
  );
}

app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      callback(null, CLIENT_ORIGINS.includes(normalizeOrigin(origin)));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) =>
  res.json({
    ok: true,
    allowedOrigins: CLIENT_ORIGINS,
    missingEnvVars: ["DATABASE_URL", "OLLAMA_MODEL", "GEMINI_API_KEY"].filter(
      (key) => !process.env[key],
    ),
  }),
);

app.use("/api/chat", chatRouter);
app.use("/api/threads", threadsRouter);
app.use("/api/upload-image", uploadRouter);

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(err);
    res.status(500).json({ error: "Internal server error." });
  },
);

if (!process.env.VERCEL) {
  Promise.all([migrateOrderDb()])
    .then(() => {
      app.listen(PORT, () => {
        console.log(`✅ RAG server ready at http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error("Failed to initialize server:", err);
      process.exit(1);
    });
}

export default app;
