const TOKEN_ADDRESS = "0x7082287C7C2191b2e92fB446D0363c9F2E32Ec9D";
const SEPOLIA_CHAIN_ID = "0xaa36a7";
const BALANCE_OF_SELECTOR = "70a08231";
const DECIMALS = 18;

const connectButton = document.querySelector("#connect-button");
const balanceButton = document.querySelector("#balance-button");
const balanceElement = document.querySelector("#balance");
const addressElement = document.querySelector("#wallet-address");
const statusElement = document.querySelector("#status");
const tenantSelect = document.querySelector("#tenant-select");
const tenantNameElement = document.querySelector("#tenant-name");
const tenantDescriptionElement = document.querySelector("#tenant-description");
const tenantTaglineElement = document.querySelector("#tenant-tagline");
const tenantMarkElement = document.querySelector("#tenant-mark");
const momoForm = document.querySelector("#momo-sandbox-form");
const momoRequestButton = document.querySelector("#momo-request-button");
const momoCheckButton = document.querySelector("#momo-check-button");
const momoStatusElement = document.querySelector("#momo-status");
const momoTransactionPanel = document.querySelector("#momo-transaction");
const momoReferenceElement = document.querySelector("#momo-reference");
const momoDemoBalanceElement = document.querySelector("#momo-demo-balance");
let currentMomoReference = null;
const demoOrderForm = document.querySelector("#demo-order-form");
const demoOrderAmountInput = document.querySelector("#demo-order-amount");
const demoBodaQuoteElement = document.querySelector("#demo-boda-quote");
const demoOrderRecipientInput = document.querySelector("#demo-order-recipient");
const useConnectedWalletButton = document.querySelector("#use-connected-wallet");
const orderSimulationPanel = document.querySelector("#order-simulation");
const activeOrderSummary = document.querySelector("#active-order-summary");
const simulatedOrderStatusSelect = document.querySelector("#simulated-order-status");
const applyOrderStatusButton = document.querySelector("#apply-order-status");
const orderStatusMessage = document.querySelector("#order-status-message");
const demoOrderHistory = document.querySelector("#demo-order-history");
const demoInventoryElement = document.querySelector("#demo-inventory");
let currentDemoOrder = null;

const ORDER_STATUS_LABELS = {
  QUOTE_CREATED: "Quote created",
  PENDING: "Payment pending (simulated)",
  SUCCESSFUL: "Successful (simulated)",
  DELIVERY_PENDING: "Delivery pending (simulated)",
  FULFILLED: "Fulfilled (simulated)",
  FAILED: "Failed (simulated)",
  REFUNDED: "Refunded (simulated)",
};

const ORDER_STATUS_TRANSITIONS = {
  QUOTE_CREATED: ["PENDING", "SUCCESSFUL", "FAILED"],
  PENDING: ["SUCCESSFUL", "FAILED"],
  SUCCESSFUL: ["DELIVERY_PENDING", "REFUNDED"],
  DELIVERY_PENDING: ["FULFILLED", "REFUNDED"],
  FULFILLED: [],
  FAILED: [],
  REFUNDED: [],
};

function setupTenantPages() {
  const tenants = window.BODA_TENANTS || {};
  const ids = Object.keys(tenants);
  const requestedId = new URLSearchParams(window.location.search).get("tenant");
  const activeId = tenants[requestedId] ? requestedId : (tenants[ids[0]] ? ids[0] : null);

  for (const id of ids) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = tenants[id].name;
    tenantSelect.append(option);
  }

  if (!activeId) {
    tenantSelect.disabled = true;
    return;
  }

  function selectTenant(id, updateAddress = false) {
    const tenant = tenants[id];
    if (!tenant) return;
    tenantSelect.value = id;
    tenantNameElement.textContent = tenant.name;
    tenantDescriptionElement.textContent = tenant.description;
    tenantTaglineElement.textContent = tenant.tagline;
    tenantMarkElement.textContent = tenant.mark;
    tenantMarkElement.style.setProperty("--tenant-accent", tenant.accent);
    document.title = `${tenant.name} · Boda Coin · Sepolia`;

    if (updateAddress) {
      const url = new URL(window.location.href);
      url.searchParams.set("tenant", id);
      window.history.replaceState({}, "", url);
    }
  }

  selectTenant(activeId);
  tenantSelect.addEventListener("change", () => selectTenant(tenantSelect.value, true));
}

