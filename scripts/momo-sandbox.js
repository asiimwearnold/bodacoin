const { randomUUID } = require("node:crypto");
const path = require("node:path");
const constants = require("../lib/constants.json");
const { ensureDatabaseSchema, getDatabase } = require("../lib/server/database.js");
const { isPrivyUserId, isUuid, parseMomoTestAmount } = require("../lib/server/validation.js");

require("dotenv").config({ path: path.resolve(process.cwd(), ".env.momo") });

const API_ROOT = "https://sandbox.momodeveloper.mtn.com";
const TEST_CURRENCY = constants.MOMO_TEST_CURRENCY;
const DEMO_BODA_PER_EUR = constants.DEMO_BODA_PER_EUR;
const TEST_SCENARIOS = Object.freeze({
  success: "46733123470",
  pending: "46733123453",
  rejected: "46733123451",
  failed: "46733123450",
});

let cachedToken = null;
let cachedTokenExpiresAt = 0;

class MomoSandboxError extends Error {
  constructor(message, statusCode = 502) {
    super(message);
    this.name = "MomoSandboxError";
    this.statusCode = statusCode;
  }
}

function credentials() {
  return {
    apiUser: process.env.MTN_API_USER?.trim(),
    apiKey: process.env.MTN_API_KEY?.trim(),
    subscriptionKey: process.env.MTN_COLLECTION_SUBSCRIPTION_KEY?.trim(),
  };
}

function isConfigured() {
  const values = credentials();
  return Boolean(values.apiUser && values.apiKey && values.subscriptionKey);
}

function getConfig() {
  return {
    configured: isConfigured(),
    environment: "sandbox",
    testCurrency: TEST_CURRENCY,
    realMoney: false,
    creditsOnchainBoda: false,
    demoBodaPerEur: DEMO_BODA_PER_EUR,
  };
}

