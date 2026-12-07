import AccountPanel from "./panel";

export const metadata = { title: "Your account | Boda Coin" };

export default function AccountPage() {
  if (!process.env.NEXT_PUBLIC_PRIVY_APP_ID) {
    return <main className="account-gate-page"><section className="account-gate-card"><span className="brand-mark" aria-hidden="true">B</span><p className="section-kicker">ACCOUNT SETUP</p><h1>Sign-in is not configured</h1><p>Add your Privy App ID to <code>NEXT_PUBLIC_PRIVY_APP_ID</code> in <code>.env</code>, then restart the app.</p><a href="/login">Go to setup instructions →</a></section></main>;
  }
  return <AccountPanel />;
}