function setStatus(message, kind = "") {
  statusElement.textContent = message;
  statusElement.dataset.kind = kind;
}

function setMomoStatus(message, kind = "") {
  momoStatusElement.textContent = message;
  momoStatusElement.dataset.kind = kind;
}

async function getApiError(response) {
  try {
    const body = await response.json();
    return body.error || "The sandbox request failed.";
  } catch {
    return "The sandbox request failed.";
  }
}

async function loadMomoConfiguration() {
  try {
    const response = await fetch("/api/momo/config", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load sandbox settings.");
    const config = await response.json();
    if (config.environment !== "sandbox" || config.realMoney || config.creditsOnchainBoda) {
      throw new Error("The MoMo preview is not in sandbox-only mode.");
    }
    momoRequestButton.disabled = !config.configured;
    setMomoStatus(config.configured
      ? `Sandbox ready. Test credits use a demo rate of ${config.demoBodaPerEur} BODA per EUR.`
      : "Add the MTN sandbox credentials to .env.momo and restart the preview to enable the test.",
      config.configured ? "success" : "");
    await refreshMomoDemoBalance();
  } catch (error) {
    momoRequestButton.disabled = true;
    setMomoStatus(error?.message || "Could not check MTN sandbox configuration.", "error");
  }
}

async function refreshMomoDemoBalance() {
  try {
    const response = await fetch("/api/momo/demo-balance", { cache: "no-store" });
    if (!response.ok) return;
    const result = await response.json();
    momoDemoBalanceElement.textContent = `${Number(result.demoBodaBalance).toLocaleString("en-US")} demo BODA`;
  } catch {
    // Keep the last displayed preview balance if the local API is unavailable.
  }
}

async function requestMomoSandboxPayment(event) {
  event.preventDefault();
  momoRequestButton.disabled = true;
  momoCheckButton.disabled = true;
  momoTransactionPanel.hidden = true;
  setMomoStatus("Submitting a sandbox-only payment request…");
  try {
    const formData = new FormData(momoForm);
    const response = await fetch("/api/momo/request-to-pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario: formData.get("scenario"), amount: Number(formData.get("amount")) }),
    });
    if (!response.ok) throw new Error(await getApiError(response));
    const result = await response.json();
    currentMomoReference = result.referenceId;
    momoReferenceElement.textContent = result.referenceId;
    momoTransactionPanel.hidden = false;
    momoCheckButton.disabled = false;
    setMomoStatus("MTN accepted the sandbox request. Click ‘Check payment status’ below to see whether it succeeds or fails. No BODA is issued.");
  } catch (error) {
    setMomoStatus(error?.message || "Could not submit the sandbox request.", "error");
  } finally {
    // Keep the request result visible; reloading config here overwrote both
    // the success prompt and any useful error returned by the API.
    momoRequestButton.disabled = false;
  }
}

async function checkMomoSandboxStatus() {
  if (!currentMomoReference) return;
  momoCheckButton.disabled = true;
  setMomoStatus("Checking the MTN sandbox status…");
  try {
    const response = await fetch(`/api/momo/status/${encodeURIComponent(currentMomoReference)}`, { cache: "no-store" });
    if (!response.ok) throw new Error(await getApiError(response));
    const result = await response.json();
    const status = result.status;
    if (status === "SUCCESSFUL") {
      setMomoStatus(`Sandbox payment successful. ${result.demoBodaCredited.toLocaleString("en-US")} demo BODA credited at ${result.demoBodaPerEur} per EUR. This is off-chain preview credit only.`, "success");
    } else if (status === "FAILED") {
      setMomoStatus("Sandbox payment failed. No demo BODA was credited.", "error");
    } else {
      setMomoStatus("Sandbox payment is still pending. No demo BODA has been credited yet.");
    }
    await refreshMomoDemoBalance();
  } catch (error) {
    setMomoStatus(error?.message || "Could not read the sandbox status.", "error");
  } finally {
    momoCheckButton.disabled = false;
  }
}

