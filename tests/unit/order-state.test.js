const test = require("node:test");
const assert = require("node:assert/strict");
const { isKnownStatus, canTransition, nextStatuses, computeOrderCounters } = require("../../lib/server/order-state.js");

test("recognizes known order statuses", () => {
  assert.equal(isKnownStatus("QUOTE_CREATED"), true);
  assert.equal(isKnownStatus("FULFILLED"), true);
  assert.equal(isKnownStatus("UNKNOWN"), false);
  assert.equal(isKnownStatus(undefined), false);
});

test("allows only the configured order transitions", () => {
  assert.equal(canTransition("QUOTE_CREATED", "PENDING"), true);
  assert.equal(canTransition("QUOTE_CREATED", "DELIVERY_PENDING"), false);
  assert.equal(canTransition("SUCCESSFUL", "DELIVERY_PENDING"), true);
  assert.equal(canTransition("DELIVERY_PENDING", "FULFILLED"), true);
  assert.equal(canTransition("FULFILLED", "REFUNDED"), false);
  assert.equal(canTransition("FAILED", "SUCCESSFUL"), false);
  assert.equal(canTransition("UNKNOWN", "PENDING"), false);
  assert.deepEqual(nextStatuses("QUOTE_CREATED"), ["PENDING", "SUCCESSFUL", "FAILED"]);
  assert.deepEqual(nextStatuses("FULFILLED"), []);
});

test("reserves inventory when delivery is pending", () => {
  const counters = computeOrderCounters({
    nextStatus: "DELIVERY_PENDING",
    bodaAmount: "800.000",
    reservedDemoBoda: "0",
    deliveredDemoBoda: "0",
  });
  assert.deepEqual(counters, { reservedDemoBoda: 800, deliveredDemoBoda: 0 });
});

test("fulfillment clears the reservation and records delivery", () => {
  const counters = computeOrderCounters({
    nextStatus: "FULFILLED",
    bodaAmount: "800.000",
    reservedDemoBoda: "800",
    deliveredDemoBoda: "0",
  });
  assert.deepEqual(counters, { reservedDemoBoda: 0, deliveredDemoBoda: 800 });
});

test("refunds release reservations without recording delivery", () => {
  const counters = computeOrderCounters({
    nextStatus: "REFUNDED",
    bodaAmount: "800.000",
    reservedDemoBoda: "800",
    deliveredDemoBoda: "0",
  });
  assert.deepEqual(counters, { reservedDemoBoda: 0, deliveredDemoBoda: 0 });
});

test("payment status updates keep existing counters", () => {
  const counters = computeOrderCounters({
    nextStatus: "SUCCESSFUL",
    bodaAmount: "800.000",
    reservedDemoBoda: "0",
    deliveredDemoBoda: "0",
  });
  assert.deepEqual(counters, { reservedDemoBoda: 0, deliveredDemoBoda: 0 });
});
