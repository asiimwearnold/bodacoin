const { randomUUID } = require("node:crypto");
const constants = require("../lib/constants.json");
const { dbError, ensureDatabaseSchema, getDatabase } = require("../lib/server/database.js");
const { isEvmAddress, isPrivyUserId, isUuid, parseOrderAmountUgx } = require("../lib/server/validation.js");
const { canTransition, computeOrderCounters, isKnownStatus } = require("../lib/server/order-state.js");

const UGX_PER_BODA = constants.UGX_PER_BODA;
const MAX_ORDER_UGX = constants.MAX_ORDER_UGX;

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
  if (!isPrivyUserId(userId)) throw orderError("Sign in to create a preview order.", 401);
  const amount = parseOrderAmountUgx(amountUgx, { min: UGX_PER_BODA, max: MAX_ORDER_UGX });
  if (amount === null) {
    throw orderError(`Enter a whole UGX amount from ${UGX_PER_BODA.toLocaleString("en-US")} to ${MAX_ORDER_UGX.toLocaleString("en-US")}.`);
  }
  if (!isEvmAddress(recipientAddress)) {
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
  if (!isPrivyUserId(userId)) throw orderError("Sign in to update a preview order.", 401);
  if (!isKnownStatus(nextStatus)) throw orderError("Choose a valid simulated order status.");
  if (!isUuid(orderId)) throw orderError("Preview order not found.", 404);
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const [current] = await sql`SELECT * FROM boda_orders WHERE order_id = ${orderId} AND user_id = ${userId}`;
    if (!current) throw orderError("Preview order not found.", 404);
    if (!canTransition(current.status, nextStatus)) throw orderError(`Cannot simulate ${nextStatus} after ${current.status}.`, 409);
    const counters = computeOrderCounters({
      nextStatus,
      bodaAmount: current.boda_amount,
      reservedDemoBoda: current.reserved_demo_boda,
      deliveredDemoBoda: current.delivered_demo_boda,
    });
    const [updated] = await sql`UPDATE boda_orders SET status = ${nextStatus}, reserved_demo_boda = ${counters.reservedDemoBoda}, delivered_demo_boda = ${counters.deliveredDemoBoda}, updated_at = NOW()
      WHERE order_id = ${orderId} AND user_id = ${userId} AND status = ${current.status} RETURNING *`;
    if (!updated) throw orderError("This order changed in another request. Refresh and try again.", 409);
    return fromRow(updated);
  } catch (error) { throw dbError(error); }
}

async function listOrders(userId) {
  if (!isPrivyUserId(userId)) throw orderError("Sign in to view preview orders.", 401);
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const rows = await sql`SELECT * FROM boda_orders WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 500`;
    return rows.map(fromRow);
  } catch (error) { throw dbError(error); }
}

async function readInventory(sql) {
  const [[treasury], [totals]] = await Promise.all([
    sql`SELECT starting_boda FROM boda_demo_treasury WHERE singleton = TRUE`,
    sql`SELECT COALESCE(SUM(reserved_demo_boda), 0)::text AS reserved_boda,
               COALESCE(SUM(delivered_demo_boda), 0)::text AS fulfilled_boda
        FROM boda_orders`,
  ]);
  const startingBoda = treasury ? Number(treasury.starting_boda) : 0;
  const reservedBoda = Number(totals?.reserved_boda || 0);
  const fulfilledBoda = Number(totals?.fulfilled_boda || 0);
  return {
    startingBoda,
    availableBoda: Math.max(0, startingBoda - reservedBoda - fulfilledBoda),
    reservedBoda,
    fulfilledBoda,
    onChainChecked: false,
  };
}

async function getDemoTreasury() {
  try {
    await ensureDatabaseSchema();
    return await readInventory(getDatabase());
  } catch (error) { throw dbError(error); }
}

async function getAdminData() {
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const [orders, customers, momoPayments, inventory] = await Promise.all([
      sql`SELECT * FROM boda_orders ORDER BY created_at DESC LIMIT 1000`,
      sql`SELECT u.user_id, u.created_at, u.last_seen_at,
          COALESCE(o.order_count, 0)::int AS order_count, COALESCE(o.quoted_ugx, '0') AS quoted_ugx,
          COALESCE(o.recipient_address_count, 0)::int AS recipient_address_count, COALESCE(p.momo_payment_count, 0)::int AS momo_payment_count,
          o.last_order_at
        FROM boda_users u
        LEFT JOIN (SELECT user_id, COUNT(*) AS order_count, SUM(amount_ugx)::text AS quoted_ugx,
                   COUNT(DISTINCT LOWER(recipient_address)) AS recipient_address_count, MAX(created_at) AS last_order_at
                   FROM boda_orders GROUP BY user_id) o ON o.user_id = u.user_id
        LEFT JOIN (SELECT user_id, COUNT(*) AS momo_payment_count FROM boda_momo_payments GROUP BY user_id) p ON p.user_id = u.user_id
        ORDER BY u.last_seen_at DESC LIMIT 1000`,
      sql`SELECT reference_id, user_id, amount, currency, status, credited_demo_boda, created_at, updated_at
        FROM boda_momo_payments ORDER BY created_at DESC LIMIT 1000`,
      readInventory(sql),
    ]);
    return {
      orders: orders.map(fromRow),
      customers: customers.map((row) => ({
        userId: row.user_id,
        createdAt: new Date(row.created_at).toISOString(),
        lastSeenAt: new Date(row.last_seen_at).toISOString(),
        lastOrderAt: row.last_order_at ? new Date(row.last_order_at).toISOString() : null,
        orderCount: Number(row.order_count), quotedUgx: Number(row.quoted_ugx), recipientAddressCount: Number(row.recipient_address_count),
        momoPaymentCount: Number(row.momo_payment_count),
      })),
      momoPayments: momoPayments.map((row) => ({
        referenceId: row.reference_id, userId: row.user_id, amount: Number(row.amount), currency: row.currency,
        status: row.status, creditedDemoBoda: Number(row.credited_demo_boda),
        createdAt: new Date(row.created_at).toISOString(), updatedAt: new Date(row.updated_at).toISOString(),
      })),
      inventory,
    };
  } catch (error) { throw dbError(error); }
}

module.exports = { createOrder, updateOrderStatus, listOrders, getDemoTreasury, getAdminData };
