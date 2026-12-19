import treasury from "../../../../scripts/treasury.js";
import rateLimit from "../../../../lib/server/rate-limit.js";
import { jsonResponse, rateLimitResponse, readJsonBody, requireUserAccess, safeErrorResponse, sameOrigin } from "../../../../lib/server/http";

export const runtime = "nodejs";

export async function GET(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  try {
    return jsonResponse(await treasury.getFaucetInfo(access.userId));
  } catch (error) {
    return safeErrorResponse(error, "Could not load the faucet status.");
  }
}

export async function POST(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  if (!sameOrigin(request)) return jsonResponse({ error: "Request origin was rejected." }, 403);
  const limit = rateLimit.checkRateLimit("treasury:faucet", access.userId);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds, "Too many faucet requests. Wait a moment and try again.");
  const body = await readJsonBody(request);
  if (body.error) return jsonResponse({ error: body.error }, body.status);
  try {
    const transfer = await treasury.requestFaucetTransfer({
      recipientAddress: body.value.recipientAddress,
      userId: access.userId,
    });
    return jsonResponse(transfer, 202);
  } catch (error) {
    return safeErrorResponse(error, "Could not send test BODA from the treasury.");
  }
}
