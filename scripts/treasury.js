const { randomUUID } = require("node:crypto");
const { ethers } = require("ethers");
const constants = require("../lib/constants.json");
const { dbError, ensureDatabaseSchema, getDatabase } = require("../lib/server/database.js");
const { isEvmAddress, isPrivyUserId, isUuid } = require("../lib/server/validation.js");
const { faucetNextEligibleAt, parseBodaAmount } = require("../lib/server/treasury-rules.js");

const SEPOLIA_CHAIN_ID = Number(BigInt(constants.SEPOLIA_CHAIN_ID));
const ERC20_ABI = [
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
];
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const MAX_TRANSFER_DECIMALS = 6;

class TreasuryError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "TreasuryError";
    this.statusCode = statusCode;
  }
}

function getRpcUrl() {
  return (process.env.SEPOLIA_RPC_URL || "").trim();
}

function getPrivateKey() {
  const raw = (process.env.BODA_TREASURY_PRIVATE_KEY || process.env.PRIVATE_KEY || "").trim();
  if (!raw) return "";
  return raw.startsWith("0x") ? raw : `0x${raw}`;
}

function isTreasuryConfigured() {
  return Boolean(getRpcUrl() && getPrivateKey());
}

function getRpcProvider() {
  const rpcUrl = getRpcUrl();
  if (!rpcUrl) {
    throw new TreasuryError("Sepolia RPC is not configured. Set SEPOLIA_RPC_URL on the server.", 503);
  }
  return new ethers.JsonRpcProvider(rpcUrl);
}

function getTreasurySigner() {
  if (!isTreasuryConfigured()) {
    throw new TreasuryError("Treasury transfers are not configured. Set SEPOLIA_RPC_URL and a Sepolia treasury key (BODA_TREASURY_PRIVATE_KEY or PRIVATE_KEY).", 503);
  }
  try {
    const provider = getRpcProvider();
    const wallet = new ethers.Wallet(getPrivateKey(), provider);
    return { provider, wallet };
  } catch (error) {
    if (error instanceof TreasuryError) throw error;
    throw new TreasuryError("The treasury signer configuration is invalid.", 503);
  }
}

function normalizeRecipient(value) {
  if (!isEvmAddress(value)) throw new TreasuryError("Enter a valid EVM wallet address.", 400);
  const trimmed = value.trim();
  if (trimmed.toLowerCase() === ZERO_ADDRESS) {
    throw new TreasuryError("Enter a wallet address other than the zero address.", 400);
  }
  try {
    return ethers.getAddress(trimmed.toLowerCase());
  } catch {
    throw new TreasuryError("Enter a valid EVM wallet address.", 400);
  }
}

async function assertSepolia(provider) {
  let network;
  try {
    network = await provider.getNetwork();
  } catch {
    throw new TreasuryError("Could not reach the Sepolia RPC endpoint.", 502);
  }
  if (Number(network.chainId) !== SEPOLIA_CHAIN_ID) {
    throw new TreasuryError(`The treasury signer is connected to chain ${network.chainId}, not Ethereum Sepolia.`, 503);
  }
}

function fromTransferRow(row) {
  if (!row) return null;
  return {
    transferId: row.transfer_id,
    userId: row.user_id,
    recipientAddress: row.recipient_address,
    amountBoda: Number(row.amount_boda),
    status: row.status,
    txHash: row.tx_hash || null,
    error: row.error_message || null,
    source: row.source,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
  };
}

