import treasury from "../../../../../scripts/treasury.js";
import { getAdminRole } from "../../../../../lib/server/privy-auth";
import { jsonResponse, requireUserAccess, safeErrorResponse } from "../../../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request, { params }) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  try {
    const { transferId } = await params;
    const adminRole = getAdminRole(access.userId);
    return jsonResponse(await treasury.getTransferStatus(transferId, access.userId, { allowAny: Boolean(adminRole) }));
  } catch (error) {
    return safeErrorResponse(error, "Could not read the treasury transfer status.");
  }
}
