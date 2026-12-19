"use client";

import { useEffect } from "react";
import { usePrivy } from "@privy-io/react-auth";

export default function LoginPanel() {
  const { ready, authenticated, login, error } = usePrivy();

  useEffect(() => {
    if (!ready || !authenticated) return;
    const requestedPath = new URLSearchParams(window.location.search).get("next") || "/";
    const destination = new URL(requestedPath, window.location.origin);
    const safePath = destination.origin === window.location.origin
      ? `${destination.pathname}${destination.search}${destination.hash}`
      : "/";
    window.location.assign(safePath);
  }, [ready, authenticated]);

  return (
    <main className="account-gate-page">
      <section className="account-gate-card">
        <span className="brand-mark" aria-hidden="true">B</span>
        <p className="section-kicker">BODA ACCOUNT</p>
        <h1>Your Boda, in one place.</h1>
        <p>Create an account or sign in using email, phone, or an existing Ethereum wallet. You can link a wallet to an email or phone account later.</p>
        <button className="button button-primary" type="button" disabled={!ready} onClick={() => login()}>
          {!ready ? "Preparing secure sign-in…" : "Create account or sign in"}
        </button>
        <p className="account-gate-help" role={error ? "alert" : "status"}>{error?.message || "Email and phone users can receive an embedded Ethereum wallet. Wallet sign-in connects an existing wallet."}</p>
        <small>Currently connected to the Sepolia test environment. Do not use real funds here.</small>
      </section>
    </main>
  );
}
