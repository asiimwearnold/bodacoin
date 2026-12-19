const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EVM_ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;
const PRIVY_DID_PREFIX = "did:privy:";

function isUuid(value) {
  return typeof value === "string" && UUID_RE.test(value);
}

function isEvmAddress(value) {
  return typeof value === "string" && EVM_ADDRESS_RE.test(value.trim());
}

function isPrivyUserId(value) {
  return typeof value === "string" && value.startsWith(PRIVY_DID_PREFIX) && value.length > PRIVY_DID_PREFIX.length;
}

function parseOrderAmountUgx(value, { min, max }) {
  const amount = Number(value);
  if (!Number.isSafeInteger(amount) || amount < min || amount > max) return null;
  return amount;
}

function parseMomoTestAmount(value) {
  const amount = Number(value);
  if (!Number.isInteger(amount) || amount < 1 || amount > 1000) return null;
  return amount;
}

module.exports = { isUuid, isEvmAddress, isPrivyUserId, parseOrderAmountUgx, parseMomoTestAmount };
