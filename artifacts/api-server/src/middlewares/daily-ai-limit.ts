import type { RequestHandler } from "express";

interface Options {
  perUser: number;
  total: number;
  today?: () => string;
}

/**
 * Caps AI requests per UTC day, for each person and for the whole app.
 *
 * Counts live in memory, so a restart resets them and each running copy of the
 * server keeps its own. Set a spending limit with the AI provider as well.
 */
export function dailyAiLimit({
  perUser,
  total,
  today = () => new Date().toISOString().slice(0, 10),
}: Options): RequestHandler {
  let day = "";
  let used = 0;
  const usedBy = new Map<string, number>();

  return (_req, res, next) => {
    if (today() !== day) {
      day = today();
      used = 0;
      usedBy.clear();
    }

    const userId = String(res.locals["userId"]);
    const mine = usedBy.get(userId) ?? 0;
    if (mine >= perUser || used >= total) {
      res.status(429).json({ error: "Today's AI limit has been reached. You can still add tasks line by line." });
      return;
    }

    usedBy.set(userId, mine + 1);
    used += 1;
    next();
  };
}

/** Reads a whole-number limit, falling back when it is missing or invalid. */
export function limitFromEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}
