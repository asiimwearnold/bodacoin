const test = require("node:test");
const assert = require("node:assert/strict");
const {
  isUuid,
  isEvmAddress,
  isPrivyUserId,
  parseOrderAmountUgx,
  parseMomoTestAmount,
} = require("../../lib/server/validation.js");

test("isUuid accepts UUIDs and rejects malformed values", () => {
  assert.equal(isUuid("11111111-2222-4333-8444-555555555555"), true);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(isUuid("11111111-2222-4333-8444-555555555555-extra"), false);
  assert.equal(isUuid("11111111-2222-4333-0444-555555555555"), false);
  assert.equal(isUuid(null), false);
});

test("isEvmAddress validates 0x-prefixed 20-byte addresses", () => {
  assert.equal(isEvmAddress("0x7082287C7C2191b2e92fB446D0363c9F2E32Ec9D"), true);
  assert.equal(isEvmAddress("  0x7082287c7c2191b2e92fb446d0363c9f2e32ec9d  "), true);
  assert.equal(isEvmAddress("7082287C7C2191b2e92fB446D0363c9F2E32Ec9D"), false);
  assert.equal(isEvmAddress("0x1234"), false);
  assert.equal(isEvmAddress("0xZZZZ287C7C2191b2e92fB446D0363c9F2E32Ec9D"), false);
  assert.equal(isEvmAddress(undefined), false);
});

test("isPrivyUserId requires a non-empty did:privy identifier", () => {
  assert.equal(isPrivyUserId("did:privy:abc123"), true);
  assert.equal(isPrivyUserId("did:privy:"), false);
  assert.equal(isPrivyUserId("did:other:abc123"), false);
  assert.equal(isPrivyUserId(""), false);
});

test("parseOrderAmountUgx enforces whole amounts inside the configured range", () => {
  const bounds = { min: 125, max: 10_000_000 };
  assert.equal(parseOrderAmountUgx("100000", bounds), 100000);
  assert.equal(parseOrderAmountUgx(125, bounds), 125);
  assert.equal(parseOrderAmountUgx(10_000_000, bounds), 10_000_000);
  assert.equal(parseOrderAmountUgx(124, bounds), null);
  assert.equal(parseOrderAmountUgx(10_000_001, bounds), null);
  assert.equal(parseOrderAmountUgx(125.5, bounds), null);
  assert.equal(parseOrderAmountUgx("not-a-number", bounds), null);
});

test("parseMomoTestAmount accepts whole EUR test amounts from 1 to 1000", () => {
  assert.equal(parseMomoTestAmount(1), 1);
  assert.equal(parseMomoTestAmount("10"), 10);
  assert.equal(parseMomoTestAmount(1000), 1000);
  assert.equal(parseMomoTestAmount(0), null);
  assert.equal(parseMomoTestAmount(1001), null);
  assert.equal(parseMomoTestAmount(1.5), null);
  assert.equal(parseMomoTestAmount("abc"), null);
});
