import type { IncomingMessage, ServerResponse } from "node:http";

type ExpressLike = (req: IncomingMessage, res: ServerResponse) => void;

let appPromise: Promise<ExpressLike> | null = null;

const loadApp = (): Promise<ExpressLike> => {
  if (!appPromise) {
    appPromise = import("../src/index").then(
      (mod) => mod.default as unknown as ExpressLike,
    );
  }
  return appPromise;
};

const REQUIRED_ENV = ["DATABASE_URL", "OLLAMA_MODEL", "GEMINI_API_KEY"];

export const handler = async (req: IncomingMessage, res: ServerResponse) => {
  try {
    const app = await loadApp();
    return app(req, res);
  } catch (err) {
    appPromise = null;

    const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
    console.error("❌ Server failed to boot:", err);

    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.setHeader(
      "Access-Control-Allow-Origin",
      process.env.CLIENT_ORIGIN?.split(",")[0]?.trim() ?? "*",
    );
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.end(
      JSON.stringify({
        error: "Server failed to start.",
        detail: err instanceof Error ? err.message : String(err),
        missingEnvVars: missing,
      }),
    );
  }
};

export default handler;
