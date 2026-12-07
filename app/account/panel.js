"use client";

import { useEffect } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";

function clip(value) {
  return value ? `${value.slice(0, 10)}…${value.slice(-6)}` : "—";
}

export default function AccountPanel() {
  const { ready, authenticated, user, logout, linkEmail, linkPhone, linkWallet } = usePrivy();
  const { wallets } = useWallets();

  useEffect(() => {
    if (ready && !authenticated) window.location.assign("/login");
  }, [ready, authenticated]);

  if (!ready || !authenticated || !user) return <main className="account-gate-page"><p>Loading account…</p></main>;

  const email = user.email?.address;
  const phone = user.phone?.number;
  return (
    <main className="account-page">
      <header className="account-page-header"><a href="/" className="account-back">← Boda home</a><button className="button button-outline" type="button" onClick={async () => { await logout(); window.location.assign("/login"); }}>Sign out</button></header>
      <section className="account-profile-card">
        <p className="section-kicker">YOUR ACCOUNT</p>
        <h1>Account and wallets</h1>
        <p>Sign-in methods identify your account. Wallets hold assets on their respective blockchains; Boda does not hold your recovery phrase.</p>
        <div className="account-detail"><span>Account ID</span><code>{user.id}</code><button type="button" onClick={() => navigator.clipboard?.writeText(user.id)}>Copy</button></div>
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
      <p className="account-security-note">For recovery, keep access to your email/phone or wallet recovery method. Never share your seed phrase or private key with Boda support.</p>
    </main>
  );
}
