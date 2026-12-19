# Admin dashboard

The prototype management dashboard is available at `/admin` and can also be opened from the public preview header. The navigation includes overview, registered accounts, demo orders, MTN sandbox requests, simulated treasury inventory derived from saved demo orders, a support case queue, an admin audit log (admin role only), and a launch operations checklist.

## What it currently shows

- Privy accounts that have accessed an authenticated API, including accounts with no orders. Contact details are not retrieved into the app.
- Demo order amount, quoted BODA, simulated status, and order creation time.
- MTN sandbox request references, status, and simulated BODA credit.
- Aggregate quote totals, which are not revenue or confirmed payments.
- Simulated demo treasury values computed from saved demo orders, and the Sepolia contract reference.
- A Sepolia treasury panel showing the treasury wallet's on-chain BODA and Sepolia ETH balances, a form to send test BODA to a wallet address (admin role only), and recent treasury transfer records with Etherscan links.
- A support queue where admin and support roles can filter cases and update status, priority, assignment, and resolution; viewer roles can read cases.
- An audit log section (admin role only) recording treasury transfer attempts and support case updates with actor, role, action, target, and metadata.
- Operational capabilities that still need implementation or approval before a real pilot.

The dashboard reads the admin-only `/api/admin/overview` endpoint. With `DATABASE_URL` configured, account IDs, demo orders, MTN sandbox payment references/status/credits, and treasury transfer records persist in PostgreSQL. It does not access live MTN payment records, real customer profiles, or production token-delivery events. It cannot edit orders, issue refunds, or move customer funds; the only write action is sending testnet BODA from the Sepolia treasury wallet, which requires `SEPOLIA_RPC_URL` and `BODA_TREASURY_PRIVATE_KEY` (or `PRIVATE_KEY`) on the server. Treasury sends are real Sepolia testnet transactions with no real-world value.

## Security and production limits

Privy authentication protects `/admin`, and server-side allowlists assign roles: `BODA_ADMIN_PRIVY_IDS` (full admin), `BODA_SUPPORT_PRIVY_IDS` (support case management), and `BODA_VIEWER_PRIVY_IDS` (read-only). Route handlers enforce role requirements for treasury transfers and support updates; the dashboard topbar shows the current role. This is an environment-configured allowlist rather than a database permission system or SSO. Before using it with actual customer information, add data-retention controls, host-level rate limits, monitoring/alerting, backups, and a reviewed recovery process.

## Operations checklist and mainnet readiness

The Operations section is a data-driven checklist whose statuses are summarised as **Complete**, **Partial**, **Remaining**, or **External**. It covers payments and reconciliation, customer operations, treasury and security, policies and reporting, plus a mainnet go-live panel. The mainnet panel lists what is required to leave Sepolia: target chain and gas budget, independent contract audit, initial owner/treasury setup, dedicated mainnet deployer key, Hardhat mainnet config and verification, env-driven app network configuration, legal/compliance sign-off, production payment flow, treasury funding/distribution, snapshot/airdrop decision, liquidity plan, and monitoring/backups/incident response. Testnet BODA cannot be bridged to mainnet; see [Mainnet go-live requirements](MAINNET.md).

## Before managing a real business

The operations section is a checklist, not evidence that these controls exist. Real operations will need, at minimum:

- approved production payment-provider access for the intended use case
- a production-grade customer/order ledger with verified, unique, idempotent payment records
- verified payment events, reconciliation, refund and dispute procedures
- customer support and complaint handling
- wallet/treasury controls and independently reviewed token-delivery handling
- documented access roles, privacy practices, retention rules, monitoring, backups, and incident response
- legal, tax, compliance, and partner review for the launch markets

See [Deployment readiness](DEPLOYMENT.md), [Security](SECURITY.md), and [Architecture](ARCHITECTURE.md).
