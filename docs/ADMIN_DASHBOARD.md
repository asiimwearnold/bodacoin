# Admin dashboard

The prototype management dashboard is available at `/admin` and can also be opened from the public preview header. The navigation includes overview, registered accounts, demo orders, MTN sandbox requests, illustrative treasury inventory, and a launch operations checklist.

## What it currently shows

- Privy accounts that have accessed an authenticated API, including accounts with no orders. Contact details are not retrieved into the app.
- Demo order amount, quoted BODA, simulated status, and order creation time.
- MTN sandbox request references, status, and simulated BODA credit.
- Aggregate quote totals, which are not revenue or confirmed payments.
- Illustrative demo treasury values and the Sepolia contract reference.
- Operational capabilities that still need implementation or approval before a real pilot.

The dashboard reads the admin-only `/api/admin/overview` endpoint. With `DATABASE_URL` configured, account IDs, demo orders, and MTN sandbox payment references/status/credits persist in PostgreSQL. It does not access live MTN payment records, real customer profiles, blockchain treasury balances, or actual token delivery events. It cannot edit orders, issue refunds, or change treasury funds.

## Security and production limits

Privy authentication protects `/admin`, and a server-side allowlist in `BODA_ADMIN_PRIVY_IDS` limits access to selected user IDs. This is a prototype admin allowlist, not a full role/permission system. Before using it with actual customer information, add data-retention controls, audit trails, rate limits, monitoring, backups, and a reviewed recovery process.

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
