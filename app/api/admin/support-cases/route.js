import support from "../../../../scripts/support.js";
import { jsonResponse, requireAdminAccess, safeErrorResponse } from "../../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request) {
  const access = await requireAdminAccess(request, ["admin", "support", "viewer"]);
  if (access instanceof Response) return access;
  try {
    const status = new URL(request.url).searchParams.get("status");
    return jsonResponse({ cases: await support.listAdminCases({ status: status || null, limit: 200 }) });
  } catch (error) {
    return safeErrorResponse(error, "Could not load support cases.");
  }
}
