const { randomUUID } = require("node:crypto");
const { dbError, ensureDatabaseSchema, getDatabase } = require("../lib/server/database.js");

const MAX_METADATA_BYTES = 4096;
const ACTION_RE = /^[a-z0-9_.-]{2,80}$/i;

function sanitizeMetadata(metadata) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return {};
  let json;
  try {
    json = JSON.stringify(metadata);
  } catch {
    return { invalid: true };
  }
  if (!json || json.length > MAX_METADATA_BYTES) return { truncated: true };
  return JSON.parse(json);
}

function parseMetadata(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

function fromAuditRow(row) {
  return {
    eventId: row.event_id,
    actorUserId: row.actor_user_id,
    actorRole: row.actor_role,
    action: row.action,
    targetType: row.target_type || null,
    targetId: row.target_id || null,
    metadata: parseMetadata(row.metadata),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

async function recordAuditEvent({ actorUserId, actorRole, action, targetType = null, targetId = null, metadata = {} }) {
  if (typeof actorUserId !== "string" || !actorUserId.trim()) throw new Error("Audit actor is required.");
  if (typeof actorRole !== "string" || !actorRole.trim()) throw new Error("Audit role is required.");
  if (typeof action !== "string" || !ACTION_RE.test(action)) throw new Error("Audit action is invalid.");
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const [row] = await sql`INSERT INTO boda_admin_audit_log
      (event_id, actor_user_id, actor_role, action, target_type, target_id, metadata)
      VALUES (${randomUUID()}, ${actorUserId.trim()}, ${actorRole.trim()}, ${action}, ${targetType}, ${targetId}, ${JSON.stringify(sanitizeMetadata(metadata))}::jsonb)
      RETURNING *`;
    return fromAuditRow(row);
  } catch (error) {
    throw dbError(error);
  }
}

async function listAuditEvents({ limit = 100, action = null, actorUserId = null } = {}) {
  const boundedLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);
  const cleanAction = typeof action === "string" && action.trim() ? action.trim() : null;
  const cleanActor = typeof actorUserId === "string" && actorUserId.trim() ? actorUserId.trim() : null;
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    let rows;
    if (cleanAction && cleanActor) {
      rows = await sql`SELECT * FROM boda_admin_audit_log WHERE action = ${cleanAction} AND actor_user_id = ${cleanActor} ORDER BY created_at DESC LIMIT ${boundedLimit}`;
    } else if (cleanAction) {
      rows = await sql`SELECT * FROM boda_admin_audit_log WHERE action = ${cleanAction} ORDER BY created_at DESC LIMIT ${boundedLimit}`;
    } else if (cleanActor) {
      rows = await sql`SELECT * FROM boda_admin_audit_log WHERE actor_user_id = ${cleanActor} ORDER BY created_at DESC LIMIT ${boundedLimit}`;
    } else {
      rows = await sql`SELECT * FROM boda_admin_audit_log ORDER BY created_at DESC LIMIT ${boundedLimit}`;
    }
    return rows.map(fromAuditRow);
  } catch (error) {
    throw dbError(error);
  }
}

module.exports = { recordAuditEvent, listAuditEvents };
