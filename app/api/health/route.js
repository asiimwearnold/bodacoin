import database from "../../../lib/server/database.js";
import treasury from "../../../scripts/treasury.js";

export const runtime = "nodejs";

export async function GET() {
  const checks = {
    appId: process.env.NEXT_PUBLIC_PRIVY_APP_ID ? "configured" : "missing",
    database: "unavailable",
    treasurySigner: treasury.isTreasuryConfigured() ? "configured" : "missing",
    sepoliaRpc: "not_configured",
  };
  try {
    const sql = database.getDatabase();
    await sql`SELECT 1 AS ok`;
    checks.database = "ok";
  } catch {
    checks.database = "unavailable";
  }
  const rpc = await treasury.checkSepoliaRpc();
  checks.sepoliaRpc = rpc.status;
  const healthy = checks.appId === "configured" && checks.database === "ok";
  return Response.json(
    { status: healthy ? "ok" : "degraded", checks },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
  );
}
