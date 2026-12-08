const { randomUUID } = require("node:crypto");
const { dbError, ensureDatabaseSchema, getDatabase } = require("../lib/server/database.js");

const UGX_PER_BODA = 125;
const MAX_ORDER_UGX = 10_000_000;
const allowedTransitions = Object.freeze({
  QUOTE_CREATED: new Set(["PENDING", "SUCCESSFUL", "FAILED"]),
  PENDING: new Set(["SUCCESSFUL", "FAILED"]),
  SUCCESSFUL: new Set(["DELIVERY_PENDING", "REFUNDED"]),
  DELIVERY_PENDING: new Set(["FULFILLED", "REFUNDED"]),
  FULFILLED: new Set(), FAILED: new Set(), REFUNDED: new Set(),
});

function orderError(message, statusCode = 400) {
  return Object.assign(new Error(message), { statusCode });
}

function fromRow(row) {
  if (!row) return null;
  return {
    orderId: row.order_id,
    userId: row.user_id,
    amountUgx: Number(row.amount_ugx),
    bodaAmount: Number(row.boda_amount),
    ugxPerBoda: Number(row.ugx_per_boda),
    recipientAddress: row.recipient_address,
    providerFeeUgx: row.provider_fee_ugx == null ? null : Number(row.provider_fee_ugx),
    reservedDemoBoda: Number(row.reserved_demo_boda),
    deliveredDemoBoda: Number(row.delivered_demo_boda),
    status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
  };
}

async function createOrder({ amountUgx, recipientAddress, userId }) {
  if (typeof userId !== "string" || !userId.startsWith("did:privy:")) throw orderError("Sign in to create a preview order.", 401);
  const amount = Number(amountUgx);
  if (!Number.isSafeInteger(amount) || amount < UGX_PER_BODA || amount > MAX_ORDER_UGX) {
    throw orderError(`Enter a whole UGX amount from ${UGX_PER_BODA.toLocaleString("en-US")} to ${MAX_ORDER_UGX.toLocaleString("en-US")}.`);
  }
  if (typeof recipientAddress !== "string" || !/^0x[a-fA-F0-9]{40}$/.test(recipientAddress.trim())) {
    throw orderError("Enter a valid EVM wallet address for the simulated recipient.");
  }
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const [row] = await sql`INSERT INTO boda_orders
      (order_id, user_id, amount_ugx, boda_amount, ugx_per_boda, recipient_address, status)
      VALUES (${randomUUID()}, ${userId}, ${amount}, ${(amount / UGX_PER_BODA).toFixed(3)}, ${UGX_PER_BODA}, ${recipientAddress.trim()}, 'QUOTE_CREATED')
      RETURNING *`;
    return fromRow(row);
  } catch (error) { throw dbError(error); }
}

async function updateOrderStatus(orderId, nextStatus, userId) {
  if (!Object.hasOwn(allowedTransitions, nextStatus)) throw orderError("Choose a valid simulated order status.");
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const [current] = await sql`SELECT * FROM boda_orders WHERE order_id = ${orderId} AND user_id = ${userId}`;
    if (!current) throw orderError("Preview order not found.", 404);
    if (!allowedTransitions[current.status].has(nextStatus)) throw orderError(`Cannot simulate ${nextStatus} after ${current.status}.`, 409);
    const reserved = nextStatus === "DELIVERY_PENDING" ? current.boda_amount : nextStatus === "FULFILLED" || nextStatus === "REFUNDED" ? 0 : current.reserved_demo_boda;
    const delivered = nextStatus === "FULFILLED" ? current.reserved_demo_boda : current.delivered_demo_boda;
    const [updated] = await sql`UPDATE boda_orders SET status = ${nextStatus}, reserved_demo_boda = ${reserved}, delivered_demo_boda = ${delivered}, updated_at = NOW()
      WHERE order_id = ${orderId} AND user_id = ${userId} AND status = ${current.status} RETURNING *`;
    if (!updated) throw orderError("This order changed in another request. Refresh and try again.", 409);
    return fromRow(updated);
  } catch (error) { throw dbError(error); }
}

async function listOrders(userId) {
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const rows = userId
      ? await sql`SELECT * FROM boda_orders WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 500`
      : await sql`SELECT * FROM boda_orders ORDER BY created_at DESC LIMIT 1000`;
    return rows.map(fromRow);
  } catch (error) { throw dbError(error); }
}

async function getAdminData() {
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const [orders, customers, momoPayments, [inventory]] = await Promise.all([
      sql`SELECT * FROM boda_orders ORDER BY created_at DESC LIMIT 1000`,
      sql`SELECT u.user_id, u.created_at, u.last_seen_at,
          COALESCE(o.order_count, 0)::int AS order_count, COALESCE(o.quoted_ugx, '0') AS quoted_ugx,
          COALESCE(o.wallet_count, 0)::int AS wallet_count, COALESCE(p.momo_payment_count, 0)::int AS momo_payment_count,
          o.last_order_at
        FROM boda_users u
        LEFT JOIN (SELECT user_id, COUNT(*) AS order_count, SUM(amount_ugx)::text AS quoted_ugx,
                   COUNT(DISTINCT LOWER(recipient_address)) AS wallet_count, MAX(created_at) AS last_order_at
                   FROM boda_orders GROUP BY user_id) o ON o.user_id = u.user_id
        LEFT JOIN (SELECT user_id, COUNT(*) AS momo_payment_count FROM boda_momo_payments GROUP BY user_id) p ON p.user_id = u.user_id
        ORDER BY u.last_seen_at DESC LIMIT 1000`,
      sql`SELECT reference_id, user_id, amount, currency, status, credited_demo_boda, created_at, updated_at
        FROM boda_momo_payments ORDER BY created_at DESC LIMIT 1000`,
      sql`SELECT starting_boda, available_boda, reserved_boda, fulfilled_boda FROM boda_demo_treasury WHERE singleton = TRUE`,
    ]);
    return {
      orders: orders.map(fromRow),
      customers: customers.map((row) => ({
        userId: row.user_id,
        createdAt: new Date(row.created_at).toISOString(),
        lastSeenAt: new Date(row.last_seen_at).toISOString(),
        lastOrderAt: row.last_order_at ? new Date(row.last_order_at).toISOString() : null,
        orderCount: Number(row.order_count), quotedUgx: Number(row.quoted_ugx), walletCount: Number(row.wallet_count),
        momoPaymentCount: Number(row.momo_payment_count),
      })),
      momoPayments: momoPayments.map((row) => ({
        referenceId: row.reference_id, userId: row.user_id, amount: Number(row.amount), currency: row.currency,
        status: row.status, creditedDemoBoda: Number(row.credited_demo_boda),
        createdAt: new Date(row.created_at).toISOString(), updatedAt: new Date(row.updated_at).toISOString(),
      })),
      inventory: inventory ? {
        startingBoda: Number(inventory.starting_boda), availableBoda: Number(inventory.available_boda),
        reservedBoda: Number(inventory.reserved_boda), fulfilledBoda: Number(inventory.fulfilled_boda), onChainChecked: false,
      } : null,
    };
  } catch (error) { throw dbError(error); }
}

module.exports = { createOrder, updateOrderStatus, listOrders, getAdminData };
