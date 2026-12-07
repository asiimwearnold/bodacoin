# Testing and deployment readiness

## Verification before sharing the repository

Run from the project root:

```powershell
npm test
npm run compile
```

Review test output, the final Git diff, and the staged file list before pushing. Do not include `.env`, `.env.momo`, `node_modules`, `artifacts`, or `cache`.

## Local testing

Run `npm run dev` and open `http://127.0.0.1:4173`. The wallet view reads BODA from a linked Sepolia wallet. MTN sandbox testing uses EUR and MTN test accounts. The UGX quote/order demo is an independent local simulation. Both demo balances and order/inventory state reset when the server process restarts.

## Current hosting blockers

This repository is **not ready for public service or real payments**:

1. Order and inventory data are held in memory and disappear on restart.
2. Privy account sessions are implemented, but per-user business roles beyond the admin ID allowlist and persistent login-attempt throttling are not.
3. Hosting/reverse-proxy rate limits, monitoring, backup, and incident response still need configuration.
4. There is no production MoMo endpoint or production credential support; sandbox credentials must not be repurposed.
5. There is no live payment-to-token delivery, operational refund flow, durable customer profile system, or transaction database.
6. Regulatory, partner, and commercial approval for a live MoMo-to-BODA service has not been established.
7. `/admin` is a read-only dashboard protected by a user-ID allowlist; it has no live payment or blockchain transaction ledger.

Static export is not suitable because the app uses server Route Handlers. Use a Node.js-capable Next.js host. Set `NEXT_PUBLIC_PRIVY_APP_ID` and `BODA_ADMIN_PRIVY_IDS`; without the app ID, the application remains locked, and without the administrator allowlist the admin dashboard returns 503. Configure provider/reverse-proxy request limits.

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
- set `NEXT_PUBLIC_PRIVY_APP_ID`, `BODA_ADMIN_PRIVY_IDS`, and any needed MTN sandbox secrets in the host's environment manager; do not upload `.env` files
- add host-level rate limiting for login and API routes
- choose persistent storage only if sandbox test history needs to survive restarts
- enable HTTPS and verify logs do not contain credentials or personal data
- set the HTTPS origin in Privy and verify PWA installation plus wallet behavior on real Android and iOS devices
- test the deployed build using sandbox-only credentials

Do not enable mainnet deployments or production money movement as part of a test-host deployment.