async function parseJson(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function mapMtnError(statusCode) {
  if (statusCode === 401) return new MomoSandboxError("MTN sandbox credentials or Collection subscription key were rejected.", 502);
  if (statusCode === 403) return new MomoSandboxError("MTN sandbox denied this request. Check that the Collection product is enabled for the sandbox app.", 502);
  if (statusCode === 429) return new MomoSandboxError("MTN sandbox rate limit reached. Wait a moment and try again.", 429);
  return new MomoSandboxError("MTN sandbox could not complete the request. Check your sandbox setup and try again.", 502);
}

async function getAccessToken() {
  if (!isConfigured()) {
    throw new MomoSandboxError("Configure the three MTN sandbox values in .env.momo, then restart the preview.", 503);
  }
  if (cachedToken && Date.now() < cachedTokenExpiresAt) return cachedToken;

  const { apiUser, apiKey, subscriptionKey } = credentials();
  let response;
  try {
    response = await fetch(`${API_ROOT}/collection/token/`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${apiUser}:${apiKey}`).toString("base64")}`,
        "Ocp-Apim-Subscription-Key": subscriptionKey,
        "X-Target-Environment": "sandbox",
      },
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new MomoSandboxError("Could not reach the MTN sandbox token service.", 502);
  }

  const payload = await parseJson(response);
  if (!response.ok || typeof payload.access_token !== "string") throw mapMtnError(response.status);
  cachedToken = payload.access_token;
  const ttlSeconds = Number(payload.expires_in) || 3600;
  cachedTokenExpiresAt = Date.now() + Math.max(60, ttlSeconds - 60) * 1000;
  return cachedToken;
}

function normalizeAmount(value) {
  const amount = parseMomoTestAmount(value);
  if (amount === null) {
    throw new MomoSandboxError(`Enter a whole-number test amount from 1 to 1,000 ${TEST_CURRENCY}.`, 400);
  }
  return String(amount);
}

async function requestTestPayment({ scenario, amount, userId }) {
  if (!isPrivyUserId(userId)) {
    throw new MomoSandboxError("Sign in to submit a sandbox request.", 401);
  }
  const payerNumber = TEST_SCENARIOS[scenario];
  if (!payerNumber) throw new MomoSandboxError("Choose one of the listed sandbox scenarios.", 400);

  const accessToken = await getAccessToken();
  const referenceId = randomUUID();
  const payload = {
    amount: normalizeAmount(amount),
    currency: TEST_CURRENCY,
    externalId: `BODA-${referenceId}`,
    payer: { partyIdType: "MSISDN", partyId: payerNumber },
    payerMessage: "BODA MoMo sandbox test",
    payeeNote: "BODA MoMo sandbox test",
  };

  await ensureDatabaseSchema();
  const sql = getDatabase();
  await sql`INSERT INTO boda_momo_payments(reference_id, user_id, amount, currency, status)
    VALUES (${referenceId}, ${userId}, ${Number(payload.amount)}, ${TEST_CURRENCY}, 'PENDING')`;

  let response;
  try {
    response = await fetch(`${API_ROOT}/collection/v1_0/requesttopay`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Ocp-Apim-Subscription-Key": credentials().subscriptionKey,
        "X-Target-Environment": "sandbox",
        "X-Reference-Id": referenceId,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    await sql`UPDATE boda_momo_payments SET status = 'FAILED', updated_at = NOW() WHERE reference_id = ${referenceId}`;
    throw new MomoSandboxError("Could not reach the MTN sandbox payment service.", 502);
  }

  await parseJson(response);
  if (response.status !== 202) {
    await sql`UPDATE boda_momo_payments SET status = 'FAILED', updated_at = NOW() WHERE reference_id = ${referenceId}`;
    throw mapMtnError(response.status);
  }
  return { referenceId, status: "PENDING", amount: payload.amount, currency: TEST_CURRENCY };
}

async function getTestPaymentStatus(referenceId, userId) {
  if (!isUuid(referenceId)) {
    throw new MomoSandboxError("That sandbox payment was not started by this preview session.", 404);
  }

  await ensureDatabaseSchema();
  const sql = getDatabase();
  const [payment] = await sql`SELECT * FROM boda_momo_payments WHERE reference_id = ${referenceId} AND user_id = ${userId}`;
  if (!payment) throw new MomoSandboxError("That sandbox payment was not started by this account.", 404);

  const accessToken = await getAccessToken();
  let response;
  try {
    response = await fetch(`${API_ROOT}/collection/v1_0/requesttopay/${referenceId}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Ocp-Apim-Subscription-Key": credentials().subscriptionKey,
        "X-Target-Environment": "sandbox",
      },
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new MomoSandboxError("Could not reach the MTN sandbox status service.", 502);
  }

  const payload = await parseJson(response);
  if (!response.ok) throw mapMtnError(response.status);
  const allowedStatuses = new Set(["PENDING", "SUCCESSFUL", "FAILED"]);
  const reportedStatus = allowedStatuses.has(payload.status) ? payload.status : "PENDING";
  const credit = reportedStatus === "SUCCESSFUL" ? Number(payment.amount) * DEMO_BODA_PER_EUR : 0;
  const [savedPayment] = await sql`UPDATE boda_momo_payments SET
    status = CASE WHEN status = 'SUCCESSFUL' THEN status ELSE ${reportedStatus} END,
    credited_demo_boda = CASE WHEN ${reportedStatus} = 'SUCCESSFUL' AND credited_demo_boda = 0 THEN ${credit} ELSE credited_demo_boda END,
    updated_at = NOW()
    WHERE reference_id = ${referenceId} AND user_id = ${userId} RETURNING status, credited_demo_boda`;
  const [balance] = await sql`SELECT COALESCE(SUM(credited_demo_boda), 0)::text AS total FROM boda_momo_payments WHERE user_id = ${userId}`;
  return {
    referenceId,
    status: savedPayment.status,
    demoBodaCredited: Number(savedPayment.credited_demo_boda),
    demoBodaBalance: Number(balance.total),
    demoBodaPerEur: DEMO_BODA_PER_EUR,
    onChainBodaCredited: false,
  };
}

async function getDemoBalance(userId) {
  await ensureDatabaseSchema();
  const sql = getDatabase();
  const [balance] = await sql`SELECT COALESCE(SUM(credited_demo_boda), 0)::text AS total FROM boda_momo_payments WHERE user_id = ${userId}`;
  return { demoBodaBalance: Number(balance.total), demoBodaPerEur: DEMO_BODA_PER_EUR, onChainBodaCredited: false };
}

module.exports = { MomoSandboxError, isConfigured, getConfig, requestTestPayment, getTestPaymentStatus, getDemoBalance };
