const ROLE_SOURCES = Object.freeze([
  Object.freeze({ role: "admin", envKey: "BODA_ADMIN_PRIVY_IDS" }),
  Object.freeze({ role: "support", envKey: "BODA_SUPPORT_PRIVY_IDS" }),
  Object.freeze({ role: "viewer", envKey: "BODA_VIEWER_PRIVY_IDS" }),
]);
const ADMIN_ROLES = Object.freeze(["admin", "support", "viewer"]);

function parseIdList(value) {
  if (typeof value !== "string") return [];
  return value.split(",").map((entry) => entry.trim()).filter(Boolean);
}

function resolveAdminRole(userId, env = process.env) {
  if (!userId) return null;
  for (const source of ROLE_SOURCES) {
    if (parseIdList(env[source.envKey]).includes(userId)) return source.role;
  }
  return null;
}

function isAdminAccessConfigured(env = process.env) {
  return ROLE_SOURCES.some((source) => parseIdList(env[source.envKey]).length > 0);
}

function roleHasAccess(role, allowedRoles) {
  return typeof role === "string" && Array.isArray(allowedRoles) && allowedRoles.includes(role);
}

module.exports = { ROLE_SOURCES, ADMIN_ROLES, parseIdList, resolveAdminRole, isAdminAccessConfigured, roleHasAccess };
