# Architecture

## Components

### Token contract

`contracts/BodaCoin.sol` uses OpenZeppelin ERC-20, burnable, permit, and ownership components. Deployment mints 1,000,000,000 BODA (18 decimals) once to the supplied initial owner. The contract has no mint function. Transfers are standard ERC-20 transfers; a future seller would need to hold tokens in inventory.

The current Sepolia address is `0x7082287C7C2191b2e92fB446D0363c9F2E32Ec9D`. Verify the network and address before using it. Sepolia tokens are test assets.

### Browser preview

`web/` is a dependency-light static UI. `web/app.js` reads the connected wallet's chain ID and calls `balanceOf` with `eth_call`. It never asks MetaMask to sign a transaction. `web/tenants.js` supplies sample tenant branding; tenants share the same token and there is no tenant login or data isolation.

### Local Node server

`scripts/serve-web.js` serves the UI and local JSON API routes. It binds to `127.0.0.1`, loads `.env.momo` on startup, and chooses a later port when 4173 is occupied.

The local API provides:

- `GET /api/momo/config` and `GET /api/momo/demo-balance`
- `POST /api/momo/request-to-pay`
- `GET /api/momo/status/:referenceId`
- `GET /api/demo-orders` and `GET /api/demo-inventory`
- `POST /api/demo-orders`
- `POST /api/demo-orders/:orderId/status`

The MoMo handler (`scripts/momo-sandbox.js`) talks only to MTN's sandbox host. The order handler (`scripts/demo-orders.js`) holds orders and illustrative inventory in process memory. Restarting the server resets both. The order status controls are developer simulations and are not payment evidence.

## Demo order flow

1. The browser displays a quote at UGX 125 per BODA and asks for a recipient address.
2. The server validates the amount and EVM address and creates a local quote.
3. The user can manually simulate payment states.
4. A simulated delivery-pending state reserves illustrative demo inventory; simulated fulfillment moves it to a delivered counter.
5. A pre-delivery refund releases a reservation when one exists.

None of these steps calls MTN, checks the blockchain treasury, transfers UGX, or sends BODA. The separate MoMo sandbox flow uses EUR and must not be treated as a UGX purchase.

## Future production shape

Any real purchase flow needs a persistent order store, authenticated and rate-limited APIs, verified provider events and reconciliation, expiring quotes, a funded treasury, secure transaction signing, chain confirmation monitoring, refund operations, audit logs, and approved provider/legal arrangements. No production implementation is included.
