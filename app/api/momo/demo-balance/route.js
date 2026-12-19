import momoSandbox from "../../../../scripts/momo-sandbox.js";
import { jsonResponse, requireUserAccess, safeErrorResponse } from "../../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  try {
    return jsonResponse(await momoSandbox.getDemoBalance(access.userId));
  } catch (error) {
    return safeErrorResponse(error, "Could not load the saved demo balance.");
  }
}
