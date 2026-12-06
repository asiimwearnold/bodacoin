# Testing and deployment readiness

## Verification before sharing the repository

Run from the project root:

```powershell
npm test
npm run compile
```

Review test output, the final Git diff, and the staged file list before pushing. Do not include `.env`, `.env.momo`, `node_modules`, `artifacts`, or `cache`.

## Local testing

Run `npm run dev:web` and use the URL printed by the server. The wallet view reads Sepolia. MTN sandbox testing uses EUR and MTN test accounts. The UGX quote/order demo is an independent local simulation. Both demo balances and order/inventory state reset when the server process restarts.

## Current hosting blockers

This repository is **not ready for public hosting**:

1. The server binds only to `127.0.0.1`, so an external hosting platform cannot reach it without a deliberate host-binding change.
2. The order and inventory endpoints have no authentication; a public visitor can create and mutate demo orders.
3. Orders, payment references, and inventory are held in memory and disappear on restart.
4. There is no production MoMo endpoint or production credential support; sandbox credentials must not be repurposed.
5. There is no live payment-to-token delivery, operational refund flow, or user account system.
6. Regulatory, partner, and commercial approval for a live MoMo-to-BODA service has not been established.

Static hosting can display the UI but will not provide the Node API routes. A private test host still needs authentication or an access gateway, secure server-side environment variables, rate limits, safe network binding, and a clear sandbox-only configuration.

## Future hosting checklist

Before a private staging deployment:

- choose a Node.js-capable host and a private-access method
- add explicit environment selection so staging can never use production payment credentials
- configure host/port binding through deployment environment variables
- add authentication and rate limiting to demo API routes
- set required secrets in the host's secret manager; do not upload `.env` files
- choose persistent storage only if sandbox test history needs to survive restarts
- enable HTTPS and verify logs do not contain credentials or personal data
- test the deployed build using sandbox-only credentials

Do not enable mainnet deployments or production money movement as part of a test-host deployment.
