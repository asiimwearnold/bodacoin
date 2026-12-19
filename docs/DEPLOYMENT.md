# Testing and deployment readiness

## Verification before sharing the repository

Run from the project root:

```powershell
npm run lint
npm run compile
npm test
npm run build
```

`npm test` runs the Node unit tests and the Hardhat contract tests. The GitHub Actions workflow in `.github/workflows/ci.yml` runs the same checks.

Review test output, the final Git diff, and the staged file list before pushing. Do not include `.env`, `.env.momo`, `node_modules`, `artifacts`, or `cache`.

## Local testing

Run `npm run dev` and open `http://127.0.0.1:4173`. The wallet view reads BODA from a linked Sepolia wallet and can request a test faucet transfer. MTN sandbox testing uses EUR and MTN test accounts. The UGX quote/order demo is an independent local simulation. Set `DATABASE_URL` to a PostgreSQL database to retain account IDs, demo orders, MTN sandbox request history, and treasury transfer records across restarts and Vercel instances. Demo treasury inventory is computed from saved demo orders and remains simulated. Sepolia faucet/admin transfers require `SEPOLIA_RPC_URL` and `BODA_TREASURY_PRIVATE_KEY` (or `PRIVATE_KEY`). In-process rate limits are per server instance; configure host-level limits for multi-instance deployments.

## Current hosting blockers

This repository is **not ready for public service or real payments**:

1. Persistent PostgreSQL storage is implemented for account IDs, simulated UGX orders, and MTN sandbox payment records; provision a database and set `DATABASE_URL` before using the hosted app. Demo treasury inventory is derived from saved demo orders and remains simulated.
2. Privy account sessions and environment-configured admin/support/viewer roles are implemented, but per-user customer roles, persistent login-attempt throttling, and SSO are not.
3. Hosting/reverse-proxy rate limits, monitoring, backup, and incident response still need configuration.
4. There is no production MoMo endpoint or production credential support; sandbox credentials must not be repurposed.
5. There is no live payment-to-token delivery, operational refund flow, durable customer profile system, or production financial ledger.
6. Regulatory, partner, and commercial approval for a live MoMo-to-BODA service has not been established.
7. `/admin` is protected by environment-configured admin/support/viewer roles with an admin audit log and support queue; it can send testnet BODA from the Sepolia treasury and record those transfers, but has no live payment ledger or production treasury controls.

Static export is not suitable because the app uses server Route Handlers. Use a Node.js-capable Next.js host. Set `NEXT_PUBLIC_PRIVY_APP_ID` and at least one admin role allowlist (`BODA_ADMIN_PRIVY_IDS`, `BODA_SUPPORT_PRIVY_IDS`, or `BODA_VIEWER_PRIVY_IDS`); without the app ID, the application remains locked, and without any role allowlist the admin dashboard returns 503. Optionally set `NEXT_PUBLIC_SUPPORT_EMAIL`. Configure provider/reverse-proxy request limits.

The customer app includes a web manifest and icons for phone installation. Install only from the hosted HTTPS domain; `npm run dev` binds to loopback and cannot be installed on another device. See [Mobile and PWA](MOBILE.md). No service worker or offline cache is configured, so wallet and API data are fetched live.

For a local production-mode account-gate check, configure the Privy app ID in `.env`, then run:

```powershell
npm run build
npm start
```

Open the URL printed by Next.js; unauthenticated visitors should be redirected to `/login`. Do not expose this local production server to a public network.

## Future hosting checklist

Before a private staging deployment:

- choose a Node.js-capable Next.js host and private staging access
- add explicit environment selection so staging can never use production payment credentials
- configure host/port binding through deployment environment variables
- set `DATABASE_URL`, `NEXT_PUBLIC_PRIVY_APP_ID`, `BODA_ADMIN_PRIVY_IDS` (and optional `BODA_SUPPORT_PRIVY_IDS`, `BODA_VIEWER_PRIVY_IDS`, `NEXT_PUBLIC_SUPPORT_EMAIL`), `SEPOLIA_RPC_URL`, and a dedicated testnet `BODA_TREASURY_PRIVATE_KEY` (or `PRIVATE_KEY` fallback) for faucet/admin treasury transfers, plus (for Preview only) each MTN sandbox secret in Vercel Project Settings → Environment Variables; do not upload `.env` files
- keep the treasury key server-side and testnet-only; verify the RPC chain ID is Ethereum Sepolia before enabling transfers
- point uptime monitoring at `GET /api/health` and alert on non-200 responses or degraded checks
- create a managed PostgreSQL database, set its pooled connection string as `DATABASE_URL` in Vercel Preview and Production, and use separate databases for each environment
- add host-level rate limiting for login and API routes
- enable HTTPS and verify logs do not contain credentials or personal data
- set the HTTPS origin in Privy and verify PWA installation plus wallet behavior on real Android and iOS devices
- test the deployed build using sandbox-only credentials

Do not enable mainnet deployments or production money movement as part of a test-host deployment.