function formatUgx(amount) {
  return `UGX ${Number(amount).toLocaleString("en-UG")}`;
}

function updateDemoBodaQuote() {
  const amount = Number(demoOrderAmountInput.value);
  const boda = Number.isFinite(amount) && amount > 0 ? amount / 125 : 0;
  demoBodaQuoteElement.textContent = `${boda.toLocaleString("en-US", { maximumFractionDigits: 3 })} BODA`;
}

function updateActiveOrder(order) {
  currentDemoOrder = order;
  orderSimulationPanel.hidden = !order;
  if (!order) return;
  activeOrderSummary.textContent = `${formatUgx(order.amountUgx)} → ${order.bodaAmount.toLocaleString("en-US", { maximumFractionDigits: 3 })} BODA at UGX ${order.ugxPerBoda}/BODA · ${ORDER_STATUS_LABELS[order.status] || order.status}`;
  const transitions = ORDER_STATUS_TRANSITIONS[order.status] || [];
  simulatedOrderStatusSelect.replaceChildren();
  for (const status of transitions) {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = ORDER_STATUS_LABELS[status];
    simulatedOrderStatusSelect.append(option);
  }
  applyOrderStatusButton.disabled = transitions.length === 0;
  simulatedOrderStatusSelect.disabled = transitions.length === 0;
  if (!transitions.length) orderStatusMessage.textContent = "This simulated order is in a final state.";
}

async function loadDemoOrderHistory() {
  try {
    const response = await fetch("/api/demo-orders", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load preview order history.");
    const result = await response.json();
    demoOrderHistory.replaceChildren();
    if (!result.orders.length) {
      const item = document.createElement("li");
      item.textContent = "No preview orders yet.";
      demoOrderHistory.append(item);
      return;
    }
    for (const order of result.orders) {
      const item = document.createElement("li");
      const details = document.createElement("span");
      details.textContent = `${formatUgx(order.amountUgx)} · ${order.bodaAmount.toLocaleString("en-US", { maximumFractionDigits: 3 })} BODA · ${ORDER_STATUS_LABELS[order.status] || order.status}`;
      const id = document.createElement("code");
      id.textContent = order.orderId.slice(0, 8);
      item.append(details, id);
      demoOrderHistory.append(item);
    }
  } catch {
    demoOrderHistory.textContent = "Preview order history is unavailable.";
  }
}

async function loadDemoTreasuryInventory() {
  try {
    const response = await fetch("/api/demo-inventory", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load demo inventory.");
    const inventory = await response.json();
    demoInventoryElement.textContent = `Demo inventory — ${inventory.availableBoda.toLocaleString("en-US")} available · ${inventory.reservedBoda.toLocaleString("en-US")} reserved · ${inventory.fulfilledBoda.toLocaleString("en-US")} simulated fulfilled`;
  } catch {
    demoInventoryElement.textContent = "Demo treasury inventory unavailable.";
  }
}

async function createDemoOrder(event) {
  event.preventDefault();
  const submitButton = document.querySelector("#create-demo-order");
  submitButton.disabled = true;
  orderStatusMessage.dataset.kind = "";
  orderStatusMessage.textContent = "Creating simulated order…";
  try {
    const response = await fetch("/api/demo-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amountUgx: Number(demoOrderAmountInput.value),
        recipientAddress: demoOrderRecipientInput.value.trim(),
      }),
    });
    if (!response.ok) throw new Error(await getApiError(response));
    const order = await response.json();
    updateActiveOrder(order);
    orderStatusMessage.textContent = `Created demo order ${order.orderId}. No payment was requested.`;
    await loadDemoOrderHistory();
  } catch (error) {
    orderStatusMessage.textContent = error?.message || "Could not create the simulated order.";
    orderStatusMessage.dataset.kind = "error";
  } finally {
    submitButton.disabled = false;
  }
}

