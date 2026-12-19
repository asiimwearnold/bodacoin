"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import constants from "../../lib/constants.json";

export default function AccountPanel() {
  const router = useRouter();
  const { ready, authenticated, user, logout, linkEmail, linkPhone, linkWallet } = usePrivy();
  const { wallets } = useWallets();
  const [copied, setCopied] = useState(false);
  const [supportCases, setSupportCases] = useState([]);
  const [supportSubject, setSupportSubject] = useState("");
  const [supportCategory, setSupportCategory] = useState("general");
  const [supportMessage, setSupportMessage] = useState("");
  const [supportBusy, setSupportBusy] = useState(false);
  const [supportFeedback, setSupportFeedback] = useState("");
  const [supportError, setSupportError] = useState(false);
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;

  useEffect(() => {
    if (ready && !authenticated) router.replace("/login");
  }, [ready, authenticated, router]);

  useEffect(() => {
    if (!ready || !authenticated) return undefined;
    let cancelled = false;
    async function loadCases() {
      try {
        const response = await fetch("/api/support/cases", { cache: "no-store" });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) return;
        if (!cancelled) setSupportCases(body.cases || []);
      } catch {
        // Keep the support form available even when case history cannot load.
      }
    }
    loadCases();
    return () => { cancelled = true; };
  }, [ready, authenticated]);

  if (!ready || !authenticated || !user) return <main className="account-gate-page"><p>Loading account…</p></main>;

  const email = user.email?.address;
  const phone = user.phone?.number;

  async function copyAccountId() {
    try {
      await navigator.clipboard.writeText(user.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  async function submitSupportCase(event) {
    event.preventDefault();
    setSupportBusy(true);
    setSupportError(false);
    setSupportFeedback("Sending your support request…");
    try {
      const response = await fetch("/api/support/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: supportSubject, category: supportCategory, message: supportMessage }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Could not create the support case.");
      setSupportCases((current) => [body, ...current]);
      setSupportSubject("");
      setSupportCategory("general");
      setSupportMessage("");
      setSupportFeedback(`Support case #${body.caseId.slice(0, 8)} created.`);
    } catch (error) {
      setSupportError(true);
      setSupportFeedback(error?.message || "Could not create the support case.");
    } finally {
      setSupportBusy(false);
    }
  }

  return (
    <main className="account-page">
      <header className="account-page-header"><Link href="/" className="account-back">← Boda home</Link><button className="button button-outline" type="button" onClick={async () => { await logout(); router.replace("/login"); }}>Sign out</button></header>
      <section className="account-profile-card">
        <p className="section-kicker">YOUR ACCOUNT</p>
        <h1>Account and wallets</h1>
        <p>Sign-in methods identify your account. Wallets hold assets on their respective blockchains; Boda does not hold your recovery phrase.</p>
        <div className="account-detail"><span>Account ID</span><code>{user.id}</code><button type="button" onClick={copyAccountId}>{copied ? "Copied" : "Copy"}</button></div>
        <div className="account-contact-grid">
          <div><span>Email</span><strong>{email || "Not linked"}</strong>{!email && <button type="button" onClick={() => linkEmail()}>Link email</button>}</div>
          <div><span>Phone</span><strong>{phone || "Not linked"}</strong>{!phone && <button type="button" onClick={() => linkPhone()}>Link phone</button>}</div>
        </div>
      </section>
      <section className="account-profile-card account-wallet-card">
        <div className="account-wallet-heading"><div><p className="section-kicker">ETHEREUM WALLETS</p><h2>Wallets linked to your account</h2></div><button className="button button-outline" type="button" onClick={() => linkWallet({ walletChainType: "ethereum-only" })}>Connect wallet</button></div>
        <p>Your wallet can hold BODA and other Ethereum-compatible tokens. This prototype currently reads only the BODA Sepolia balance.</p>
        {wallets.length ? <ul>{wallets.map((wallet) => <li key={wallet.address}><span>{wallet.walletClientType === "privy" ? "Boda embedded wallet" : wallet.walletClientType || "Connected wallet"}</span><code>{wallet.address}</code><em>Sepolia preview</em></li>)}</ul> : <div className="account-wallet-empty">No wallet is linked yet. Connect MetaMask or another Ethereum wallet, or create an embedded wallet through account settings.</div>}
      </section>
      <section className="account-profile-card" id="support">
        <p className="section-kicker">SUPPORT</p>
        <h2>Contact support</h2>
        <p>Open a support case here and track its status. {supportEmail ? <>Prefer email? <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.</> : "Support contact email is not configured yet."}</p>
        <form className="support-form" onSubmit={submitSupportCase}>
          <label htmlFor="support-subject">Subject</label>
          <input id="support-subject" maxLength={120} minLength={3} onChange={(event) => setSupportSubject(event.target.value)} placeholder="Short summary of the issue" required type="text" value={supportSubject} />
          <label htmlFor="support-category">Category</label>
          <select id="support-category" onChange={(event) => setSupportCategory(event.target.value)} value={supportCategory}>
            {constants.SUPPORT_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          <label htmlFor="support-message">Message</label>
          <textarea id="support-message" maxLength={2000} minLength={10} onChange={(event) => setSupportMessage(event.target.value)} placeholder="Describe what happened, including your wallet address if relevant." required rows={4} value={supportMessage} />
          <button className="button button-primary" disabled={supportBusy} type="submit">{supportBusy ? "Sending…" : "Send support request"}</button>
        </form>
        {supportFeedback && <p className="support-feedback" data-kind={supportError ? "error" : ""} role={supportError ? "alert" : "status"}>{supportFeedback}</p>}
        <h3>Your support cases</h3>
        {supportCases.length ? (
          <ul className="support-case-list">
            {supportCases.map((item) => (
              <li key={item.caseId}>
                <div>
                  <strong>{item.subject}</strong>
                  <span className={`support-status ${item.status === "RESOLVED" ? "resolved" : ""}`}>{item.status.replace("_", " ")}</span>
                </div>
                <span>{item.category} · {new Intl.DateTimeFormat("en-UG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.createdAt))}</span>
                <p>{item.message}</p>
                {item.resolution && <p><strong>Resolution:</strong> {item.resolution}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="account-wallet-empty">No support cases yet.</p>}
      </section>
      <p className="account-security-note">For recovery, keep access to your email/phone or wallet recovery method. Never share your seed phrase or private key with Boda support.</p>
    </main>
  );
}
