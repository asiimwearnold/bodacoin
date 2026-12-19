"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useWallets } from "@privy-io/react-auth";
import constants from "../../lib/constants.json";
import AccountMenu from "./AccountMenu";

const TOKEN_ADDRESS = constants.TOKEN_ADDRESS;
const SEPOLIA_CHAIN_ID = constants.SEPOLIA_CHAIN_ID;
const BALANCE_OF_SELECTOR = "70a08231";
const DECIMALS = constants.DECIMALS;
const UGX_PER_BODA = constants.UGX_PER_BODA;
const ORDER_STATUS_LABELS = constants.ORDER_STATUS_LABELS;
const ORDER_STATUS_TRANSITIONS = constants.ORDER_STATUS_TRANSITIONS;

function formatUnits(rawValue, decimals) {
  const value = BigInt(rawValue);
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const fraction = (value % base).toString().padStart(decimals, "0").slice(0, 4).replace(/0+$/, "");
  return `${whole.toLocaleString("en-US")}${fraction ? `.${fraction}` : ""}`;
}

function formatUgx(amount) {
  return `UGX ${Number(amount).toLocaleString("en-UG")}`;
}

async function readApiResponse(response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "The preview request failed.");
  return body;
}

export default function BodaPreview({ tenants }) {
  const { wallets } = useWallets();
  const tenantIds = Object.keys(tenants);
  const [activeTenantId, setActiveTenantId] = useState(tenantIds[0] || "");
  const [walletAccount, setWalletAccount] = useState("");
  const [selectedWalletAddress, setSelectedWalletAddress] = useState("");
  const [balance, setBalance] = useState("—");
  const [walletStatus, setWalletStatus] = useState("Your balance is read from Sepolia. This site cannot move your tokens.");
  const [walletError, setWalletError] = useState(false);
  const [momoConfig, setMomoConfig] = useState(null);
  const [momoStatus, setMomoStatus] = useState("Checking sandbox configuration…");
  const [momoError, setMomoError] = useState(false);
  const [momoBusy, setMomoBusy] = useState(false);
  const [momoScenario, setMomoScenario] = useState("success");
  const [momoAmount, setMomoAmount] = useState("10");
  const [momoReference, setMomoReference] = useState("");
  const [momoDemoBalance, setMomoDemoBalance] = useState(0);
  const [orderAmount, setOrderAmount] = useState("100000");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [currentOrder, setCurrentOrder] = useState(null);
  const [orderStatusChoice, setOrderStatusChoice] = useState("");
  const [orderMessage, setOrderMessage] = useState("");
  const [orderError, setOrderError] = useState(false);
  const [orderBusy, setOrderBusy] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersError, setOrdersError] = useState("");
  const [faucetInfo, setFaucetInfo] = useState(null);
  const [faucetTransfer, setFaucetTransfer] = useState(null);
  const [faucetBusy, setFaucetBusy] = useState(false);
  const [faucetMessage, setFaucetMessage] = useState("");
  const [faucetError, setFaucetError] = useState(false);

  const activeTenant = tenants[activeTenantId] || tenants[tenantIds[0]];
  const estimatedBoda = Number(orderAmount) > 0 ? Number(orderAmount) / UGX_PER_BODA : 0;
  const allowedNextStatuses = useMemo(
    () => ORDER_STATUS_TRANSITIONS[currentOrder?.status] || [],
    [currentOrder?.status],
  );
  const faucetRecipient = walletAccount || selectedWalletAddress || wallets[0]?.address || "";
  const faucetAmount = Number(faucetInfo?.faucetBodaAmount) || constants.FAUCET_BODA_AMOUNT;
  const faucetCopy = !faucetInfo
    ? ""
    : faucetInfo.configured
      ? `Request ${faucetAmount.toLocaleString("en-US")} test BODA from the treasury wallet to your selected wallet. Test tokens only; this is not a purchase or sale.${!faucetInfo.eligible && faucetInfo.nextEligibleAt ? ` Next request available after ${new Date(faucetInfo.nextEligibleAt).toLocaleString()}.` : ""}`
      : "The treasury faucet is not configured on the server yet.";

  useEffect(() => {
    async function loadInitialData() {
      const requestedId = new URLSearchParams(window.location.search).get("tenant");
      try {
        const [configResponse, balanceResponse] = await Promise.all([
          fetch("/api/momo/config", { cache: "no-store" }),
          fetch("/api/momo/demo-balance", { cache: "no-store" }),
        ]);
        const config = await readApiResponse(configResponse);
        const demoBalance = await readApiResponse(balanceResponse);
        setMomoConfig(config);
        setMomoStatus(config.configured
          ? `Sandbox ready. Test credits use a demo rate of ${config.demoBodaPerEur} BODA per EUR.`
          : "Add the MTN sandbox credentials to .env.momo and restart the preview to enable the test.");
        setMomoDemoBalance(Number(demoBalance.demoBodaBalance) || 0);
      } catch (error) {
        setMomoError(true);
        setMomoStatus(error.message || "Could not load sandbox settings.");
      }
      await refreshFaucetInfo();
      if (requestedId && tenants[requestedId]) setActiveTenantId(requestedId);
      await refreshOrders();
    }

    loadInitialData();
    // The initial effect deliberately runs once; tenant data is static configuration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (wallets.length && !walletAccount) updateWallet(wallets[0].address, false);
    // The wallet list can arrive after Privy finishes loading the signed-in session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallets]);

  async function updateWallet(account, requestConnection = true) {
    const requestedAddress = account || selectedWalletAddress;
    const linkedWallet = wallets.find((wallet) => wallet.address.toLowerCase() === requestedAddress?.toLowerCase()) || wallets[0];
    if (!linkedWallet) {
      setWalletError(true);
      setWalletStatus("No wallet is linked to this Boda account yet. Add a wallet in Account settings to view its BODA balance.");
      return;
    }
    try {
      let provider = await linkedWallet.getEthereumProvider();
      let chainId = await provider.request({ method: "eth_chainId" });
      if (chainId.toLowerCase() !== SEPOLIA_CHAIN_ID) {
        if (!requestConnection) {
          setWalletAccount("");
          setBalance("—");
          setWalletError(true);
          setWalletStatus("Your linked wallet is on another network. Switch it to Sepolia to view your BODA test-token balance.");
          return;
        }
        await linkedWallet.switchChain(SEPOLIA_CHAIN_ID);
        provider = await linkedWallet.getEthereumProvider();
        chainId = await provider.request({ method: "eth_chainId" });
        if (chainId.toLowerCase() !== SEPOLIA_CHAIN_ID) throw new Error("Switch your linked wallet to Sepolia to view BODA.");
      }
      const selected = linkedWallet.address;
      if (!selected) return;
      setSelectedWalletAddress(selected);
      setWalletStatus("Reading your BODA balance from Sepolia…");
      const addressData = selected.toLowerCase().replace(/^0x/, "").padStart(64, "0");
      const rawBalance = await provider.request({
        method: "eth_call",
        params: [{ to: TOKEN_ADDRESS, data: `0x${BALANCE_OF_SELECTOR}${addressData}` }, "latest"],
      });
      setWalletAccount(selected);
      setBalance(formatUnits(rawBalance || "0x0", DECIMALS));
      setWalletError(false);
      setWalletStatus("This is the BODA token balance of your selected linked wallet on Sepolia. It is separate from your Sepolia ETH balance.");
    } catch (error) {
      setWalletError(true);
      setWalletStatus(error?.code === 4001
        ? "Wallet connection was cancelled. Connect when you are ready to view your balance."
        : error?.message || "Could not read the linked wallet. Check its network and try again.");
    }
  }

  async function refreshOrders() {
    try {
      const result = await readApiResponse(await fetch("/api/demo-orders", { cache: "no-store" }));
      setOrders(result.orders || []);
      setOrdersError("");
    } catch (error) {
      setOrdersError(error?.message || "Could not load preview orders.");
    }
  }

  async function refreshFaucetInfo() {
    try {
      const info = await readApiResponse(await fetch("/api/treasury/faucet", { cache: "no-store" }));
      setFaucetInfo(info);
      if (info.lastTransfer) setFaucetTransfer(info.lastTransfer);
    } catch {
      // Keep the current faucet panel state when a refresh fails.
    }
  }

  async function requestFaucet() {
    if (!faucetRecipient) {
      setFaucetError(true);
      setFaucetMessage("Link a wallet before requesting test BODA.");
      return;
    }
    setFaucetBusy(true);
    setFaucetError(false);
    setFaucetMessage("Sending test BODA from the treasury wallet…");
    try {
      const transfer = await readApiResponse(await fetch("/api/treasury/faucet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientAddress: faucetRecipient }),
      }));
      setFaucetTransfer(transfer);
      setFaucetMessage(`Transfer submitted to ${transfer.recipientAddress}. It can take a few seconds to confirm on Sepolia.`);
      setFaucetInfo((current) => (current ? { ...current, eligible: false } : current));
    } catch (error) {
      setFaucetError(true);
      setFaucetMessage(error.message || "Could not request test BODA.");
    } finally {
      setFaucetBusy(false);
    }
  }

  async function checkFaucetStatus() {
    if (!faucetTransfer?.transferId) return;
    setFaucetBusy(true);
    setFaucetError(false);
    try {
      const transfer = await readApiResponse(await fetch(`/api/treasury/transfers/${encodeURIComponent(faucetTransfer.transferId)}`, { cache: "no-store" }));
      setFaucetTransfer(transfer);
      if (transfer.status === "CONFIRMED") {
        setFaucetMessage("Test BODA confirmed on Sepolia. Your balance will refresh.");
        if (transfer.recipientAddress) updateWallet(transfer.recipientAddress, false);
        await refreshFaucetInfo();
      } else if (transfer.status === "FAILED") {
        setFaucetError(true);
        setFaucetMessage(transfer.error || "The Sepolia transfer failed.");
      } else {
        setFaucetMessage("Transfer is still waiting for Sepolia confirmation. Check again shortly.");
      }
    } catch (error) {
      setFaucetError(true);
      setFaucetMessage(error.message || "Could not check the transfer status.");
    } finally {
      setFaucetBusy(false);
    }
  }

  function selectTenant(id) {
    if (!tenants[id]) return;
    setActiveTenantId(id);
    const url = new URL(window.location.href);
    url.searchParams.set("tenant", id);
    window.history.replaceState({}, "", url);
  }

  async function requestMomoPayment(event) {
    event.preventDefault();
    setMomoBusy(true);
    setMomoError(false);
    setMomoReference("");
    setMomoStatus("Submitting a sandbox-only payment request…");
    try {
      const result = await readApiResponse(await fetch("/api/momo/request-to-pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: momoScenario, amount: Number(momoAmount) }),
      }));
      setMomoReference(result.referenceId);
      setMomoStatus("MTN accepted the sandbox request. Check its final status below; no BODA is issued.");
    } catch (error) {
      setMomoError(true);
      setMomoStatus(error.message || "Could not submit the sandbox request.");
    } finally {
      setMomoBusy(false);
    }
  }

  async function checkMomoStatus() {
    if (!momoReference) return;
    setMomoBusy(true);
    setMomoError(false);
    setMomoStatus("Checking the MTN sandbox status…");
    try {
      const result = await readApiResponse(await fetch(`/api/momo/status/${encodeURIComponent(momoReference)}`, { cache: "no-store" }));
      if (result.status === "SUCCESSFUL") {
        setMomoStatus(`Sandbox payment successful. ${result.demoBodaCredited.toLocaleString("en-US")} demo BODA credited at ${result.demoBodaPerEur} per EUR. Off-chain preview credit only.`);
      } else if (result.status === "FAILED") {
        setMomoError(true);
        setMomoStatus("Sandbox payment failed. No demo BODA was credited.");
      } else {
        setMomoStatus("Sandbox payment is still pending. No demo BODA has been credited yet.");
      }
      const demoBalance = await readApiResponse(await fetch("/api/momo/demo-balance", { cache: "no-store" }));
      setMomoDemoBalance(Number(demoBalance.demoBodaBalance) || 0);
    } catch (error) {
      setMomoError(true);
      setMomoStatus(error.message || "Could not read the sandbox status.");
    } finally {
      setMomoBusy(false);
    }
  }

  async function useConnectedWallet() {
    if (wallets.length) {
      const selectedWallet = wallets.find((wallet) => wallet.address.toLowerCase() === selectedWalletAddress.toLowerCase()) || wallets[0];
      setRecipientAddress(selectedWallet.address);
      setOrderError(false);
      setOrderMessage("Receiving wallet filled from your linked Boda wallet.");
      return;
    }
    if (!window.ethereum) {
      setOrderError(true);
      setOrderMessage("MetaMask was not detected. Connect a wallet or enter a recipient address.");
      return;
    }
    try {
      const chainId = await window.ethereum.request({ method: "eth_chainId" });
      if (chainId.toLowerCase() !== SEPOLIA_CHAIN_ID) throw new Error("Switch MetaMask to Sepolia before using its address as the recipient.");
      const accounts = await window.ethereum.request({ method: "eth_accounts" });
      if (!accounts.length) throw new Error("Connect MetaMask first, then use this button to fill the recipient.");
      setRecipientAddress(accounts[0]);
      setOrderError(false);
      setOrderMessage("Receiving wallet filled from the connected MetaMask account.");
    } catch (error) {
      setOrderError(true);
      setOrderMessage(error.message || "Could not read the connected wallet.");
    }
  }

  async function createDemoOrder(event) {
    event.preventDefault();
    setOrderBusy(true);
    setOrderError(false);
    setOrderMessage("Creating simulated order…");
    try {
      const order = await readApiResponse(await fetch("/api/demo-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountUgx: Number(orderAmount), recipientAddress: recipientAddress.trim() }),
      }));
      setCurrentOrder(order);
      setOrderStatusChoice((ORDER_STATUS_TRANSITIONS[order.status] || [])[0] || "");
      setOrderMessage(`Created demo order ${order.orderId}. No payment was requested.`);
      await refreshOrders();
    } catch (error) {
      setOrderError(true);
      setOrderMessage(error.message || "Could not create the simulated order.");
    } finally {
      setOrderBusy(false);
    }
  }

  async function applyDemoStatus() {
    if (!currentOrder || !orderStatusChoice) return;
    setOrderBusy(true);
    setOrderError(false);
    setOrderMessage("Updating simulated order…");
    try {
      const order = await readApiResponse(await fetch(`/api/demo-orders/${encodeURIComponent(currentOrder.orderId)}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: orderStatusChoice }),
      }));
      setCurrentOrder(order);
      const nextStatuses = ORDER_STATUS_TRANSITIONS[order.status] || [];
      setOrderStatusChoice(nextStatuses[0] || "");
      setOrderMessage(`${ORDER_STATUS_LABELS[order.status] || order.status}. Simulated only; no money or tokens moved.`);
      await refreshOrders();
    } catch (error) {
      setOrderError(true);
      setOrderMessage(error.message || "Could not update the simulated order.");
    } finally {
      setOrderBusy(false);
    }
  }

  if (!activeTenant) return null;

  return (
    <div className="site-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Boda Coin home">
          <span className="brand-mark" aria-hidden="true">B</span>
          <span>BODA<span className="brand-muted"> / TESTNET</span></span>
        </Link>
        <div className="topbar-actions">
          <Link className="admin-entry-link" href="/admin">Admin dashboard</Link>
          <label className="tenant-picker-label" htmlFor="tenant-select">COMMUNITY</label>
          <select className="tenant-picker" id="tenant-select" aria-label="Choose a community" onChange={(event) => selectTenant(event.target.value)} value={activeTenantId}>
            {tenantIds.map((id) => <option key={id} value={id}>{tenants[id].name}</option>)}
          </select>
          <span className="network-pill"><span className="network-dot" /> Sepolia testnet</span>
          <button className="button button-outline" onClick={() => updateWallet(null, true)} type="button">
            {walletAccount ? `${walletAccount.slice(0, 6)}…${walletAccount.slice(-4)}` : "Connect wallet"}
          </button>
          <AccountMenu />
        </div>
      </header>

      <main>
        <section className="hero">
          <p className="eyebrow"><span className="eyebrow-line" /> One shared token · more ways to use it</p>
          <h1>Meet <span>Boda Coin.</span></h1>
          <p className="hero-copy">{activeTenant.tagline}</p>
          <div className="hero-links">
            <a className="text-link" href={`https://sepolia.etherscan.io/token/${TOKEN_ADDRESS}`} target="_blank" rel="noreferrer">View token on Etherscan <span aria-hidden="true">↗</span></a>
            <span className="link-separator" aria-hidden="true">·</span>
            <span className="contract-short">Contract 0x7082…Ec9D</span>
          </div>
        </section>

        <section className="tenant-card" aria-label="Selected community">
          <div className="tenant-mark" style={{ "--tenant-accent": activeTenant.accent }}>{activeTenant.mark}</div>
          <div className="tenant-copy">
            <p className="section-kicker">SELECTED COMMUNITY</p>
            <h2>{activeTenant.name}</h2>
            <p>{activeTenant.description}</p>
          </div>
          <span className="shared-token-pill">Shared BODA</span>
        </section>

        <section className="dashboard" aria-label="BODA wallet" id="wallet">
          <div className="dashboard-heading">
            <div><p className="section-kicker">YOUR LINKED WALLET</p><h2>Your BODA balance</h2></div>
            <span className="read-only"><span /> Read only</span>
          </div>
          <div className="balance-panel" aria-live="polite">
            <div className="coin-icon" aria-hidden="true">B</div>
            <div className="balance-content">
              <p className="balance-label">Boda Coin <span className="token-symbol">BODA</span></p>
              <p className="balance-value">{balance} <span>BODA</span></p>
              <p className="wallet-address" title={walletAccount || undefined}>{walletAccount || (wallets.length ? "Choose refresh to read your linked wallet balance" : "Link a wallet in Account settings to view your balance")}</p>
            </div>
            <button className="button button-primary" onClick={() => updateWallet(walletAccount || selectedWalletAddress || wallets[0]?.address, true)} type="button">{walletAccount ? "Refresh balance" : "View my balance"}</button>
          </div>
          {wallets.length > 1 && <label className="wallet-choice">Wallet to show
            <select aria-label="Choose which wallet balance to show" onChange={(event) => { setSelectedWalletAddress(event.target.value); updateWallet(event.target.value, false); }} value={selectedWalletAddress || wallets[0].address}>
              {wallets.map((wallet) => <option key={wallet.address} value={wallet.address}>{wallet.walletClientType === "privy" ? "Boda wallet" : wallet.walletClientType || "Linked wallet"} · {wallet.address.slice(0, 6)}…{wallet.address.slice(-4)}</option>)}
            </select>
          </label>}
          <p className="balance-network-note">BODA is your token balance. Sepolia ETH is separate and is only used for testnet gas fees.</p>
          <div className="status" data-kind={walletError ? "error" : ""} role="status" aria-live="polite">{walletStatus}</div>
          {faucetInfo && (
            <div className="faucet-panel">
              <div>
                <p className="section-kicker">SEPOLIA TEST FAUCET</p>
                <p className="faucet-copy">{faucetCopy}</p>
              </div>
              <button
                className="button button-outline"
                disabled={!faucetInfo.configured || !faucetInfo.eligible || !faucetRecipient || faucetBusy}
                onClick={requestFaucet}
                type="button"
              >
                {faucetBusy ? "Requesting…" : faucetInfo.eligible ? `Request ${faucetAmount.toLocaleString("en-US")} BODA` : "Faucet cooling down"}
              </button>
            </div>
          )}
          {faucetMessage && <p className="faucet-transfer" data-kind={faucetError ? "error" : ""} role="status" aria-live="polite">{faucetMessage}</p>}
          {faucetTransfer && (
            <div className="faucet-transfer">
              <span>Last test faucet transfer: {Number(faucetTransfer.amountBoda).toLocaleString("en-US")} BODA to <code>{faucetTransfer.recipientAddress}</code> · {faucetTransfer.status}</span>
              {faucetTransfer.txHash && <> · <a href={`https://sepolia.etherscan.io/tx/${faucetTransfer.txHash}`} target="_blank" rel="noreferrer">View on Etherscan ↗</a></>}
              {(faucetTransfer.status === "SUBMITTED" || faucetTransfer.status === "PENDING") && (
                <button className="button button-outline" disabled={faucetBusy} onClick={checkFaucetStatus} type="button">Check transfer status</button>
              )}
            </div>
          )}
          <div className="dashboard-footer">
            <span><span className="footer-dot" /> Sepolia · Chain ID 11155111</span>
            <a href={`https://sepolia.etherscan.io/address/${TOKEN_ADDRESS}`} target="_blank" rel="noreferrer">Contract details ↗</a>
          </div>
        </section>

        <details className="test-tools" id="test-tools">
          <summary><span><strong>Test tools</strong><small>MTN sandbox and simulated UGX orders. They do not move money or tokens.</small></span><span className="test-tools-toggle" aria-hidden="true">+</span></summary>
          <div className="test-tools-content">
        <section className="use-cases" aria-labelledby="use-cases-title">
          <div className="use-cases-heading">
            <div><p className="section-kicker">PROPOSED PILOTS</p><h2 id="use-cases-title">Ways BODA could fit into everyday life</h2></div>
            <span className="pilot-badge"><span /> Not live yet</span>
          </div>
          <div className="use-case-grid">
            <article className="use-case-card">
              <div className="use-case-topline"><span className="use-case-icon momo-icon" aria-hidden="true">M</span><span className="use-case-number">01</span></div>
              <p className="use-case-partner">MTN MoMo · sandbox collection</p>
              <h3>Try a test payment request</h3>
              <p>This uses simulated EUR payments. A successful result adds preview-only demo credits; it never changes your Sepolia wallet or token balance.</p>
              <form className="momo-form" onSubmit={requestMomoPayment}>
                <label htmlFor="momo-scenario">Sandbox response</label>
                <select id="momo-scenario" onChange={(event) => setMomoScenario(event.target.value)} value={momoScenario}>
                  <option value="success">Successful</option><option value="pending">Pending</option><option value="rejected">Rejected</option><option value="failed">Failed</option>
                </select>
                <label htmlFor="momo-amount">Test amount (EUR)</label>
                <input id="momo-amount" max="1000" min="1" onChange={(event) => setMomoAmount(event.target.value)} required step="1" type="number" value={momoAmount} />
                <button className="button button-primary" disabled={!momoConfig?.configured || momoBusy} type="submit">Request sandbox payment</button>
              </form>
              <p className="momo-status" data-kind={momoError ? "error" : ""} role="status" aria-live="polite">{momoStatus}</p>
              <p className="momo-demo-balance">Preview demo balance: <strong>{momoDemoBalance.toLocaleString("en-US")} demo BODA</strong></p>
              <p className="momo-demo-note">Demo rate only. This off-chain balance is saved to your account in PostgreSQL and has no cash or token value.</p>
              {momoReference && <div className="momo-transaction"><p>Reference: <code>{momoReference}</code></p><button className="button button-outline" disabled={momoBusy} onClick={checkMomoStatus} type="button">Check payment status</button></div>}
              <span className="use-case-status">Sandbox only · not a BODA purchase</span>
            </article>
            <article className="use-case-card">
              <div className="use-case-topline"><span className="use-case-icon stabex-icon" aria-hidden="true">S</span><span className="use-case-number">02</span></div>
              <p className="use-case-partner">Stabex · possible merchant pilot</p>
              <h3>Use BODA or earn a purchase reward</h3>
              <p>Explore BODA checkout or a BODA reward at participating Stabex locations, with clear prices, fees, and redemption terms.</p>
              <span className="use-case-status">Requires a Stabex partnership</span>
            </article>
          </div>
          <p className="use-cases-footnote">This test uses MTN’s sandbox only. Live UGX-to-BODA conversion is not implemented; the Stabex idea is not an active service or confirmed partnership.</p>
        </section>

        <section className="order-preview" aria-labelledby="order-preview-title">
          <div className="order-preview-heading">
            <div><p className="section-kicker">LOCAL SANDBOX</p><h2 id="order-preview-title">Preview a UGX-to-BODA order</h2></div>
            <span className="pilot-badge"><span /> Simulated only</span>
          </div>
          <p className="order-preview-copy">Proposed quote: UGX {UGX_PER_BODA} per BODA. This creates a local preview order only. It does not use the MTN EUR sandbox request, charge money, or send tokens.</p>
          <p className="demo-inventory">This quote is a local simulation. It does not check or change your wallet balance.</p>
          <form className="order-form" onSubmit={createDemoOrder}>
            <label htmlFor="demo-order-amount">Purchase amount (UGX)</label>
            <input id="demo-order-amount" max={constants.MAX_ORDER_UGX} min={UGX_PER_BODA} onChange={(event) => setOrderAmount(event.target.value)} required step="1" type="number" value={orderAmount} />
            <div className="order-quote" aria-live="polite">
              <div><span>Estimated BODA</span><strong>{estimatedBoda.toLocaleString("en-US", { maximumFractionDigits: 3 })} BODA</strong></div>
              <div><span>MTN fee</span><strong>Not applied in this preview</strong></div>
              <small>In a future approved checkout, the provider fee would be shown separately and added to the total.</small>
            </div>
            <label htmlFor="demo-order-recipient">Receiving wallet address</label>
            <div className="recipient-input-row">
              <input autoComplete="off" id="demo-order-recipient" inputMode="text" onChange={(event) => setRecipientAddress(event.target.value)} placeholder="0x…" required type="text" value={recipientAddress} />
              <button className="button button-outline" onClick={useConnectedWallet} type="button">Use connected wallet</button>
            </div>
            <button className="button button-primary" disabled={orderBusy} type="submit">Create simulated order</button>
          </form>
          {currentOrder && <div className="order-simulation">
            <p className="order-simulation-title">Simulate order status</p>
            <p className="active-order-summary">{formatUgx(currentOrder.amountUgx)} → {currentOrder.bodaAmount.toLocaleString("en-US", { maximumFractionDigits: 3 })} BODA at UGX {currentOrder.ugxPerBoda}/BODA · {ORDER_STATUS_LABELS[currentOrder.status] || currentOrder.status}</p>
            <div className="order-status-controls">
              <label htmlFor="simulated-order-status">Next status</label>
              <select disabled={!allowedNextStatuses.length || orderBusy} id="simulated-order-status" onChange={(event) => setOrderStatusChoice(event.target.value)} value={orderStatusChoice}>
                {allowedNextStatuses.map((status) => <option key={status} value={status}>{ORDER_STATUS_LABELS[status]}</option>)}
              </select>
              <button className="button button-outline" disabled={!allowedNextStatuses.length || orderBusy} onClick={applyDemoStatus} type="button">Apply simulated status</button>
            </div>
            <p className="order-status-message" data-kind={orderError ? "error" : ""} role="status" aria-live="polite">{orderMessage}</p>
          </div>}
          {!currentOrder && orderMessage && <p className="order-status-message" data-kind={orderError ? "error" : ""} role="status" aria-live="polite">{orderMessage}</p>}
          <div className="order-history">
            <h3>Preview order history</h3>
            {ordersError && <p className="order-status-message" data-kind="error" role="status" aria-live="polite">{ordersError}</p>}
            <ul>{orders.length ? orders.map((order) => <li key={order.orderId}><span>{formatUgx(order.amountUgx)} · {order.bodaAmount.toLocaleString("en-US", { maximumFractionDigits: 3 })} BODA · {ORDER_STATUS_LABELS[order.status] || order.status}</span><code>{order.orderId.slice(0, 8)}</code></li>) : <li>No preview orders yet.</li>}</ul>
          </div>
          <p className="order-preview-disclaimer">Orders are saved to PostgreSQL and persist across restarts. Status changes are simulated, not MTN payment confirmations. Demo orders never affect the BODA balance shown above or transfer tokens.</p>
        </section>
          </div>
        </details>

        <section className="note" aria-label="About this preview">
          <span className="note-icon" aria-hidden="true">i</span>
          <p><strong>Sepolia preview.</strong> Every community uses the same BODA token. BODA shown here is a test token with no real-world value. Buying, selling, and swaps are not enabled in this preview.</p>
        </section>
      </main>
      <nav className="mobile-bottom-nav" aria-label="Main navigation">
        <a href="#wallet"><span aria-hidden="true">◉</span>Wallet</a>
        <a href="#test-tools" onClick={() => { const tools = document.getElementById("test-tools"); if (tools instanceof HTMLDetailsElement) tools.open = true; }}><span aria-hidden="true">⌁</span>Test tools</a>
        <Link href="/account"><span aria-hidden="true">♙</span>Account</Link>
      </nav>
      <footer className="site-footer"><span>© Boda Coin</span><span><Link href="/account#support">Support</Link> · Built for the Sepolia testnet</span></footer>
    </div>
  );
}