async function applySimulatedOrderStatus() {
  if (!currentDemoOrder) return;
  applyOrderStatusButton.disabled = true;
  orderStatusMessage.dataset.kind = "";
  orderStatusMessage.textContent = "Updating simulated order…";
  try {
    const response = await fetch(`/api/demo-orders/${encodeURIComponent(currentDemoOrder.orderId)}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: simulatedOrderStatusSelect.value }),
    });
    if (!response.ok) throw new Error(await getApiError(response));
    const order = await response.json();
    updateActiveOrder(order);
    orderStatusMessage.textContent = `${ORDER_STATUS_LABELS[order.status] || order.status}. This is a simulated state only; no money or tokens moved.`;
    await loadDemoOrderHistory();
    await loadDemoTreasuryInventory();
  } catch (error) {
    orderStatusMessage.textContent = error?.message || "Could not update the simulated order.";
    orderStatusMessage.dataset.kind = "error";
  } finally {
    applyOrderStatusButton.disabled = (ORDER_STATUS_TRANSITIONS[currentDemoOrder?.status] || []).length === 0;
  }
}

async function useConnectedWalletAsRecipient() {
  if (!window.ethereum) {
    orderStatusMessage.textContent = "MetaMask was not detected. Connect a wallet or enter a recipient address.";
    orderStatusMessage.dataset.kind = "error";
    return;
  }
  try {
    const chainId = await window.ethereum.request({ method: "eth_chainId" });
    if (chainId.toLowerCase() !== SEPOLIA_CHAIN_ID) {
      orderStatusMessage.textContent = "Switch MetaMask to Sepolia before using its address as the BODA recipient.";
      orderStatusMessage.dataset.kind = "error";
      return;
    }
    const accounts = await window.ethereum.request({ method: "eth_accounts" });
    if (!accounts.length) {
      orderStatusMessage.textContent = "Connect MetaMask first, then use this button to fill the recipient.";
      orderStatusMessage.dataset.kind = "error";
      return;
    }
    demoOrderRecipientInput.value = accounts[0];
    orderStatusMessage.dataset.kind = "";
    orderStatusMessage.textContent = "Receiving wallet filled from the connected MetaMask account.";
  } catch (error) {
    orderStatusMessage.textContent = error?.message || "Could not read the connected wallet.";
    orderStatusMessage.dataset.kind = "error";
  }
}

function shortAddress(address) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function formatUnits(rawValue, decimals) {
  const value = BigInt(rawValue);
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const fraction = (value % base).toString().padStart(decimals, "0").slice(0, 4).replace(/0+$/, "");
  const wholeText = whole.toLocaleString("en-US");
  return fraction ? `${wholeText}.${fraction}` : wholeText;
}

async function readBalance(account) {
  const encodedAddress = account.toLowerCase().replace(/^0x/, "").padStart(64, "0");
  const result = await window.ethereum.request({
    method: "eth_call",
    params: [{ to: TOKEN_ADDRESS, data: `0x${BALANCE_OF_SELECTOR}${encodedAddress}` }, "latest"],
  });
  balanceElement.replaceChildren(document.createTextNode(formatUnits(result, DECIMALS) + " "));
  const symbol = document.createElement("span");
  symbol.textContent = "BODA";
  balanceElement.append(symbol);
  addressElement.textContent = account;
  addressElement.title = account;
}

function showDisconnected(message = "Connect MetaMask to view your balance") {
  balanceElement.replaceChildren(document.createTextNode("— "));
  const symbol = document.createElement("span");
  symbol.textContent = "BODA";
  balanceElement.append(symbol);
  addressElement.textContent = message;
  addressElement.removeAttribute("title");
  connectButton.textContent = "Connect wallet";
  balanceButton.textContent = "Connect wallet";
}

async function updateConnectedAccount(account, { requestConnection = false } = {}) {
  if (!account && !requestConnection) {
    showDisconnected();
    setStatus("Your balance is read from the Sepolia blockchain. This site cannot move your tokens.");
    return;
  }

  const chainId = await window.ethereum.request({ method: "eth_chainId" });
  if (chainId.toLowerCase() !== SEPOLIA_CHAIN_ID) {
    showDisconnected("Switch MetaMask to Sepolia to continue");
    setStatus("This preview reads BODA on Sepolia. Switch your wallet network to Sepolia and connect again.", "error");
    return;
  }

  const accounts = requestConnection
    ? await window.ethereum.request({ method: "eth_requestAccounts" })
    : [account];
  const selectedAccount = accounts[0];
  if (!selectedAccount) {
    showDisconnected();
    return;
  }

  connectButton.textContent = shortAddress(selectedAccount);
  balanceButton.textContent = "Refresh balance";
  setStatus("Reading your BODA balance from the Sepolia network…");
  await readBalance(selectedAccount);
  setStatus("Balance updated from Sepolia. This connection is read only; no transaction was requested.", "success");
}

async function connectWallet() {
  if (!window.ethereum) {
    setStatus("MetaMask was not detected. Open this page in a browser with the MetaMask extension installed.", "error");
    return;
  }

  connectButton.disabled = true;
  balanceButton.disabled = true;
  try {
    const chainId = await window.ethereum.request({ method: "eth_chainId" });
    if (chainId.toLowerCase() !== SEPOLIA_CHAIN_ID) {
      showDisconnected("Switch MetaMask to Sepolia to continue");
      setStatus("In MetaMask, select Sepolia, then press Connect wallet again.", "error");
      return;
    }
    await updateConnectedAccount(null, { requestConnection: true });
  } catch (error) {
    if (error?.code === 4001) {
      setStatus("Wallet connection was cancelled. Connect when you are ready to view your balance.", "error");
    } else {
      setStatus(error?.message || "Could not read the wallet. Check your MetaMask connection and try again.", "error");
    }
  } finally {
    connectButton.disabled = false;
    balanceButton.disabled = false;
  }
}

connectButton.addEventListener("click", connectWallet);
balanceButton.addEventListener("click", connectWallet);
setupTenantPages();
momoForm.addEventListener("submit", requestMomoSandboxPayment);
momoCheckButton.addEventListener("click", checkMomoSandboxStatus);
demoOrderForm.addEventListener("submit", createDemoOrder);
demoOrderAmountInput.addEventListener("input", updateDemoBodaQuote);
useConnectedWalletButton.addEventListener("click", useConnectedWalletAsRecipient);
applyOrderStatusButton.addEventListener("click", applySimulatedOrderStatus);
loadDemoOrderHistory();
loadDemoTreasuryInventory();
loadMomoConfiguration();

if (window.ethereum) {
  window.ethereum.on("accountsChanged", (accounts) => {
    if (!accounts.length) {
      showDisconnected("Wallet disconnected");
      setStatus("Connect MetaMask to view your BODA balance.");
      return;
    }
    updateConnectedAccount(accounts[0]).catch((error) => setStatus(error?.message || "Could not update the balance.", "error"));
  });
  window.ethereum.on("chainChanged", () => window.location.reload());
  window.ethereum.request({ method: "eth_accounts" })
    .then((accounts) => accounts[0] && updateConnectedAccount(accounts[0]))
    .catch(() => {});
} else {
  setStatus("Install or enable MetaMask in your browser, then reload this page to connect.");
}
