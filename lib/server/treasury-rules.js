const AMOUNT_RE = /^\d+(\.\d+)?$/;

function parseBodaAmount(value, { min = 0, max, maxDecimals = 6 }) {
  const text = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  if (!text || !AMOUNT_RE.test(text)) return null;
  const fraction = text.split(".")[1] || "";
  if (fraction.length > maxDecimals) return null;
  const amount = Number(text);
  if (!Number.isFinite(amount) || amount <= min || amount > max) return null;
  return { text, amount };
}

function faucetNextEligibleAt(lastCreatedAt, cooldownHours) {
  if (!lastCreatedAt) return null;
  const created = new Date(lastCreatedAt);
  if (Number.isNaN(created.getTime())) return null;
  return new Date(created.getTime() + cooldownHours * 60 * 60 * 1000);
}

function isFaucetEligible(lastCreatedAt, cooldownHours, now = Date.now()) {
  const next = faucetNextEligibleAt(lastCreatedAt, cooldownHours);
  return !next || now >= next.getTime();
}

module.exports = { parseBodaAmount, faucetNextEligibleAt, isFaucetEligible };
