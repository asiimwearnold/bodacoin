"use client";

import { useState } from "react";
import constants from "../../lib/constants.json";

function formatBoda(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return number.toLocaleString("en-US", { maximumFractionDigits: 6 });
}

function shortAddress(value) {
  return value ? `${value.slice(0, 8)}…${value.slice(-6)}` : "—";
}

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-UG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function transferStatusClass(status) {
  return status === "CONFIRMED" ? "complete" : status === "FAILED" ? "muted" : "waiting";
}

async function readJson(response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "The treasury request failed.");
  return body;
}

export default function TreasuryPanel({ treasury, onRefresh, role }) {
  const [recipientAddress, setRecipientAddress] = useState("");
  const [amountBoda, setAmountBoda] = useState("100");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);
  const [lastTransfer, setLastTransfer] = useState(null);

  const configured = Boolean(treasury?.configured);
  const canSend = role === "admin";
  const transfers = treasury?.transfers || [];

  async function submitTransfer(event) {
    event.preventDefault();
    setBusy(true);
    setMessageError(false);
    setMessage("Submitting a Sepolia BODA transfer from the treasury…");
    try {
      const transfer = await readJson(await fetch("/api/admin/treasury/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientAddress: recipientAddress.trim(), amountBoda: amountBoda.trim() }),
      }));
      setLastTransfer(transfer);
      setMessage(`Transfer submitted to ${transfer.recipientAddress}.`);
      if (onRefresh) await onRefresh();
    } catch (error) {
      setMessageError(true);
      setMessage(error?.message || "Could not send BODA from the treasury.");
    } finally {
      setBusy(false);
    }
  }

  async function checkStatus(transferId) {
    setBusy(true);
    setMessageError(false);
    try {
      const transfer = await readJson(await fetch(`/api/treasury/transfers/${encodeURIComponent(transferId)}`, { cache: "no-store" }));
      setLastTransfer(transfer);
      setMessage(`Transfer ${transfer.transferId.slice(0, 8)} is ${transfer.status.toLowerCase()}.`);
      if (onRefresh) await onRefresh();
    } catch (error) {
      setMessageError(true);
      setMessage(error?.message || "Could not check the transfer status.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-panel treasury-live-panel">
      <div className="admin-panel-heading">
        <div><p className="admin-eyebrow">SEPOLIA TREASURY</p><h2>Send test BODA from the treasury wallet</h2></div>
        <button className="admin-refresh" type="button" onClick={onRefresh} disabled={busy}>{busy ? "Working…" : "↻ Refresh"}</button>
      </div>
      <p className="admin-table-note">These are real ERC-20 transfers on Ethereum Sepolia using test BODA with no real-world value. The treasury key stays in server environment variables; recipient addresses are checked before sending.</p>

      {configured ? (
        <div className="treasury-live-status">
          <div><span>Treasury wallet</span><code title={treasury.treasuryAddress}>{shortAddress(treasury.treasuryAddress)}</code></div>
          <div><span>BODA balance</span><strong>{formatBoda(treasury.bodaBalance)} BODA</strong></div>
          <div><span>Sepolia ETH (gas)</span><strong>{formatBoda(treasury.ethBalance)} ETH</strong></div>
        </div>
      ) : (
        <p className="admin-table-note">{treasury?.message || "Treasury transfers are not configured on the server."}</p>
      )}
      {treasury?.error && <div className="admin-error" role="alert">{treasury.error}</div>}

      {canSend ? (
        <form className="treasury-transfer-form" onSubmit={submitTransfer}>
          <div>
            <label htmlFor="treasury-recipient">Recipient wallet address</label>
            <input
              autoComplete="off"
              id="treasury-recipient"
              inputMode="text"
              onChange={(event) => setRecipientAddress(event.target.value)}
              placeholder="0x…"
              required
              type="text"
              value={recipientAddress}
            />
          </div>
          <div>
            <label htmlFor="treasury-amount">Amount (BODA)</label>
            <input
              id="treasury-amount"
              max={constants.MAX_TREASURY_TRANSFER_BODA}
              min="0.000001"
              onChange={(event) => setAmountBoda(event.target.value)}
              required
              step="0.000001"
              type="number"
              value={amountBoda}
            />
          </div>
          <button className="button button-primary" disabled={!configured || busy} type="submit">
            {busy ? "Sending…" : "Send BODA from treasury"}
          </button>
        </form>
      ) : (
        <p className="admin-table-note">Your role can view treasury activity, but only the admin role can send BODA from the treasury.</p>
      )}

      {message && <p className="admin-table-note" role="status">{message}</p>}
      {lastTransfer?.txHash && (
        <p className="admin-table-note">
          Transaction: <a className="admin-wallet" href={`https://sepolia.etherscan.io/tx/${lastTransfer.txHash}`} target="_blank" rel="noreferrer">{lastTransfer.txHash}</a>
        </p>
      )}

      <h3 className="treasury-subheading">Recent treasury transfers</h3>
      {transfers.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Created</th><th>Recipient</th><th>Amount</th><th>Source</th><th>Status</th><th>Transaction</th></tr></thead>
            <tbody>{transfers.map((transfer) => (
              <tr key={transfer.transferId}>
                <td>{formatDate(transfer.createdAt)}</td>
                <td><a className="admin-wallet" href={`https://sepolia.etherscan.io/address/${transfer.recipientAddress}`} target="_blank" rel="noreferrer">{shortAddress(transfer.recipientAddress)}</a></td>
                <td>{formatBoda(transfer.amountBoda)} BODA</td>
                <td>{transfer.source}</td>
                <td><span className={`admin-status ${transferStatusClass(transfer.status)}`}>{transfer.status}</span></td>
                <td>
                  {transfer.txHash ? <a className="admin-wallet" href={`https://sepolia.etherscan.io/tx/${transfer.txHash}`} target="_blank" rel="noreferrer">{transfer.txHash.slice(0, 10)}…</a> : "—"}
                  {transfer.status === "SUBMITTED" && <button className="admin-link-button" type="button" disabled={busy} onClick={() => checkStatus(transfer.transferId)}> Check</button>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <div className="admin-empty">No treasury transfers yet.</div>}
    </section>
  );
}
