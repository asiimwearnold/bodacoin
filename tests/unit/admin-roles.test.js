const test = require("node:test");
const assert = require("node:assert/strict");
const {
  parseIdList,
  resolveAdminRole,
  isAdminAccessConfigured,
  roleHasAccess,
} = require("../../lib/server/admin-roles.js");

test("parseIdList trims entries and removes blanks", () => {
  assert.deepEqual(parseIdList(" did:privy:a , did:privy:b, ,"), ["did:privy:a", "did:privy:b"]);
  assert.deepEqual(parseIdList(""), []);
  assert.deepEqual(parseIdList(null), []);
});

test("resolveAdminRole picks the highest configured role", () => {
  const env = {
    BODA_ADMIN_PRIVY_IDS: "did:privy:admin",
    BODA_SUPPORT_PRIVY_IDS: "did:privy:support, did:privy:both",
    BODA_VIEWER_PRIVY_IDS: "did:privy:viewer, did:privy:both",
  };
  assert.equal(resolveAdminRole("did:privy:admin", env), "admin");
  assert.equal(resolveAdminRole("did:privy:support", env), "support");
  assert.equal(resolveAdminRole("did:privy:viewer", env), "viewer");
  assert.equal(resolveAdminRole("did:privy:both", env), "support");
  assert.equal(resolveAdminRole("did:privy:unknown", env), null);
  assert.equal(resolveAdminRole("", env), null);
});

test("isAdminAccessConfigured checks all role allowlists", () => {
  assert.equal(isAdminAccessConfigured({}), false);
  assert.equal(isAdminAccessConfigured({ BODA_VIEWER_PRIVY_IDS: "did:privy:viewer" }), true);
  assert.equal(isAdminAccessConfigured({ BODA_ADMIN_PRIVY_IDS: " " }), false);
});

test("roleHasAccess checks membership in allowed role lists", () => {
  assert.equal(roleHasAccess("admin", ["admin", "support"]), true);
  assert.equal(roleHasAccess("viewer", ["admin", "support"]), false);
  assert.equal(roleHasAccess(null, ["admin"]), false);
  assert.equal(roleHasAccess("admin", null), false);
});
