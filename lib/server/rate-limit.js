function createRateLimiter({ limit, windowMs, now = Date.now, maxEntries = 5000 }) {
  const hits = new Map();

  function prune(current) {
    for (const [key, entry] of hits) {
      if (current >= entry.resetAt) hits.delete(key);
    }
    while (hits.size >= maxEntries) {
      const oldestKey = hits.keys().next().value;
      if (oldestKey === undefined) break;
      hits.delete(oldestKey);
    }
  }

  return {
    check(key) {
      const current = now();
      const entry = hits.get(key);
      if (!entry || current >= entry.resetAt) {
        if (hits.size >= maxEntries) prune(current);
        hits.set(key, { count: 1, resetAt: current + windowMs });
        return { allowed: true, retryAfterSeconds: 0 };
      }
      if (entry.count >= limit) {
        return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - current) / 1000)) };
      }
      entry.count += 1;
      return { allowed: true, retryAfterSeconds: 0 };
    },
  };
}

const limiters = Object.freeze({
  "demo-orders:create": createRateLimiter({ limit: 30, windowMs: 60_000 }),
  "demo-orders:status": createRateLimiter({ limit: 90, windowMs: 60_000 }),
  "momo:request": createRateLimiter({ limit: 15, windowMs: 60_000 }),
  "treasury:faucet": createRateLimiter({ limit: 5, windowMs: 60_000 }),
  "admin:treasury-transfer": createRateLimiter({ limit: 10, windowMs: 60_000 }),
  "support:create": createRateLimiter({ limit: 10, windowMs: 60_000 }),
});

function checkRateLimit(scope, userId) {
  const limiter = limiters[scope];
  if (!limiter) throw new Error(`Unknown rate limit scope: ${scope}`);
  return limiter.check(userId);
}

module.exports = { createRateLimiter, checkRateLimit };
