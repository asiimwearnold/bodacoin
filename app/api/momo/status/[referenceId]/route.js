import momoSandbox from "../../../../../scripts/momo-sandbox.js";
import { jsonResponse, requireUserAccess, safeErrorResponse } from "../../../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request, { params }) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  try {
    const { referenceId } = await params;
    return jsonResponse(await momoSandbox.getTestPaymentStatus(referenceId, access.userId));
  } catch (error) {
    return safeErrorResponse(error, "MTN sandbox status could not be read.");
  }
}
