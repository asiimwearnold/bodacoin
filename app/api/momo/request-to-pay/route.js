import momoSandbox from "../../../../scripts/momo-sandbox.js";
import rateLimit from "../../../../lib/server/rate-limit.js";
import { jsonResponse, rateLimitResponse, readJsonBody, requireUserAccess, safeErrorResponse, sameOrigin } from "../../../../lib/server/http";

export const runtime = "nodejs";

export async function POST(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  if (!sameOrigin(request)) return jsonResponse({ error: "Request origin was rejected." }, 403);
  const limit = rateLimit.checkRateLimit("momo:request", access.userId);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds, "Too many sandbox payment requests. Wait a moment and try again.");
  const body = await readJsonBody(request);
  if (body.error) return jsonResponse({ error: body.error }, body.status);
  try {
    const result = await momoSandbox.requestTestPayment({ scenario: body.value.scenario, amount: body.value.amount, userId: access.userId });
    return jsonResponse(result, 202);
  } catch (error) {
    return safeErrorResponse(error, "MTN sandbox could not complete the request.");
  }
}
