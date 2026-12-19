import demoOrders from "../../../../scripts/demo-orders.js";
import treasury from "../../../../scripts/treasury.js";
import audit from "../../../../scripts/audit.js";
import support from "../../../../scripts/support.js";
import { jsonResponse, requireAdminAccess, safeErrorResponse } from "../../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request) {
  const access = await requireAdminAccess(request, ["admin", "support", "viewer"]);
  if (access instanceof Response) return access;
  try {
    const [adminData, treasuryData, supportCases, auditEvents] = await Promise.all([
      demoOrders.getAdminData(),
      treasury.getAdminTreasury().catch(() => ({ configured: false, error: "Could not load treasury data.", transfers: [] })),
      support.listAdminCases({ limit: 200 }).catch(() => []),
      access.role === "admin" ? audit.listAuditEvents({ limit: 100 }).catch(() => []) : Promise.resolve([]),
    ]);
    return jsonResponse({
      ...adminData,
      treasury: treasuryData,
      supportCases,
      auditEvents,
      role: access.role,
      userId: access.userId,
    });
  } catch (error) {
    return safeErrorResponse(error, "Could not load saved admin records.");
  }
}
