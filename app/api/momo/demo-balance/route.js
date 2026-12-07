import momoSandbox from "../../../../scripts/momo-sandbox.js";
import { jsonResponse, requireUserAccess } from "../../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  return jsonResponse(momoSandbox.getDemoBalance(access.userId));
}
