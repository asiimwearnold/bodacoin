"use client";

import { PrivyProvider } from "@privy-io/react-auth";

export default function Providers({ children }) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  if (!appId) return children;

  return (
    <PrivyProvider
      appId={appId}
      config={{
        loginMethods: ["email", "sms", "wallet"],
        appearance: {
          theme: "light",
          accentColor: "#255a40",
          landingHeader: "Welcome to Boda",
          loginMessage: "Sign in with email, phone, or your crypto wallet.",
          walletChainType: "ethereum-only",
        },
        embeddedWallets: {
          ethereum: { createOnLogin: "users-without-wallets" },
        },
        sessions: { cookieWriteBehavior: "default" },
      }}
    >
      {children}
    </PrivyProvider>
  );
}
