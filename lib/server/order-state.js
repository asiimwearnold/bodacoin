const constants = require("../constants.json");

const allowedTransitions = Object.freeze(
  Object.fromEntries(
    Object.entries(constants.ORDER_STATUS_TRANSITIONS).map(([status, next]) => [status, new Set(next)]),
  ),
);

function isKnownStatus(status) {
  return typeof status === "string" && Object.hasOwn(allowedTransitions, status);
}

function canTransition(from, to) {
  return Boolean(allowedTransitions[from]?.has(to));
}

function nextStatuses(from) {
  return [...(allowedTransitions[from] || [])];
}

function computeOrderCounters({ nextStatus, bodaAmount, reservedDemoBoda, deliveredDemoBoda }) {
  const amount = Number(bodaAmount) || 0;
  const reserved = Number(reservedDemoBoda) || 0;
  const delivered = Number(deliveredDemoBoda) || 0;
  const nextReserved = nextStatus === "DELIVERY_PENDING"
    ? amount
    : nextStatus === "FULFILLED" || nextStatus === "REFUNDED"
      ? 0
      : reserved;
  const nextDelivered = nextStatus === "FULFILLED" ? reserved : delivered;
  return { reservedDemoBoda: nextReserved, deliveredDemoBoda: nextDelivered };
}

module.exports = { allowedTransitions, isKnownStatus, canTransition, nextStatuses, computeOrderCounters };
