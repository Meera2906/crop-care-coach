import { NextFunction, Request, Response } from "express";

interface RateLimitOptions {
  windowMs: number;
  max: number;
  keyPrefix: string;
  keyGenerator?: (req: Request) => string;
  message?: string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Lightweight fixed-window in-memory rate limiter.
 *
 * Security note: Uses `req.socket.remoteAddress` (or `req.ip` only when Express
 * `trust proxy` is explicitly configured by the deployment) so spoofed
 * `X-Forwarded-For` headers cannot bypass limits.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const {
    windowMs,
    max,
    keyPrefix,
    keyGenerator = (req) => req.socket.remoteAddress ?? "unknown",
    message = "Too many requests. Please try again later.",
  } = options;

  const buckets = new Map<string, Bucket>();

  // Periodically remove expired buckets; unref so it never keeps tests/CLI alive.
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [k, b] of buckets.entries()) {
      if (b.resetAt <= now) buckets.delete(k);
    }
  }, windowMs);
  if (typeof timer.unref === "function") timer.unref();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = `${keyPrefix}:${keyGenerator(req)}`;
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    existing.count += 1;
    if (existing.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({ error: message });
    }

    return next();
  };
}
