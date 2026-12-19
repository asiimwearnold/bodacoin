# Boda Coin (BODA)

Boda Coin is an experimental ERC-20 token and a Next.js app for account sign-in and viewing the BODA balance of a linked wallet on Ethereum Sepolia. It is a testnet prototype, not a live exchange, payment service, or token sale. Sepolia BODA and all demonstration balances have no real-world value.

Current release: **v1.2.0** (see [CHANGELOG.md](CHANGELOG.md)).

## Current capabilities

- Fixed supply of 1 billion BODA, minted once to the deployment owner. The contract has no mint function.
- Sepolia contract: `0x7082287C7C2191b2e92fB446D0363c9F2E32Ec9D`.
- Privy sign-in with email, SMS, or Ethereum wallet; email/phone accounts can use an embedded wallet. Users can link more than one wallet.
- Wallet page reads the selected linked wallet's BODA balance on Sepolia and can request a fixed test faucet transfer from the server-side treasury wallet. The user's wallet is not asked to sign or send a transaction.
- Installable PWA manifest and app icons. Install requires a hosted HTTPS origin; offline account and balance data are not supported or cached.
- Collapsed test tools include MTN MoMo sandbox requests and a separate simulated UGX order flow. Neither purchases BODA nor transfers money or tokens.
- `/admin` is a preview dashboard protected by environment-configured roles: `BODA_ADMIN_PRIVY_IDS` (full admin, treasury sends, audit log), `BODA_SUPPORT_PRIVY_IDS` (support queue), and `BODA_VIEWER_PRIVY_IDS` (read-only). Admins can view an audit log and send custom Sepolia BODA transfers from the treasury wallet.
- Signed-in users can open support cases from `/account`; support and admin roles manage them under `/admin`. An optional public support email is configured with `NEXT_PUBLIC_SUPPORT_EMAIL`.
- `GET /api/health` provides a minimal readiness check for hosting monitors.
- PostgreSQL stores signed-in Privy IDs, demo UGX orders, MTN sandbox request records, treasury transfer records, support cases, and admin audit events when `DATABASE_URL` is configured.

When `DATABASE_URL` is configured, orders, MoMo sandbox requests, and demo credits persist in PostgreSQL; demo treasury inventory is derived from saved orders. This is not ready for public financial services or real payments. See [deployment readiness](docs/DEPLOYMENT.md).

## Local setup

Requirements: Node.js 20.9+ and npm.

```powershell
npm install
npm run dev
```

Configure `NEXT_PUBLIC_PRIVY_APP_ID` in `.env` before opening the app. Create the Privy app and enable the configured sign-in methods as described in [Accounts and wallet access](docs/ACCOUNTS.md). The local app opens at `http://127.0.0.1:4173`. The development server binds to loopback, so it is not directly installable or reachable from a phone on your Wi-Fi.

For local checks, run `npm test` (unit and contract tests), `npm run compile`, and `npm run lint`. For MTN sandbox testing, copy `.env.momo.example` to `.env.momo` and fill in sandbox credentials. Never commit either local environment file.

For Sepolia treasury faucet/transfers, set `SEPOLIA_RPC_URL` and a dedicated testnet key in `BODA_TREASURY_PRIVATE_KEY` (it falls back to `PRIVATE_KEY` when unset). The faucet sends 100 test BODA once per 24 hours per account and recipient; admins can send custom amounts up to 1,000,000 BODA. These are real Sepolia testnet ERC-20 transfers with no real-world value. Never use a mainnet key here.

For persistent web preview data, create a Neon PostgreSQL database and put its pooled connection string in `.env` as `DATABASE_URL`. The app initializes its database tables on the first authenticated API request. See [Deployment](docs/DEPLOYMENT.md).

## Install on a phone

Deploy to a Node.js-capable Next.js host with HTTPS and configure the deployed origin in Privy. Open the hosted site in Android Chrome and use its browser menu to install or add BODA to the home screen. The app also has the web manifest and icons required for installation. See [Mobile and PWA](docs/MOBILE.md). Test account sign-in and wallet connection on the actual phones and browsers your users will use.

## Documentation

- [Development setup](docs/DEVELOPMENT.md)
- [Architecture and API routes](docs/ARCHITECTURE.md)
- [Security and secrets](docs/SECURITY.md)
- [Accounts and wallet access](docs/ACCOUNTS.md)
- [Admin dashboard](docs/ADMIN_DASHBOARD.md)
- [Mobile and PWA](docs/MOBILE.md)
- [Testing and deployment readiness](docs/DEPLOYMENT.md)
- [MTN MoMo sandbox](docs/MTN_MOMO_SANDBOX.md)
- [Project status and roadmap](docs/ROADMAP.md)
- [Mainnet go-live requirements](docs/MAINNET.md)
- [Changelog](CHANGELOG.md)

## Proposed pricing (not active)

The draft quote is UGX 125 per BODA, so UGX 100,000 corresponds to 800 BODA before provider fees. This is an issuer-set proposal, not a market quote, guarantee, or peg. No live offer is available.

## Before pushing to GitHub

Review the staged file list and confirm `.env`, `.env.momo`, private keys, RPC credentials, `node_modules`, build output, and generated artifacts are excluded. Run the project tests and compile steps before a release. No license has been selected; do not assume the repository grants reuse rights.
