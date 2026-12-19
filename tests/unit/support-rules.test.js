const test = require("node:test");
const assert = require("node:assert/strict");
const { validateSupportCaseInput, validateSupportUpdate } = require("../../lib/server/support-rules.js");

test("validateSupportCaseInput trims and normalizes valid input", () => {
  const result = validateSupportCaseInput({
    subject: "  Wallet balance issue  ",
    category: " Wallet ",
    message: "  My balance has not refreshed on Sepolia.  ",
  });
  assert.deepEqual(result, {
    value: {
      subject: "Wallet balance issue",
      category: "wallet",
      message: "My balance has not refreshed on Sepolia.",
    },
  });
});

test("validateSupportCaseInput rejects invalid fields", () => {
  assert.ok(validateSupportCaseInput({ subject: "ab", category: "general", message: "A long enough message" }).error);
  assert.ok(validateSupportCaseInput({ subject: "Valid subject", category: "unknown", message: "A long enough message" }).error);
  assert.ok(validateSupportCaseInput({ subject: "Valid subject", category: "general", message: "short" }).error);
  assert.ok(validateSupportCaseInput({ subject: "x".repeat(121), category: "general", message: "A long enough message" }).error);
  assert.ok(validateSupportCaseInput({ subject: "Valid subject", category: "general", message: "y".repeat(2001) }).error);
});

test("validateSupportUpdate validates and normalizes update fields", () => {
  assert.deepEqual(validateSupportUpdate({ status: "IN_PROGRESS", priority: "high" }), {
    value: { status: "IN_PROGRESS", priority: "high" },
  });
  assert.deepEqual(validateSupportUpdate({ resolution: "  Resolved.  " }), { value: { resolution: "Resolved." } });
  assert.deepEqual(validateSupportUpdate({ resolution: "" }), { value: { resolution: null } });
  assert.ok(validateSupportUpdate({ status: "CLOSED" }).error);
  assert.ok(validateSupportUpdate({ priority: "urgent" }).error);
  assert.ok(validateSupportUpdate({}).error);
});