async function readTreasuryStatus() {
  const base = {
    configured: false,
    chainId: SEPOLIA_CHAIN_ID,
    tokenAddress: constants.TOKEN_ADDRESS,
    treasuryAddress: null,
    bodaBalance: null,
    ethBalance: null,
    faucetBodaAmount: constants.FAUCET_BODA_AMOUNT,
    faucetCooldownHours: constants.FAUCET_COOLDOWN_HOURS,
    maxTransferBoda: constants.MAX_TREASURY_TRANSFER_BODA,
  };
  if (!isTreasuryConfigured()) {
    return { ...base, message: "Set SEPOLIA_RPC_URL and BODA_TREASURY_PRIVATE_KEY (or PRIVATE_KEY) to enable Sepolia treasury transfers." };
  }
  try {
    const { wallet, provider } = getTreasurySigner();
    await assertSepolia(provider);
    const token = new ethers.Contract(constants.TOKEN_ADDRESS, ERC20_ABI, provider);
    const [bodaBalance, ethBalance] = await Promise.all([
      token.balanceOf(wallet.address),
      provider.getBalance(wallet.address),
    ]);
    return {
      ...base,
      configured: true,
      treasuryAddress: wallet.address,
      bodaBalance: Number(ethers.formatUnits(bodaBalance, constants.DECIMALS)),
      ethBalance: Number(ethers.formatUnits(ethBalance, 18)),
    };
  } catch (error) {
    return {
      ...base,
      message: error instanceof TreasuryError ? error.message : "Could not read the Sepolia treasury wallet.",
    };
  }
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function checkSepoliaRpc() {
  if (!getRpcUrl()) return { status: "not_configured" };
  try {
    const network = await withTimeout(getRpcProvider().getNetwork(), 8000);
    const chainId = Number(network.chainId);
    return chainId === SEPOLIA_CHAIN_ID ? { status: "ok", chainId } : { status: "wrong_chain", chainId };
  } catch {
    return { status: "unavailable" };
  }
}

async function insertTransferRow({ sql, transferId, userId, recipientAddress, amountText, source, enforceFaucetCooldown }) {
  try {
    if (enforceFaucetCooldown) {
      const cooldownMs = constants.FAUCET_COOLDOWN_HOURS * 60 * 60 * 1000;
      const cutoff = new Date(Date.now() - cooldownMs).toISOString();
      const [row] = await sql`INSERT INTO boda_treasury_transfers
        (transfer_id, user_id, recipient_address, amount_boda, status, source)
        SELECT ${transferId}, ${userId}, ${recipientAddress}, ${amountText}, 'PENDING', ${source}
        WHERE NOT EXISTS (
          SELECT 1 FROM boda_treasury_transfers
          WHERE source = 'faucet' AND status <> 'FAILED'
            AND (user_id = ${userId} OR LOWER(recipient_address) = LOWER(${recipientAddress}))
            AND created_at > ${cutoff}
        )
        RETURNING *`;
      if (!row) {
        throw new TreasuryError(`This faucet can be used once every ${constants.FAUCET_COOLDOWN_HOURS} hours. Try again later.`, 429);
      }
      return row;
    }
    const [row] = await sql`INSERT INTO boda_treasury_transfers
      (transfer_id, user_id, recipient_address, amount_boda, status, source)
      VALUES (${transferId}, ${userId}, ${recipientAddress}, ${amountText}, 'PENDING', ${source})
      RETURNING *`;
    return row;
  } catch (error) {
    if (error instanceof TreasuryError) throw error;
    throw dbError(error);
  }
}

async function sendFromTreasury({ recipientAddress, amountBoda, userId, source, enforceFaucetCooldown = false }) {
  if (!isPrivyUserId(userId)) throw new TreasuryError("Sign in to send test BODA.", 401);
  const recipient = normalizeRecipient(recipientAddress);
  const max = source === "faucet" ? Number(constants.FAUCET_BODA_AMOUNT) : constants.MAX_TREASURY_TRANSFER_BODA;
  const parsedAmount = parseBodaAmount(amountBoda, { min: 0, max, maxDecimals: MAX_TRANSFER_DECIMALS });
  if (!parsedAmount) {
    throw new TreasuryError(
      source === "faucet"
        ? "The configured faucet amount is invalid."
        : `Enter a BODA amount greater than 0 and up to ${max.toLocaleString("en-US")}, with at most ${MAX_TRANSFER_DECIMALS} decimals.`,
      400,
    );
  }

  const { provider, wallet } = getTreasurySigner();
  await assertSepolia(provider);
  if (recipient.toLowerCase() === wallet.address.toLowerCase()) {
    throw new TreasuryError("Choose a recipient other than the treasury wallet.", 400);
  }

  const token = new ethers.Contract(constants.TOKEN_ADDRESS, ERC20_ABI, wallet);
  const amountWei = ethers.parseUnits(parsedAmount.text, constants.DECIMALS);

  let bodaBalance;
  let ethBalance;
  try {
    [bodaBalance, ethBalance] = await Promise.all([
      token.balanceOf(wallet.address),
      provider.getBalance(wallet.address),
    ]);
  } catch {
    throw new TreasuryError("Could not read the Sepolia treasury wallet balance.", 502);
  }
  if (bodaBalance < amountWei) {
    throw new TreasuryError("The treasury wallet does not have enough BODA for this transfer.", 409);
  }
  if (ethBalance === 0n) {
    throw new TreasuryError("The treasury wallet needs Sepolia ETH for gas fees.", 503);
  }

  let sql;
  try {
    await ensureDatabaseSchema();
    sql = getDatabase();
  } catch (error) {
    throw dbError(error);
  }

  const transferId = randomUUID();
  const row = await insertTransferRow({
    sql,
    transferId,
    userId,
    recipientAddress: recipient,
    amountText: parsedAmount.text,
    source,
    enforceFaucetCooldown,
  });

  let tx;
  try {
    tx = await token.transfer(recipient, amountWei);
  } catch {
    try {
      await sql`UPDATE boda_treasury_transfers
        SET status = 'FAILED', error_message = 'The Sepolia transfer could not be broadcast.', updated_at = NOW()
        WHERE transfer_id = ${transferId}`;
    } catch {
      // Best-effort status update.
    }
    throw new TreasuryError("The Sepolia transfer could not be broadcast. Check the treasury wallet balance and RPC configuration.", 502);
  }

  try {
    const [saved] = await sql`UPDATE boda_treasury_transfers
      SET status = 'SUBMITTED', tx_hash = ${tx.hash}, updated_at = NOW()
      WHERE transfer_id = ${transferId} RETURNING *`;
    if (saved) return fromTransferRow(saved);
  } catch {
    // The transaction was broadcast; return its hash even if the status update failed.
  }
  return {
    transferId,
    userId,
    recipientAddress: recipient,
    amountBoda: parsedAmount.amount,
    status: "SUBMITTED",
    txHash: tx.hash,
    error: null,
    source,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

async function getTransferStatus(transferId, userId, { allowAny = false } = {}) {
  if (!isPrivyUserId(userId)) throw new TreasuryError("Sign in to check a transfer.", 401);
  if (!isUuid(transferId)) throw new TreasuryError("Transfer not found.", 404);
  let sql;
  try {
    await ensureDatabaseSchema();
    sql = getDatabase();
    const [row] = allowAny
      ? await sql`SELECT * FROM boda_treasury_transfers WHERE transfer_id = ${transferId}`
      : await sql`SELECT * FROM boda_treasury_transfers WHERE transfer_id = ${transferId} AND user_id = ${userId}`;
    if (!row) throw new TreasuryError("Transfer not found.", 404);
    if (row.status !== "SUBMITTED" || !row.tx_hash || !getRpcUrl()) return fromTransferRow(row);

    let receipt = null;
    try {
      receipt = await getRpcProvider().getTransactionReceipt(row.tx_hash);
    } catch {
      return fromTransferRow(row);
    }
    if (!receipt) return fromTransferRow(row);

    const nextStatus = receipt.status === 1 ? "CONFIRMED" : "FAILED";
    const [saved] = await sql`UPDATE boda_treasury_transfers
      SET status = ${nextStatus}, error_message = ${nextStatus === "FAILED" ? "The transaction reverted on Sepolia." : null}, updated_at = NOW()
      WHERE transfer_id = ${transferId} RETURNING *`;
    return fromTransferRow(saved || { ...row, status: nextStatus });
  } catch (error) {
    if (error instanceof TreasuryError) throw error;
    throw dbError(error);
  }
}

async function getFaucetInfo(userId) {
  if (!isPrivyUserId(userId)) throw new TreasuryError("Sign in to use the faucet.", 401);
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const [last] = await sql`SELECT * FROM boda_treasury_transfers
      WHERE user_id = ${userId} AND source = 'faucet' AND status <> 'FAILED'
      ORDER BY created_at DESC LIMIT 1`;
    const nextEligibleAt = last ? faucetNextEligibleAt(last.created_at, constants.FAUCET_COOLDOWN_HOURS) : null;
    return {
      configured: isTreasuryConfigured(),
      tokenAddress: constants.TOKEN_ADDRESS,
      chainId: constants.SEPOLIA_CHAIN_ID,
      faucetBodaAmount: constants.FAUCET_BODA_AMOUNT,
      faucetCooldownHours: constants.FAUCET_COOLDOWN_HOURS,
      eligible: !nextEligibleAt || Date.now() >= nextEligibleAt.getTime(),
      nextEligibleAt: nextEligibleAt ? nextEligibleAt.toISOString() : null,
      lastTransfer: last ? fromTransferRow(last) : null,
    };
  } catch (error) {
    throw dbError(error);
  }
}

async function requestFaucetTransfer({ recipientAddress, userId }) {
  if (!isPrivyUserId(userId)) throw new TreasuryError("Sign in to request test BODA.", 401);
  return sendFromTreasury({
    recipientAddress,
    amountBoda: constants.FAUCET_BODA_AMOUNT,
    userId,
    source: "faucet",
    enforceFaucetCooldown: true,
  });
}

async function sendAdminTreasuryTransfer({ recipientAddress, amountBoda, userId }) {
  if (!isPrivyUserId(userId)) throw new TreasuryError("Sign in to send test BODA.", 401);
  return sendFromTreasury({ recipientAddress, amountBoda, userId, source: "admin" });
}

async function getAdminTreasury() {
  let transfers = [];
  let transfersError = null;
  try {
    await ensureDatabaseSchema();
    const sql = getDatabase();
    const rows = await sql`SELECT * FROM boda_treasury_transfers ORDER BY created_at DESC LIMIT 50`;
    const recentSubmitted = rows.filter((row) => row.status === "SUBMITTED" && row.tx_hash).slice(0, 5);
    if (recentSubmitted.length && getRpcUrl()) {
      try {
        const provider = getRpcProvider();
        for (const row of recentSubmitted) {
          try {
            const receipt = await provider.getTransactionReceipt(row.tx_hash);
            if (!receipt) continue;
            const nextStatus = receipt.status === 1 ? "CONFIRMED" : "FAILED";
            await sql`UPDATE boda_treasury_transfers
              SET status = ${nextStatus}, error_message = ${nextStatus === "FAILED" ? "The transaction reverted on Sepolia." : null}, updated_at = NOW()
              WHERE transfer_id = ${row.transfer_id}`;
            row.status = nextStatus;
            row.error_message = nextStatus === "FAILED" ? "The transaction reverted on Sepolia." : null;
          } catch {
            // Keep the stored status when a single receipt lookup fails.
          }
        }
      } catch {
        // Treasury RPC is unavailable; still return saved transfers.
      }
    }
    transfers = rows.map(fromTransferRow);
  } catch {
    transfersError = "Treasury transfer records could not be loaded.";
  }
  const status = await readTreasuryStatus();
  return { ...status, transfers, ...(transfersError ? { error: transfersError } : {}) };
}

module.exports = {
  TreasuryError,
  isTreasuryConfigured,
  checkSepoliaRpc,
  getFaucetInfo,
  requestFaucetTransfer,
  sendAdminTreasuryTransfer,
  getTransferStatus,
  getAdminTreasury,
};
