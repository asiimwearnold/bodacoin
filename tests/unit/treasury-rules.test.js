const test = require("node:test");
const assert = require("node:assert/strict");
const { parseBodaAmount, faucetNextEligibleAt, isFaucetEligible } = require("../../lib/server/treasury-rules.js");

test("parseBodaAmount validates positive amounts and decimal places", () => {
  const bounds = { min: 0, max: 1_000_000, maxDecimals: 6 };
  assert.deepEqual(parseBodaAmount("100", bounds), { text: "100", amount: 100 });
  assert.deepEqual(parseBodaAmount(" 12.5 ", bounds), { text: "12.5", amount: 12.5 });
  assert.deepEqual(parseBodaAmount("0.000001", bounds), { text: "0.000001", amount: 0.000001 });
  assert.deepEqual(parseBodaAmount(1_000_000, bounds), { text: "1000000", amount: 1_000_000 });
  assert.equal(parseBodaAmount("0", bounds), null);
  assert.equal(parseBodaAmount("-1", bounds), null);
  assert.equal(parseBodaAmount("1000000.000001", bounds), null);
  assert.equal(parseBodaAmount("1.1234567", bounds), null);
  assert.equal(parseBodaAmount("1e3", bounds), null);
  assert.equal(parseBodaAmount("abc", bounds), null);
  assert.equal(parseBodaAmount(null, bounds), null);
});

test("faucetNextEligibleAt adds the cooldown window", () => {
  assert.equal(faucetNextEligibleAt("2026-01-01T00:00:00.000Z", 24).toISOString(), "2026-01-02T00:00:00.000Z");
  assert.equal(faucetNextEligibleAt(null, 24), null);
  assert.equal(faucetNextEligibleAt("not-a-date", 24), null);
});

test("isFaucetEligible respects the cooldown boundary", () => {
  const created = "2026-01-01T00:00:00.000Z";
  const before = new Date("2026-01-01T23:59:59.000Z").getTime();
  const at = new Date("2026-01-02T00:00:00.000Z").getTime();
  assert.equal(isFaucetEligible(created, 24, before), false);
  assert.equal(isFaucetEligible(created, 24, at), true);
  assert.equal(isFaucetEligible(null, 24, before), true);
});
