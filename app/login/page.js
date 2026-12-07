import LoginPanel from "./panel";

export const metadata = { title: "Sign in | Boda Coin" };

export default function LoginPage() {
  if (!process.env.NEXT_PUBLIC_PRIVY_APP_ID) {
    return (
      <main className="account-gate-page">
        <section className="account-gate-card">
          <span className="brand-mark" aria-hidden="true">B</span>
          <p className="section-kicker">ACCOUNT SETUP</p>
          <h1>Connect Boda sign-in</h1>
          <p>Create a Privy app, enable email, SMS, and wallet login, then add its App ID to <code>.env</code> as <code>NEXT_PUBLIC_PRIVY_APP_ID</code>. The site stays locked until a valid provider session is configured.</p>
          <a href="https://dashboard.privy.io" target="_blank" rel="noreferrer">Open Privy dashboard ↗</a>
        </section>
      </main>
    );
  }

  return <LoginPanel />;
}
