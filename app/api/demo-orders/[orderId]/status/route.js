import demoOrders from "../../../../../scripts/demo-orders.js";
import { jsonResponse, readJsonBody, requireUserAccess, safeErrorResponse, sameOrigin } from "../../../../../lib/server/http";

export const runtime = "nodejs";

export async function POST(request, { params }) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  if (!sameOrigin(request)) return jsonResponse({ error: "Request origin was rejected." }, 403);
  const body = await readJsonBody(request);
  if (body.error) return jsonResponse({ error: body.error }, body.status);
  try {
    const { orderId } = await params;
    return jsonResponse(await demoOrders.updateOrderStatus(orderId, body.value.status, access.userId));
  } catch (error) {
    return safeErrorResponse(error);
  }
}
