"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";

export default function AccountMenu() {
  const router = useRouter();
  const { user, logout } = usePrivy();
  const identifier = user?.email?.address || user?.phone?.number || user?.id;
  const label = identifier ? `${identifier.slice(0, 16)}${identifier.length > 16 ? "…" : ""}` : "Account";

  return (
    <div className="account-menu">
      <Link href="/account" className="account-menu-link" title="Open account settings">{label}</Link>
      <button type="button" onClick={async () => { await logout(); router.replace("/login"); }}>Sign out</button>
    </div>
  );
}
