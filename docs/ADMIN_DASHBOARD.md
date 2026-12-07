# Admin dashboard

The prototype management dashboard is available at `/admin` and can also be opened from the public preview header. It is a read-only view of the local preview service. The navigation includes overview, accounts with demo orders, demo orders, illustrative treasury inventory, and a launch operations checklist.

## What it currently shows

- Privy user IDs associated with demo orders, plus counts of recipient wallets seen in those orders. Contact details are not retrieved into the app.
- Demo order amount, quoted BODA, simulated status, and order creation time.
- Aggregate quote totals, which are not revenue or confirmed payments.
- The in-memory demo treasury counters and the Sepolia contract reference.
- Operational capabilities that still need implementation or approval before a real pilot.

The dashboard reads the admin-only `/api/admin/overview` endpoint. It does not access live MTN payment records, real customer profiles, blockchain treasury balances, or actual token delivery events. State remains in server memory and resets when the process restarts. It cannot edit orders, issue refunds, or change treasury funds.

## Security and production limits

Privy authentication protects `/admin`, and a server-side allowlist in `BODA_ADMIN_PRIVY_IDS` limits access to selected user IDs. This is a prototype admin allowlist, not a full role/permission system. Before using it with actual customer information, implement durable storage, data-retention controls, audit trails, rate limits, monitoring, backups, and a reviewed recovery process.

## Before managing a real business

The operations section is a checklist, not evidence that these controls exist. Real operations will need, at minimum:

- approved production payment-provider access for the intended use case
- a persistent customer and order database with unique, idempotent payment records
- verified payment events, reconciliation, refund and dispute procedures
- customer support and complaint handling
- wallet/treasury controls and independently reviewed token-delivery handling
- documented access roles, privacy practices, retention rules, monitoring, backups, and incident response
- legal, tax, compliance, and partner review for the launch markets

See [Deployment readiness](DEPLOYMENT.md), [Security](SECURITY.md), and [Architecture](ARCHITECTURE.md).
