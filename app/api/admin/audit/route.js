import audit from "../../../../scripts/audit.js";
import { jsonResponse, requireAdminAccess, safeErrorResponse } from "../../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request) {
  const access = await requireAdminAccess(request, ["admin"]);
  if (access instanceof Response) return access;
  try {
    const params = new URL(request.url).searchParams;
    const events = await audit.listAuditEvents({
      limit: params.get("limit") || 100,
      action: params.get("action"),
      actorUserId: params.get("actor"),
    });
    return jsonResponse({ events });
  } catch (error) {
    return safeErrorResponse(error, "Could not load the admin audit log.");
  }
}
