const { randomUUID } = require("node:crypto");

const UGX_PER_BODA = 125;
const MAX_ORDER_UGX = 10_000_000;
const orders = new Map();
const demoTreasury = {
  startingBoda: 1_000_000_000,
  availableBoda: 1_000_000_000,
  reservedBoda: 0,
  fulfilledBoda: 0,
};
const allowedTransitions = Object.freeze({
  QUOTE_CREATED: new Set(["PENDING", "SUCCESSFUL", "FAILED"]),
  PENDING: new Set(["SUCCESSFUL", "FAILED"]),
  SUCCESSFUL: new Set(["DELIVERY_PENDING", "REFUNDED"]),
  DELIVERY_PENDING: new Set(["FULFILLED", "REFUNDED"]),
  FULFILLED: new Set(),
  FAILED: new Set(),
  REFUNDED: new Set(),
});

function orderError(message, statusCode = 400) {
  return Object.assign(new Error(message), { statusCode });
}

function publicOrder(order) {
  return { ...order };
}

function createOrder({ amountUgx, recipientAddress, userId }) {
  if (typeof userId !== "string" || !userId.startsWith("did:privy:")) {
    throw orderError("Sign in to create a preview order.", 401);
  }
  const amount = Number(amountUgx);
  if (!Number.isSafeInteger(amount) || amount < UGX_PER_BODA || amount > MAX_ORDER_UGX) {
    throw orderError(`Enter a whole UGX amount from ${UGX_PER_BODA.toLocaleString("en-US")} to ${MAX_ORDER_UGX.toLocaleString("en-US")}.`);
  }
  if (typeof recipientAddress !== "string" || !/^0x[a-fA-F0-9]{40}$/.test(recipientAddress.trim())) {
    throw orderError("Enter a valid EVM wallet address for the simulated recipient.");
  }

  const order = {
    orderId: randomUUID(),
    userId,
    amountUgx: amount,
    bodaAmount: Number((amount / UGX_PER_BODA).toFixed(3)),
    ugxPerBoda: UGX_PER_BODA,
    recipientAddress: recipientAddress.trim(),
    providerFeeUgx: null,
    reservedDemoBoda: 0,
    deliveredDemoBoda: 0,
    status: "QUOTE_CREATED",
    createdAt: new Date().toISOString(),
  };
  orders.set(order.orderId, order);
  return publicOrder(order);
}

function updateOrderStatus(orderId, nextStatus, userId) {
  const order = orders.get(orderId);
  if (!order || order.userId !== userId) throw orderError("Preview order not found. It may have been cleared when the local server restarted.", 404);
  if (!Object.hasOwn(allowedTransitions, nextStatus)) throw orderError("Choose a valid simulated order status.");
  if (!allowedTransitions[order.status].has(nextStatus)) {
    throw orderError(`Cannot simulate ${nextStatus} after ${order.status}.`, 409);
  }

  if (nextStatus === "DELIVERY_PENDING") {
    if (demoTreasury.availableBoda < order.bodaAmount) {
      throw orderError("The simulated treasury does not have enough available BODA inventory.", 409);
    }
    demoTreasury.availableBoda -= order.bodaAmount;
    demoTreasury.reservedBoda += order.bodaAmount;
    order.reservedDemoBoda = order.bodaAmount;
  } else if (nextStatus === "FULFILLED") {
    demoTreasury.reservedBoda -= order.reservedDemoBoda;
    demoTreasury.fulfilledBoda += order.reservedDemoBoda;
    order.deliveredDemoBoda = order.reservedDemoBoda;
    order.reservedDemoBoda = 0;
  } else if (nextStatus === "REFUNDED" && order.reservedDemoBoda > 0) {
    demoTreasury.reservedBoda -= order.reservedDemoBoda;
    demoTreasury.availableBoda += order.reservedDemoBoda;
    order.reservedDemoBoda = 0;
  }

  order.status = nextStatus;
  order.updatedAt = new Date().toISOString();
  return publicOrder(order);
}

function listOrders(userId) {
  return [...orders.values()]
    .filter((order) => !userId || order.userId === userId)
    .reverse()
    .map(publicOrder);
}

function getDemoTreasury() {
  return { ...demoTreasury, onChainChecked: false };
}

module.exports = { createOrder, updateOrderStatus, listOrders, getDemoTreasury };
