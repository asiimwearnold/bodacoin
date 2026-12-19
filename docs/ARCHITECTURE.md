# Architecture

## Components

### Token contract

`contracts/BodaCoin.sol` uses OpenZeppelin ERC-20, burnable, permit, and ownership components. Deployment mints 1,000,000,000 BODA (18 decimals) once to the supplied initial owner. The contract has no mint function. Transfers are standard ERC-20 transfers; a future seller would need to hold tokens in inventory.

The current Sepolia address is `0x7082287C7C2191b2e92fB446D0363c9F2E32Ec9D`. Verify the network and address before using it. Sepolia tokens are test assets.

### Browser preview

`app/` uses the Next.js App Router. The interactive wallet/payment/order controls run in a client component. The wallet panel reads `balanceOf` from a wallet linked to the signed-in Privy account through its Ethereum provider; it never requests a transaction signature. The balance is BODA, separate from Sepolia ETH used for gas. `lib/tenants.js` supplies two sample community brands that share the same token; there is no tenant login or data isolation.

The homepage is wallet-first on narrow screens. MTN and UGX simulations are grouped under **Test tools**. The app exposes a web manifest and icons for PWA installation; it intentionally has no service worker or offline cache for private account and wallet data.

### Admin preview

`/admin` is a preview operations dashboard over the same PostgreSQL-backed demo order, MoMo sandbox, derived inventory, Sepolia treasury, support case, and audit APIs. It derives customer order-recipient counts from order recipient addresses, can send testnet BODA from the treasury wallet (admin role only), and includes Support and Audit sections. It does not provide registered user profiles, real payment records, refunds, database-backed permissions/SSO, or production back-office controls. The dashboard is a private preview aid, not a production back office; see [Admin dashboard](ADMIN_DASHBOARD.md).

### Next.js server

Next.js Route Handlers provide the JSON API. The development script binds to `127.0.0.1`; production uses the Next.js Node server. MTN credentials are read by server-only code from environment variables or `.env.momo` and are never exposed to client components.

The API provides:

- `GET /api/momo/config` and `GET /api/momo/demo-balance`
- `POST /api/momo/request-to-pay`
- `GET /api/momo/status/:referenceId`
- `GET /api/demo-orders` and admin-only `GET /api/demo-inventory`
- `POST /api/demo-orders`
- `POST /api/demo-orders/:orderId/status`
- `GET /api/treasury/faucet` and `POST /api/treasury/faucet`
- `GET /api/treasury/transfers/:transferId`
- `GET /api/support/cases` and `POST /api/support/cases`
- public minimal `GET /api/health`
- admin-only `POST /api/admin/treasury/transfer`, `GET /api/admin/support-cases`, `PATCH /api/admin/support-cases/:caseId`, and `GET /api/admin/audit`

The MoMo handler (`scripts/momo-sandbox.js`) talks only to MTN's sandbox host. The order and MoMo handlers persist demo records in PostgreSQL when `DATABASE_URL` is set; demo treasury availability is computed from saved orders. Shared constants live in `lib/constants.json`; validation, order-state, and in-process rate-limit helpers live under `lib/server/`. Rate limits are per server instance and complement, not replace, host-level limits. The order status controls are developer simulations and are not payment evidence. `proxy.js` verifies the Privy access token against the configured app's JWKS before serving protected pages; its matcher excludes static assets, the web manifest, and icons so the PWA remains installable. API handlers verify the session again. Write endpoints also reject cross-origin browser requests.

### Sepolia treasury

`scripts/treasury.js` signs ERC-20 `transfer` calls on Ethereum Sepolia using `SEPOLIA_RPC_URL` and a server-only key from `BODA_TREASURY_PRIVATE_KEY` (falling back to `PRIVATE_KEY`). It refuses to send unless the RPC reports Sepolia's chain ID, checks the treasury BODA and Sepolia ETH balances, validates recipient addresses and amounts, records each attempt in `boda_treasury_transfers`, and returns the transaction hash for Etherscan. Signed-in users can request the configured faucet amount (100 test BODA) once per 24 hours per account and recipient; admins can send custom amounts up to 1,000,000 BODA. Transfers are real testnet transactions with no real-world value and remain testnet-only. The transaction hash is returned immediately after broadcast; confirmation status is checked on demand through the transfer status route or when the admin overview refreshes.

### Admin roles, support, and audit

Admin access is configured with comma-separated Privy ID allowlists: `BODA_ADMIN_PRIVY_IDS` (admin role: full dashboard, treasury sends, audit log), `BODA_SUPPORT_PRIVY_IDS` (support role: read dashboard and manage support cases), and `BODA_VIEWER_PRIVY_IDS` (viewer role: read-only). `lib/server/admin-roles.js` resolves roles; `proxy.js` gates `/admin` and `/api/admin/*`, and route handlers enforce the specific role required for writes. If no role list is configured, admin routes return 503.

Support cases are stored in `boda_support_cases` and created by signed-in users through `/api/support/cases`; admin and support roles update them through `/api/admin/support-cases/:caseId`. Admin audit events are stored in `boda_admin_audit_log` and written for treasury transfer attempts and support case updates; only the admin role can read `/api/admin/audit` and the Audit section. `GET /api/health` returns a minimal public status object (no secrets) and is excluded from the auth proxy redirect for uptime monitoring.

## Demo order flow

1. The browser displays a quote at UGX 125 per BODA and asks for a recipient address.
2. The server validates the amount and EVM address and creates a local quote.
3. The user can manually simulate payment states.
4. A simulated delivery-pending state reserves illustrative demo inventory; simulated fulfillment moves it to a delivered counter.
5. A pre-delivery refund releases a reservation when one exists.

None of these steps calls MTN, checks the blockchain treasury, transfers UGX, or sends BODA. The separate MoMo sandbox flow uses EUR and must not be treated as a UGX purchase.

## Future production shape

Next.js does not make an app secure by itself. Any real purchase flow needs a persistent order store, robust authentication and authorization, provider/web-tier rate limiting, verified provider events and reconciliation, expiring quotes, a funded treasury, secure transaction signing, chain confirmation monitoring, refund operations, audit logs, and approved provider/legal arrangements. No production payment or token-delivery implementation is included.
