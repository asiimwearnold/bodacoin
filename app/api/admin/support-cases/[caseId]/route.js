import support from "../../../../../scripts/support.js";
import audit from "../../../../../scripts/audit.js";
import { jsonResponse, readJsonBody, requireAdminAccess, safeErrorResponse, sameOrigin } from "../../../../../lib/server/http";

export const runtime = "nodejs";

export async function PATCH(request, { params }) {
  const access = await requireAdminAccess(request, ["admin", "support"]);
  if (access instanceof Response) return access;
  if (!sameOrigin(request)) return jsonResponse({ error: "Request origin was rejected." }, 403);
  const body = await readJsonBody(request, 8192);
  if (body.error) return jsonResponse({ error: body.error }, body.status);
  try {
    const { caseId } = await params;
    const updated = await support.updateSupportCase({
      caseId,
      status: body.value.status,
      priority: body.value.priority,
      resolution: body.value.resolution,
      assignedTo: body.value.assignedTo,
    });
    await audit.recordAuditEvent({
      actorUserId: access.userId,
      actorRole: access.role,
      action: "support.case.updated",
      targetType: "support_case",
      targetId: updated.caseId,
      metadata: { status: updated.status, priority: updated.priority },
    }).catch(() => {});
    return jsonResponse(updated);
  } catch (error) {
    return safeErrorResponse(error, "Could not update the support case.");
  }
}
