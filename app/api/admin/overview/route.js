import demoOrders from "../../../../scripts/demo-orders.js";
import { jsonResponse, requireAdminAccess, safeErrorResponse } from "../../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request) {
  const access = await requireAdminAccess(request);
  if (access instanceof Response) return access;
  try {
    return jsonResponse(await demoOrders.getAdminData());
  } catch (error) {
    return safeErrorResponse(error, "Could not load saved admin records.");
  }
}
