import support from "../../../../scripts/support.js";
import rateLimit from "../../../../lib/server/rate-limit.js";
import { jsonResponse, rateLimitResponse, readJsonBody, requireUserAccess, safeErrorResponse, sameOrigin } from "../../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  try {
    return jsonResponse({ cases: await support.listUserCases(access.userId) });
  } catch (error) {
    return safeErrorResponse(error, "Could not load your support cases.");
  }
}

export async function POST(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  if (!sameOrigin(request)) return jsonResponse({ error: "Request origin was rejected." }, 403);
  const limit = rateLimit.checkRateLimit("support:create", access.userId);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds, "Too many support requests. Wait a moment and try again.");
  const body = await readJsonBody(request, 8192);
  if (body.error) return jsonResponse({ error: body.error }, body.status);
  try {
    const supportCase = await support.createSupportCase({
      userId: access.userId,
      subject: body.value.subject,
      category: body.value.category,
      message: body.value.message,
    });
    return jsonResponse(supportCase, 201);
  } catch (error) {
    return safeErrorResponse(error, "Could not create the support case.");
  }
}
