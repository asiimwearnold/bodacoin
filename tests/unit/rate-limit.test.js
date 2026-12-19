const test = require("node:test");
const assert = require("node:assert/strict");
const { createRateLimiter } = require("../../lib/server/rate-limit.js");

test("allows requests up to the limit and blocks the next one", () => {
  let current = 1_000;
  const limiter = createRateLimiter({ limit: 2, windowMs: 60_000, now: () => current });

  assert.deepEqual(limiter.check("user-a"), { allowed: true, retryAfterSeconds: 0 });
  assert.deepEqual(limiter.check("user-a"), { allowed: true, retryAfterSeconds: 0 });
  assert.deepEqual(limiter.check("user-a"), { allowed: false, retryAfterSeconds: 60 });
});

test("tracks separate keys independently", () => {
  let current = 0;
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now: () => current });

  assert.equal(limiter.check("user-a").allowed, true);
  assert.equal(limiter.check("user-a").allowed, false);
  assert.equal(limiter.check("user-b").allowed, true);
});

test("resets after the time window", () => {
  let current = 0;
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now: () => current });

  assert.equal(limiter.check("user-a").allowed, true);
  current = 30_000;
  assert.deepEqual(limiter.check("user-a"), { allowed: false, retryAfterSeconds: 30 });
  current = 60_000;
  assert.deepEqual(limiter.check("user-a"), { allowed: true, retryAfterSeconds: 0 });
});
