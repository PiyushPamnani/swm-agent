import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";

const SESSION_COOKIE = "swm_session_id";
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export function getOrCreateResourceId(req: Request, res: Response): string {
  const existing = req.cookies?.[SESSION_COOKIE];
  if (typeof existing === "string" && existing.length > 0) {
    return existing;
  }

  const resourceId = randomUUID();
  res.cookie(SESSION_COOKIE, resourceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: ONE_YEAR_MS,
  });
  return resourceId;
}
