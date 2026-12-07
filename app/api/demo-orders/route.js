import demoOrders from "../../../scripts/demo-orders.js";
import { jsonResponse, readJsonBody, requireUserAccess, safeErrorResponse, sameOrigin } from "../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  return jsonResponse({ orders: demoOrders.listOrders(access.userId) });
}

export async function POST(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  if (!sameOrigin(request)) return jsonResponse({ error: "Request origin was rejected." }, 403);
  const body = await readJsonBody(request);
  if (body.error) return jsonResponse({ error: body.error }, body.status);
  try {
    return jsonResponse(demoOrders.createOrder({ ...body.value, userId: access.userId }), 201);
  } catch (error) {
    return safeErrorResponse(error);
  }
}
