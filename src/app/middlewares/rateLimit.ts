import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status-codes";
import AppError from "../errorHelpers/appError";

// A fixed-window limit per client IP, kept in memory: it resets on restart and each server
// instance counts on its own, which is enough for one VPS. Each call has its own counters.
export const rateLimit = ({ windowMs, max, message }: { windowMs: number; max: number; message: string }) => {
  const hits = new Map<string, { count: number; resetAt: number }>();
  let nextSweep = 0;

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();

    // Forget finished windows so the map cannot grow without end
    if (now >= nextSweep) {
      hits.forEach((entry, key) => {
        if (entry.resetAt <= now) hits.delete(key);
      });
      nextSweep = now + windowMs;
    }

    const key = req.ip ?? "unknown";
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    if (entry.count > max) {
      res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
      next(new AppError(httpStatus.TOO_MANY_REQUESTS, message));
      return;
    }
    next();
  };
};
