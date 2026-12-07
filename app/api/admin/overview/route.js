import demoOrders from "../../../../scripts/demo-orders.js";
import { jsonResponse, requireAdminAccess } from "../../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request) {
  const access = await requireAdminAccess(request);
  if (access instanceof Response) return access;
  return jsonResponse({ orders: demoOrders.listOrders(), inventory: demoOrders.getDemoTreasury() });
}
