import { createRemoteJWKSet, jwtVerify } from "jose";

const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
const jwks = appId
  ? createRemoteJWKSet(new URL(`https://api.privy.io/v1/apps/${appId}/jwks.json`))
  : null;

export async function getPrivyUserId(token) {
  if (!appId || !jwks || !token) return null;
  try {
    const { payload } = await jwtVerify(token, jwks, {
      algorithms: ["ES256"],
      audience: appId,
      issuer: "privy.io",
      typ: "JWT",
    });
    return typeof payload.sub === "string" && payload.sub.startsWith("did:privy:")
      ? payload.sub
      : null;
  } catch {
    return null;
  }
}

export async function getRequestUserId(request) {
  return getPrivyUserId(request.cookies?.get("privy-token")?.value);
}

export function isBodaAdmin(userId) {
  if (!userId) return false;
  const allowedIds = (process.env.BODA_ADMIN_PRIVY_IDS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return allowedIds.includes(userId);
}
