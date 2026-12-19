import treasury from "../../../../../scripts/treasury.js";
import audit from "../../../../../scripts/audit.js";
import rateLimit from "../../../../../lib/server/rate-limit.js";
import { jsonResponse, rateLimitResponse, readJsonBody, requireAdminAccess, safeErrorResponse, sameOrigin } from "../../../../../lib/server/http";

export const runtime = "nodejs";

export async function POST(request) {
  const access = await requireAdminAccess(request, ["admin"]);
  if (access instanceof Response) return access;
  if (!sameOrigin(request)) return jsonResponse({ error: "Request origin was rejected." }, 403);
  const limit = rateLimit.checkRateLimit("admin:treasury-transfer", access.userId);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds, "Too many treasury transfers. Wait a moment and try again.");
  const body = await readJsonBody(request);
  if (body.error) return jsonResponse({ error: body.error }, body.status);
  try {
    const transfer = await treasury.sendAdminTreasuryTransfer({
      recipientAddress: body.value.recipientAddress,
      amountBoda: body.value.amountBoda,
      userId: access.userId,
    });
    await audit.recordAuditEvent({
      actorUserId: access.userId,
      actorRole: access.role,
      action: "treasury.admin_transfer.submitted",
      targetType: "treasury_transfer",
      targetId: transfer.transferId,
      metadata: { recipientAddress: transfer.recipientAddress, amountBoda: transfer.amountBoda, txHash: transfer.txHash },
    }).catch(() => {});
    return jsonResponse(transfer, 202);
  } catch (error) {
    await audit.recordAuditEvent({
      actorUserId: access.userId,
      actorRole: access.role,
      action: "treasury.admin_transfer.failed",
      targetType: "treasury_transfer",
      metadata: {
        recipientAddress: typeof body.value.recipientAddress === "string" ? body.value.recipientAddress.trim().slice(0, 64) : null,
        amountBoda: body.value.amountBoda ?? null,
        error: error instanceof Error ? error.message.slice(0, 240) : "unknown",
      },
    }).catch(() => {});
    return safeErrorResponse(error, "Could not send BODA from the treasury.");
  }
}
