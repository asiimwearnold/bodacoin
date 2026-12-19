const { randomUUID } = require("node:crypto");
const { dbError, ensureDatabaseSchema, getDatabase } = require("../lib/server/database.js");
const { isPrivyUserId, isUuid } = require("../lib/server/validation.js");
const { SUPPORT_STATUSES, validateSupportCaseInput, validateSupportUpdate } = require("../lib/server/support-rules.js");

class SupportError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "SupportError";
    this.statusCode = statusCode;
  }
}

function fromCaseRow(row) {
  if (!row) return null;
  return {
    caseId: row.case_id,
    userId: row.user_id,
    subject: row.subject,
    category: row.category,
    message: row.message,
    status: row.status,
    priority: row.priority,
    resolution: row.resolution || null,
    assignedTo: row.assigned_to || null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
  };
}

async function createSupportCase({ userId, subject, category, message }) {
  if (!isPrivyUserId(userId)) throw new SupportError("Sign in to create a support case.", 401);
  const parsed = validateSupportCaseInput({ subject, category, message });
  if (parsed.error) throw new SupportError(parsed.error, 400);
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const [row] = await sql`INSERT INTO boda_support_cases
      (case_id, user_id, subject, category, message)
      VALUES (${randomUUID()}, ${userId}, ${parsed.value.subject}, ${parsed.value.category}, ${parsed.value.message})
      RETURNING *`;
    return fromCaseRow(row);
  } catch (error) {
    throw dbError(error);
  }
}

async function listUserCases(userId, { limit = 50 } = {}) {
  if (!isPrivyUserId(userId)) throw new SupportError("Sign in to view support cases.", 401);
  const boundedLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const rows = await sql`SELECT * FROM boda_support_cases
      WHERE user_id = ${userId}
      ORDER BY created_at DESC LIMIT ${boundedLimit}`;
    return rows.map(fromCaseRow);
  } catch (error) {
    throw dbError(error);
  }
}

async function listAdminCases({ status = null, limit = 100 } = {}) {
  const cleanStatus = typeof status === "string" && status.trim() ? status.trim().toUpperCase() : null;
  if (cleanStatus && !SUPPORT_STATUSES.includes(cleanStatus)) {
    throw new SupportError("Choose a valid case status.", 400);
  }
  const boundedLimit = Math.min(Math.max(Number(limit) || 100, 1), 300);
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const rows = cleanStatus
      ? await sql`SELECT * FROM boda_support_cases WHERE status = ${cleanStatus} ORDER BY created_at DESC LIMIT ${boundedLimit}`
      : await sql`SELECT * FROM boda_support_cases ORDER BY created_at DESC LIMIT ${boundedLimit}`;
    return rows.map(fromCaseRow);
  } catch (error) {
    throw dbError(error);
  }
}

async function updateSupportCase({ caseId, status, priority, resolution, assignedTo }) {
  if (!isUuid(caseId)) throw new SupportError("Support case not found.", 404);
  const parsed = validateSupportUpdate({ status, priority, resolution, assignedTo });
  if (parsed.error) throw new SupportError(parsed.error, 400);
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const [existing] = await sql`SELECT * FROM boda_support_cases WHERE case_id = ${caseId}`;
    if (!existing) throw new SupportError("Support case not found.", 404);
    const nextStatus = parsed.value.status ?? existing.status;
    const nextPriority = parsed.value.priority ?? existing.priority;
    const nextResolution = Object.hasOwn(parsed.value, "resolution") ? parsed.value.resolution : existing.resolution;
    const nextAssignedTo = Object.hasOwn(parsed.value, "assignedTo") ? parsed.value.assignedTo : existing.assigned_to;
    const [row] = await sql`UPDATE boda_support_cases
      SET status = ${nextStatus}, priority = ${nextPriority}, resolution = ${nextResolution}, assigned_to = ${nextAssignedTo}, updated_at = NOW()
      WHERE case_id = ${caseId} RETURNING *`;
    return fromCaseRow(row);
  } catch (error) {
    if (error instanceof SupportError) throw error;
    throw dbError(error);
  }
}

module.exports = { SupportError, createSupportCase, listUserCases, listAdminCases, updateSupportCase };
