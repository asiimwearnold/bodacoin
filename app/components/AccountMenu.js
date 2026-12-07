"use client";

import { usePrivy } from "@privy-io/react-auth";

export default function AccountMenu() {
  const { user, logout } = usePrivy();
  const identifier = user?.email?.address || user?.phone?.number || user?.id;
  const label = identifier ? `${identifier.slice(0, 16)}${identifier.length > 16 ? "…" : ""}` : "Account";

  return (
    <div className="account-menu">
      <a href="/account" className="account-menu-link" title="Open account settings">{label}</a>
      <button type="button" onClick={async () => { await logout(); window.location.assign("/login"); }}>Sign out</button>
    </div>
  );
}
