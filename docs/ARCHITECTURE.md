# Architecture

## Components

### Token contract

`contracts/BodaCoin.sol` uses OpenZeppelin ERC-20, burnable, permit, and ownership components. Deployment mints 1,000,000,000 BODA (18 decimals) once to the supplied initial owner. The contract has no mint function. Transfers are standard ERC-20 transfers; a future seller would need to hold tokens in inventory.

The current Sepolia address is `0x7082287C7C2191b2e92fB446D0363c9F2E32Ec9D`. Verify the network and address before using it. Sepolia tokens are test assets.

### Browser preview

`app/` uses the Next.js App Router. The interactive wallet/payment/order controls run in a client component. The wallet panel reads `balanceOf` from a wallet linked to the signed-in Privy account through its Ethereum provider; it never requests a transaction signature. The balance is BODA, separate from Sepolia ETH used for gas. `lib/tenants.js` supplies two sample community brands that share the same token; there is no tenant login or data isolation.

The homepage is wallet-first on narrow screens. MTN and UGX simulations are grouped under **Test tools**. The app exposes a web manifest and icons for PWA installation; it intentionally has no service worker or offline cache for private account and wallet data.

### Admin preview

`/admin` is a read-only operations dashboard over the same in-memory demo order and inventory APIs. It derives wallet-address rows from order recipient addresses. It does not provide registered user profiles, real payment records, refunds, account permissions, or an audit log. The dashboard is a private preview aid, not a production back office; see [Admin dashboard](ADMIN_DASHBOARD.md).

### Next.js server

Next.js Route Handlers provide the JSON API. The development script binds to `127.0.0.1`; production uses the Next.js Node server. MTN credentials are read by server-only code from environment variables or `.env.momo` and are never exposed to client components.

The API provides:

- `GET /api/momo/config` and `GET /api/momo/demo-balance`
- `POST /api/momo/request-to-pay`
- `GET /api/momo/status/:referenceId`
- `GET /api/demo-orders` and admin-only `GET /api/demo-inventory`
- `POST /api/demo-orders`
- `POST /api/demo-orders/:orderId/status`

The MoMo handler (`scripts/momo-sandbox.js`) talks only to MTN's sandbox host. The order handler (`scripts/demo-orders.js`) holds orders and illustrative inventory in process memory. Restarting the server resets both. The order status controls are developer simulations and are not payment evidence. `proxy.js` verifies the Privy access token against the configured app's JWKS before serving protected pages; API handlers verify the session again. Write endpoints also reject cross-origin browser requests.

## Demo order flow

1. The browser displays a quote at UGX 125 per BODA and asks for a recipient address.
2. The server validates the amount and EVM address and creates a local quote.
3. The user can manually simulate payment states.
4. A simulated delivery-pending state reserves illustrative demo inventory; simulated fulfillment moves it to a delivered counter.
5. A pre-delivery refund releases a reservation when one exists.

None of these steps calls MTN, checks the blockchain treasury, transfers UGX, or sends BODA. The separate MoMo sandbox flow uses EUR and must not be treated as a UGX purchase.

## Future production shape

Next.js does not make an app secure by itself. Any real purchase flow needs a persistent order store, robust authentication and authorization, provider/web-tier rate limiting, verified provider events and reconciliation, expiring quotes, a funded treasury, secure transaction signing, chain confirmation monitoring, refund operations, audit logs, and approved provider/legal arrangements. No production payment or token-delivery implementation is included.
