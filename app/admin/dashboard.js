"use client";

import { useEffect, useState } from "react";

const TOKEN_ADDRESS = "0x7082287C7C2191b2e92fB446D0363c9F2E32Ec9D";
const sections = ["Overview", "Customers", "Orders", "Payments", "Treasury", "Operations"];
const orderStatuses = {
  QUOTE_CREATED: "Quote created",
  PENDING: "Payment pending · simulated",
  SUCCESSFUL: "Paid · simulated",
  DELIVERY_PENDING: "Delivery pending · simulated",
  FULFILLED: "Fulfilled · simulated",
  FAILED: "Failed · simulated",
  REFUNDED: "Refunded · simulated",
};

function formatUgx(value) {
  return `UGX ${Number(value || 0).toLocaleString("en-UG")}`;
}

function shortAddress(value) {
  return value ? `${value.slice(0, 8)}…${value.slice(-6)}` : "—";
}

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-UG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

async function getJson(path) {
  const response = await fetch(path, { cache: "no-store" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
  return body;
}

function Status({ value }) {
  const kind = value === "FULFILLED" ? "complete" : value === "FAILED" || value === "REFUNDED" ? "muted" : "waiting";
  return <span className={`admin-status ${kind}`}>{orderStatuses[value] || value || "Unknown"}</span>;
}

function OrderTable({ orders, limit }) {
  const rows = typeof limit === "number" ? orders.slice(0, limit) : orders;
  if (!rows.length) return <div className="admin-empty">No saved demo orders yet.</div>;
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead><tr><th>Order</th><th>Account</th><th>Receiving wallet</th><th>Amount</th><th>Quoted BODA</th><th>Status</th><th>Created</th></tr></thead>
        <tbody>{rows.map((order) => <tr key={order.orderId}>
          <td><code>#{order.orderId.slice(0, 8)}</code></td>
          <td><code>{shortAddress(order.userId)}</code></td>
          <td><a className="admin-wallet" href={`https://sepolia.etherscan.io/address/${order.recipientAddress}`} target="_blank" rel="noreferrer">{shortAddress(order.recipientAddress)}</a></td>
          <td>{formatUgx(order.amountUgx)}</td>
          <td>{Number(order.bodaAmount).toLocaleString("en-US", { maximumFractionDigits: 3 })}</td>
          <td><Status value={order.status} /></td>
          <td>{formatDate(order.createdAt)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  );
}

function PaymentTable({ payments }) {
  if (!payments.length) return <div className="admin-empty">No saved MoMo sandbox payment requests yet.</div>;
  return <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Reference</th><th>Account</th><th>Amount</th><th>Status</th><th>Demo BODA credit</th><th>Created</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.referenceId}><td><code>#{payment.referenceId.slice(0, 8)}</code></td><td><code>{shortAddress(payment.userId)}</code></td><td>{payment.amount} {payment.currency}</td><td><span className={`admin-status ${payment.status === "SUCCESSFUL" ? "complete" : payment.status === "FAILED" ? "muted" : "waiting"}`}>{payment.status} · sandbox</span></td><td>{Number(payment.creditedDemoBoda).toLocaleString("en-US")}</td><td>{formatDate(payment.createdAt)}</td></tr>)}</tbody></table></div>;
}

function Metric({ label, value, detail, icon }) {
  return <article className="admin-metric"><span className="admin-metric-icon">{icon}</span><p>{label}</p><strong>{value}</strong><small>{detail}</small></article>;
}

export default function AdminDashboard() {
  const [section, setSection] = useState("Overview");
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [inventory, setInventory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const result = await getJson("/api/admin/overview");
      setOrders(result.orders || []);
      setCustomers(result.customers || []);
      setPayments(result.momoPayments || []);
      setInventory(result.inventory || null);
    } catch (reason) {
      setError(reason?.message || "Could not load demo orders.");
    }
    setLoading(false);
  }

  useEffect(() => { refresh(); }, []);

  const filteredCustomers = customers.filter((customer) => customer.userId?.toLowerCase().includes(query.toLowerCase()));
  const quotedTotal = orders.reduce((sum, order) => sum + (Number(order.amountUgx) || 0), 0);
  const needsAttention = orders.filter((order) => ["QUOTE_CREATED", "PENDING", "SUCCESSFUL", "DELIVERY_PENDING"].includes(order.status)).length;

  return (
    <div className="admin-app">
      <aside className="admin-sidebar">
        <a href="/" className="admin-brand"><span className="brand-mark">B</span><span>BODA <small>CONTROL ROOM</small></span></a>
        <p className="admin-nav-label">WORKSPACE</p>
        <nav className="admin-nav" aria-label="Admin sections">
          {sections.map((item, index) => <button key={item} className={section === item ? "active" : ""} onClick={() => { setSection(item); setQuery(""); }} type="button"><span className="admin-nav-icon">{["◫", "♙", "↔", "＄", "◉", "⚙"][index]}</span>{item}{item === "Orders" && orders.length > 0 && <em>{orders.length}</em>}{item === "Payments" && payments.length > 0 && <em>{payments.length}</em>}</button>)}
        </nav>
        <div className="admin-sidebar-bottom"><span className="admin-sidebar-dot" />Sepolia test environment<a href="/">← Back to public preview</a></div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar"><div><span className="admin-breadcrumb">Boda Coin <span>/</span> {section}</span><p>Business management</p></div><div className="admin-top-actions"><span className="admin-env-pill">TEST MODE</span><button className="admin-refresh" type="button" onClick={refresh} disabled={loading}>{loading ? "Refreshing…" : "↻ Refresh data"}</button></div></header>
        <div className="admin-content">
          <div className="admin-title-row"><div><p className="admin-eyebrow">BODA BUSINESS</p><h1>{section === "Overview" ? "Good day, operator" : section}</h1><p className="admin-subtitle">{section === "Overview" ? "A clear view of saved test activity and the work needed before launch." : section === "Customers" ? "Privy accounts that have accessed the app, including accounts with no orders." : section === "Orders" ? "Saved demo order records, isolated by account for customer views." : section === "Payments" ? "MTN sandbox activity and simulated BODA credits." : section === "Treasury" ? "Illustrative inventory and the Sepolia token reference." : "Operational controls and launch readiness for a first customer."}</p></div><div className="admin-date">SEPOLIA · PRIVATE PREVIEW</div></div>

          <div className="admin-warning"><span>!</span><div><strong>Preview data only</strong><p>Payments, users, balances and token delivery shown here are simulated or inferred from demo orders. No real customer money has been collected.</p></div></div>
          {error && <div className="admin-error" role="alert">{error} <button type="button" onClick={refresh}>Try again</button></div>}

          {section === "Overview" && <>
            <div className="admin-metrics-grid">
              <Metric label="Registered accounts" value={customers.length.toLocaleString()} detail="Privy IDs; no email or phone stored" icon="♙" />
              <Metric label="Demo orders" value={orders.length.toLocaleString()} detail="Saved in PostgreSQL" icon="↔" />
              <Metric label="Quoted amount" value={formatUgx(quotedTotal)} detail="Not collected revenue" icon="◉" />
              <Metric label="Open demo steps" value={needsAttention.toLocaleString()} detail="May need simulated follow-up" icon="⌁" />
            </div>
            <div className="admin-two-column">
              <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">LATEST ACTIVITY</p><h2>Recent demo orders</h2></div><button className="admin-link-button" onClick={() => setSection("Orders")} type="button">View all →</button></div><OrderTable orders={orders} limit={5} /></section>
              <section className="admin-panel readiness-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">LAUNCH READINESS</p><h2>What needs attention</h2></div><span className="readiness-count">5</span></div><ul className="readiness-list"><li><i className="not-ready">!</i><span><strong>Production payment approval</strong><small>Confirm MTN onboarding for this business use</small></span></li><li><i className="not-ready">!</i><span><strong>Database operations</strong><small>Set per-environment credentials, backups, and retention</small></span></li><li><i className="not-ready">!</i><span><strong>Customer accounts & access</strong><small>Add roles, privacy controls and support tools</small></span></li><li><i className="not-ready">!</i><span><strong>Payment reconciliation</strong><small>Verify callbacks, retries, refunds and delivery</small></span></li><li><i className="not-ready">!</i><span><strong>Legal and operational sign-off</strong><small>Review Uganda requirements before taking funds</small></span></li></ul><button className="admin-button-secondary" type="button" onClick={() => setSection("Operations")}>Open launch checklist</button></section>
            </div>
          </>}

          {section === "Customers" && <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">ACCOUNT DIRECTORY</p><h2>{customers.length} registered account{customers.length === 1 ? "" : "s"}</h2></div><input className="admin-search" aria-label="Search account ID" placeholder="Search Privy account ID…" value={query} onChange={(event) => setQuery(event.target.value)} /></div><p className="admin-table-note">Accounts are added when a signed-in user reaches the API. Only the Privy ID and timestamps are stored; this page does not retrieve email or phone details.</p><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Privy account ID</th><th>Recipient wallets</th><th>Demo orders</th><th>Quoted volume</th><th>Last seen</th></tr></thead><tbody>{filteredCustomers.map((customer) => <tr key={customer.userId}><td><code>{customer.userId}</code></td><td>{customer.walletCount}</td><td>{customer.orderCount}</td><td>{formatUgx(customer.quotedUgx)}</td><td>{formatDate(customer.lastSeenAt)}</td></tr>)}</tbody></table>{!filteredCustomers.length && <div className="admin-empty">{loading ? "Loading saved records…" : "No matching account records."}</div>}</div></section>}

          {section === "Orders" && <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">ORDER LEDGER</p><h2>{orders.length} demo {orders.length === 1 ? "order" : "orders"}</h2></div><button className="admin-refresh" type="button" onClick={refresh} disabled={loading}>{loading ? "Refreshing…" : "↻ Refresh"}</button></div><p className="admin-table-note">These records persist in PostgreSQL, but remain simulated orders. They do not represent confirmed payments or blockchain transactions.</p><OrderTable orders={orders} /></section>}

          {section === "Payments" && <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">MTN SANDBOX LEDGER</p><h2>Saved payment requests</h2></div><button className="admin-refresh" type="button" onClick={refresh} disabled={loading}>{loading ? "Refreshing…" : "↻ Refresh"}</button></div><p className="admin-table-note">These are MTN sandbox references and simulated BODA credits. They are not real money, production collections, or on-chain transfers.</p><PaymentTable payments={payments} /></section>}

          {section === "Treasury" && <>
            <div className="admin-warning"><span>i</span><div><strong>Inventory is illustrative</strong><p>The numbers below come from the local demo service and have not been checked against the Sepolia contract or a production treasury wallet.</p></div></div>
              <div className="admin-metrics-grid treasury-metrics"><Metric label="Available simulated stock" value={Number(inventory?.availableBoda || 0).toLocaleString()} detail="Illustrative only; not a customer's balance" icon="◉" /><Metric label="Reserved simulated stock" value={Number(inventory?.reservedBoda || 0).toLocaleString()} detail="For simulated deliveries" icon="⌁" /><Metric label="Simulated fulfilled" value={Number(inventory?.fulfilledBoda || 0).toLocaleString()} detail="Not on-chain transfers" icon="✓" /><Metric label="On-chain check" value="Not connected" detail="No treasury balance query" icon="◎" /></div>
            <section className="admin-panel contract-panel"><div><p className="admin-eyebrow">TESTNET CONTRACT</p><h2>Boda Coin · Sepolia</h2><p>This contract is a test deployment. It is not the production token contract.</p></div><code>{TOKEN_ADDRESS}</code><a className="admin-link-button" href={`https://sepolia.etherscan.io/token/${TOKEN_ADDRESS}`} target="_blank" rel="noreferrer">Open Sepolia explorer ↗</a></section>
          </>}

          {section === "Operations" && <div className="operations-grid"><section className="admin-panel"><p className="admin-eyebrow">MONEY MOVEMENT</p><h2>Payments & reconciliation</h2><ul className="operation-list"><li><span>MTN sandbox</span><strong className="op-demo">Sandbox only</strong></li><li><span>MTN production account</span><strong className="op-missing">Not configured</strong></li><li><span>Verified payment callbacks</span><strong className="op-missing">Not implemented</strong></li><li><span>Refund and dispute workflow</span><strong className="op-missing">Not implemented</strong></li><li><span>Daily payment reconciliation</span><strong className="op-missing">Not implemented</strong></li></ul></section><section className="admin-panel"><p className="admin-eyebrow">PEOPLE & RECORDS</p><h2>Customer operations</h2><ul className="operation-list"><li><span>Account sign-in</span><strong className="op-demo">Privy enabled</strong></li><li><span>Persistent preview ledger</span><strong className="op-demo">Neon PostgreSQL</strong></li><li><span>Role-based admin controls</span><strong className="op-demo">Admin ID allowlist</strong></li><li><span>Customer support case log</span><strong className="op-missing">Not implemented</strong></li><li><span>Privacy and data-retention policy</span><strong className="op-missing">Needs definition</strong></li><li><span>Admin audit log</span><strong className="op-missing">Not implemented</strong></li></ul></section><section className="admin-panel"><p className="admin-eyebrow">TOKEN OPERATIONS</p><h2>Treasury & security</h2><ul className="operation-list"><li><span>Sepolia wallet view</span><strong className="op-demo">Read-only preview</strong></li><li><span>Production treasury signer</span><strong className="op-missing">Not configured</strong></li><li><span>On-chain delivery monitor</span><strong className="op-missing">Not implemented</strong></li><li><span>Independent contract review</span><strong className="op-missing">Not completed</strong></li><li><span>Incident and recovery plan</span><strong className="op-missing">Needs definition</strong></li></ul></section><section className="admin-panel"><p className="admin-eyebrow">BUSINESS CONTROLS</p><h2>Policies & reporting</h2><ul className="operation-list"><li><span>Uganda legal/payment approval</span><strong className="op-missing">Needs review</strong></li><li><span>Price, fees and refund terms</span><strong className="op-missing">Needs definition</strong></li><li><span>Customer-facing support contact</span><strong className="op-missing">Not configured</strong></li><li><span>Monitoring and alerting</span><strong className="op-missing">Not configured</strong></li><li><span>Daily operations report</span><strong className="op-missing">Not implemented</strong></li></ul></section></div>}

          <footer className="admin-footer"><span>Preview dashboard · sandbox activity · records saved in PostgreSQL</span><span>{loading ? "Syncing saved data…" : "Preview API connected"}</span></footer>
        </div>
      </main>
    </div>
  );
}
