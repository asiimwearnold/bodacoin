import demoOrders from "../../../scripts/demo-orders.js";
import rateLimit from "../../../lib/server/rate-limit.js";
import { jsonResponse, rateLimitResponse, readJsonBody, requireUserAccess, safeErrorResponse, sameOrigin } from "../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  try {
    return jsonResponse({ orders: await demoOrders.listOrders(access.userId) });
  } catch (error) {
    return safeErrorResponse(error, "Could not load saved orders.");
  }
}

export async function POST(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  if (!sameOrigin(request)) return jsonResponse({ error: "Request origin was rejected." }, 403);
  const limit = rateLimit.checkRateLimit("demo-orders:create", access.userId);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds, "Too many preview orders. Wait a moment and try again.");
  const body = await readJsonBody(request);
  if (body.error) return jsonResponse({ error: body.error }, body.status);
  try {
    return jsonResponse(await demoOrders.createOrder({ ...body.value, userId: access.userId }), 201);
  } catch (error) {
    return safeErrorResponse(error);
  }
}
