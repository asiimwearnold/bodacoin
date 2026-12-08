import { getRequestUserId, isBodaAdmin } from "./privy-auth";
import database from "./database";

export function jsonResponse(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

export async function requireUserAccess(request) {
  if (!process.env.NEXT_PUBLIC_PRIVY_APP_ID) {
    return jsonResponse({ error: "Account sign-in is not configured." }, 503);
  }
  const userId = await getRequestUserId(request);
  if (!userId) return jsonResponse({ error: "Sign in to continue." }, 401);
  try {
    await database.registerUser(userId);
  } catch {
    return jsonResponse({ error: "Persistent storage is unavailable. Check the server database configuration." }, 503);
  }
  return { userId };
}

export async function requireAdminAccess(request) {
  const access = await requireUserAccess(request);
  if (access instanceof Response) return access;
  if (!process.env.BODA_ADMIN_PRIVY_IDS) {
    return jsonResponse({ error: "Admin access is not configured." }, 503);
  }
  if (!isBodaAdmin(access.userId)) return jsonResponse({ error: "Administrator access required." }, 403);
  return access;
}

export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const originUrl = new URL(origin);
    const host = request.headers.get("host");
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
    const protocol = forwardedProto || new URL(request.url).protocol.slice(0, -1);
    return Boolean(host) && originUrl.host === host.toLowerCase() && originUrl.protocol === `${protocol.toLowerCase()}:`;
  } catch {
    return false;
  }
}

export async function readJsonBody(request, maxBytes = 4096) {
  const text = await request.text();
  if (Buffer.byteLength(text, "utf8") > maxBytes) {
    return { error: "Request body is too large.", status: 413 };
  }
  try {
    return { value: text ? JSON.parse(text) : {} };
  } catch {
    return { error: "Request body must be valid JSON.", status: 400 };
  }
}

export function safeErrorResponse(error, fallback = "The preview request could not be completed.") {
  const status = Number(error?.statusCode);
  const safeStatus = status >= 400 && status <= 599 ? status : 500;
  return jsonResponse({ error: safeStatus < 500 ? error.message : fallback }, safeStatus);
}
