// Rate limiting middleware (Phase 2 — Career Intelligence Suite).
// In-memory sliding window keyed per user (falls back to IP for anonymous
// routes). Suitable for the current single-instance deployment; swap the
// store for Redis if the API is ever scaled horizontally.

const buckets = new Map();

// Periodic pruning keeps the map from growing unbounded.
const sweeper = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) buckets.delete(key);
  }
}, 60 * 1000);
if (sweeper.unref) sweeper.unref();

/**
 * @param {object} opts
 * @param {number} [opts.windowMs] - window length (default 10 minutes)
 * @param {number} [opts.max] - max requests per window per key
 * @param {string} [opts.name] - bucket namespace (separate limits per feature)
 */
const rateLimit = ({ windowMs = 10 * 60 * 1000, max = 10, name = "default" } = {}) => {
  return (req, res, next) => {
    const key = `${name}:${req.userId || req.ip || "unknown"}`;
    const now = Date.now();

    let entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        success: false,
        message: `Too many requests. Try again in ${retryAfterSec}s.`,
      });
    }

    return next();
  };
};

module.exports = { rateLimit };
