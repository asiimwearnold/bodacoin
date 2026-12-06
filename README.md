# Boda Coin (BODA)

Boda Coin is an experimental fixed-supply ERC-20 token and a local web preview for viewing BODA on Ethereum Sepolia. The preview includes separate MTN MoMo sandbox and UGX purchase-order demonstrations. It is **not a live exchange, payment service, or token sale**. Sepolia BODA and all demo balances have no real-world value.

## Current status

- ERC-20 contract: `Boda Coin` (`BODA`), fixed initial supply of 1 billion tokens, minted once to the deployment owner. There is no mint function.
- Sepolia contract address: `0x7082287C7C2191b2e92fB446D0363c9F2E32Ec9D`.
- Wallet preview: reads the connected MetaMask account's Sepolia BODA balance; it does not request a transaction signature.
- MTN integration: sandbox-only Collections RequestToPay/status calls using MTN sandbox EUR and test scenarios. Successful calls update an in-memory demo balance only.
- UGX order preview: uses a proposed quote of UGX 125 per BODA; users can create sample orders and manually simulate payment, reservation, fulfillment, and pre-delivery refund states. The demo treasury inventory is illustrative and not read from the contract.
- No accounts, tenant administration, persistent order database, production payment integration, BODA purchase, live token transfer, sale, swap, or cash-out are implemented.

## Quick start

Requirements: Node.js 18+ and npm. From the project root:

```powershell
npm install
npm test
npm run dev:web
```

Open the local URL printed by the preview server. If port 4173 is occupied, it tries the next available port. Connect MetaMask on Sepolia to view the wallet balance.

For MTN sandbox testing, copy `.env.momo.example` to `.env.momo`, enter sandbox credentials locally, then restart the preview. Never commit or share `.env.momo`. See [MTN MoMo sandbox guide](docs/MTN_MOMO_SANDBOX.md).

## Documentation

- [Development setup and workflows](docs/DEVELOPMENT.md)
- [Architecture and API routes](docs/ARCHITECTURE.md)
- [Security and secret handling](docs/SECURITY.md)
- [Testing and deployment readiness](docs/DEPLOYMENT.md)
- [MTN MoMo sandbox setup](docs/MTN_MOMO_SANDBOX.md)
- [Project status and roadmap](docs/ROADMAP.md)

## Proposed pricing (not active)

The current draft quote is **UGX 125 per BODA**, so UGX 100,000 corresponds to 800 BODA before provider fees. The proposed policy shows the MTN fee separately and adds it to the customer's total. This is an issuer-set proposal, not a market price, guarantee, or peg; no live offer is available.

## Before pushing to GitHub

1. Review [security guidance](docs/SECURITY.md) and confirm `.env`, `.env.momo`, and all private keys remain untracked.
2. Run `npm test` and `npm run compile` locally.
3. Review the complete staged diff before committing. Do not include `node_modules`, `artifacts`, `cache`, local wallet keys, API keys, or RPC credentials.

## Hosting notice

The current preview is for local development. Its server binds to `127.0.0.1`, order and inventory data live only in memory, and its demo API routes have no user authentication. **Do not expose this version as a public hosted service.** Read [deployment readiness](docs/DEPLOYMENT.md) before choosing a host. A private test host still needs access controls, host binding configuration, secret management, and an explicit decision about the sandbox endpoints.

## License

No license has been selected yet. Do not assume this repository grants permission to reuse or redistribute the code until a license file is added.
