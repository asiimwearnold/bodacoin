# Security and secrets

## Never commit secrets

Do not commit, paste into chat, or expose in browser code:

- wallet private keys or seed phrases
- `SEPOLIA_RPC_URL` if it contains a private provider key
- MTN subscription keys, API User credentials, or API Keys
- production signing keys or credentials

Keep local credentials in `.env` and `.env.momo`. The example files contain placeholders only. Before the first commit, inspect `git status` and the staged file list; `.gitignore` is a safeguard, not a substitute for review.

Account sign-in uses Privy with email, phone, or Ethereum wallet login. Set `NEXT_PUBLIC_PRIVY_APP_ID`; the Next.js Proxy and API handlers verify the Privy access token against the app's JWKS. All protected pages and APIs fail closed without a valid session. Set `BODA_ADMIN_PRIVY_IDS` to a comma-separated list of approved Privy user IDs; `/admin` and `/api/admin/*` are rejected for other accounts. The existing preview password is no longer used.

If a secret is exposed, revoke or rotate it with the provider and move assets to a safe wallet if the affected key controls funds. Removing a secret from the latest commit does not remove it from Git history.

## Wallet and network safety

- Use a dedicated Sepolia test wallet for development and fund it only with test ETH.
- Never place a mainnet wallet key in this project's `.env`.
- Confirm the network and contract address before a deployment.
- The wallet preview reads BODA from a Privy-linked Ethereum wallet on Sepolia; it does not request transaction signatures or send assets.
- The current contract has fixed supply; no additional BODA can be minted.

## Hosting safety limits

The development server is bound to loopback. The app now requires individual Privy user sessions, and demo orders and MTN sandbox balances are scoped to the signed-in user. The account provider does not make order storage persistent: demo data remains in process memory. Account/profile information is not stored in an app database, and users cannot yet manage a durable transaction history. Do not treat the current controls as production payment security. MTN API credentials must remain server-side and sandbox routes should also be limited at the hosting/reverse-proxy layer.

Production would require a security review, access controls, rate limiting, robust input validation, audit logging, persistent storage, secret manager, secure treasury signing, monitoring, backup and incident-response procedures.

## Dependency advisory status

The last recorded `npm audit --omit=dev --audit-level=high` reported 14 high-severity transitive advisories in the Privy/WalletConnect dependency tree, including `ws` and `zod`. A non-forced `npm audit fix` did not clear them; the force fix proposed a Privy downgrade and was not applied. This finding must be refreshed against the current lockfile and resolved with compatible upstream updates before public deployment.
