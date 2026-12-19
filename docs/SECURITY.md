# Security and secrets

## Never commit secrets

Do not commit, paste into chat, or expose in browser code:

- wallet private keys or seed phrases
- `SEPOLIA_RPC_URL` if it contains a private provider key
- MTN subscription keys, API User credentials, or API Keys
- production signing keys or credentials

Keep local credentials in `.env` and `.env.momo`. The example files contain placeholders only. Before the first commit, inspect `git status` and the staged file list; `.gitignore` is a safeguard, not a substitute for review.

Account sign-in uses Privy with email, phone, or Ethereum wallet login. Set `NEXT_PUBLIC_PRIVY_APP_ID`; the Next.js Proxy and API handlers verify the Privy access token against the app's JWKS. All protected pages and APIs fail closed without a valid session. Admin roles are configured with comma-separated Privy ID allowlists: `BODA_ADMIN_PRIVY_IDS` (full admin: treasury sends and audit log), `BODA_SUPPORT_PRIVY_IDS` (support case management), and `BODA_VIEWER_PRIVY_IDS` (read-only). `/admin` and `/api/admin/*` are rejected for other accounts, and write routes check the required role. Admin actions such as treasury transfer attempts and support case updates are recorded in `boda_admin_audit_log`. The existing preview password is no longer used.

If a secret is exposed, revoke or rotate it with the provider and move assets to a safe wallet if the affected key controls funds. Removing a secret from the latest commit does not remove it from Git history.

## Wallet and network safety

- Use a dedicated Sepolia test wallet for development and fund it only with test ETH.
- Never place a mainnet wallet key in this project's `.env`.
- Confirm the network and contract address before a deployment.
- The wallet preview reads BODA from a Privy-linked Ethereum wallet on Sepolia; it does not request transaction signatures or send assets.
- The current contract has fixed supply; no additional BODA can be minted.
- Treasury faucet and admin transfers sign ERC-20 transfers server-side with `BODA_TREASURY_PRIVATE_KEY` (falling back to `PRIVATE_KEY`). Use a dedicated Sepolia test wallet, keep the key only in server environment variables, never commit it, and never place a mainnet key there. The server checks that the RPC chain ID is Sepolia before signing and validates recipient addresses and amounts.
- The faucet allows one transfer per account and recipient every 24 hours and is rate-limited; admin transfers are rate-limited and capped at 1,000,000 BODA per request. These limits are prototype safeguards, not production controls.
- Support cases submitted on `/account` store the user's Privy ID, subject, category, message, and any resolution notes in PostgreSQL; admin and support roles can read them. Do not ask users for seed phrases or private keys, and treat case messages as potentially personal data until a retention policy is defined.
- `GET /api/health` is intentionally reachable without a Privy session and returns only non-secret configuration/readiness status (app ID presence, database reachability, treasury signer presence, and Sepolia RPC status). Do not add sensitive data to it.

## Hosting safety limits

The development server is bound to loopback. The app requires individual Privy user sessions. With `DATABASE_URL` configured, demo orders and MTN sandbox payment references/statuses are stored in PostgreSQL and scoped to the signed-in Privy ID; support cases, treasury transfer records, and admin audit events are also stored there. The app does not store email or phone profile data. This does not make the preview a production payment system: MoMo is still sandbox-only, UGX orders remain simulations, and token delivery is not automated from orders. MTN API credentials must remain server-side and sandbox routes should also be limited at the hosting/reverse-proxy layer. v1.1 adds in-process per-user rate limits on write endpoints (including faucet requests and admin treasury transfers), a report-only Content-Security-Policy, self-hosted fonts, and throttled `last_seen_at` writes. These are development safeguards, not a substitute for host-level controls.

Production would require a security review, access controls, rate limiting, robust input validation, audit logging, persistent storage, secret manager, secure treasury signing, monitoring, backup and incident-response procedures.

## Dependency advisory status

As of v1.2.0, `npm audit --omit=dev` reports 15 production advisories (13 high, 2 moderate), mainly in the Privy/WalletConnect/viem dependency tree; the full `npm audit` including dev tooling reports 35. The findings have not been resolved in this milestone. Run `npm audit` against the current lockfile and resolve or document compatible fixes before public deployment; do not use `npm audit fix --force` without reviewing the proposed dependency changes.
