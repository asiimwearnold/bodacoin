# Changelog

## 1.2.0

### Added

- Role-based admin controls via environment allowlists: `BODA_ADMIN_PRIVY_IDS` (full admin: treasury sends, audit log, all sections), `BODA_SUPPORT_PRIVY_IDS` (support case management and read access), and `BODA_VIEWER_PRIVY_IDS` (read-only admin access). Admin API handlers now enforce allowed roles.
- Admin audit log backed by `boda_admin_audit_log`: treasury transfer submissions/failures and support case updates record actor, role, action, target, and metadata. Admins get an **Audit** section showing recent events.
- Customer support case queue backed by `boda_support_cases`: signed-in users can open cases from `/account` and see their own case status/resolution; admin and support roles can filter cases and update status, priority, assignment, and resolution. A **Support** section was added to `/admin`.
- `GET /api/support/cases` and `POST /api/support/cases` for users; `GET /api/admin/support-cases` and `PATCH /api/admin/support-cases/:caseId` for admins/support; `GET /api/admin/audit` for admins.
- Configurable customer support email via `NEXT_PUBLIC_SUPPORT_EMAIL` and a Support link in the footer/account page.
- Public minimal health endpoint at `GET /api/health` reporting app ID, database, treasury signer, and Sepolia RPC status; it is excluded from the auth redirect for external monitors.
- Admin role display in the dashboard topbar; treasury transfer form is hidden for non-admin roles; viewer/support roles can check treasury transfer status.
- Unit tests for role parsing/access and support case validation.

### Changed

- `/api/admin/overview` includes support cases, audit events (admin role only), current admin role, and user ID.
- Operations checklist now reflects admin roles, support queue, audit log, health endpoint, and support contact status.
- Admin treasury transfer route requires the `admin` role and records audit events for successful and failed attempts.
- Admin Operations page is now data-driven with Complete/Partial/Remaining/External status counts, accurate current-state details, and a dedicated Mainnet go-live requirements panel; added `docs/MAINNET.md` with the full checklist.

## 1.1.0

### Fixed

- Removed calls to an undefined `refreshInventory()` function that caused the customer UI to show an error after every simulated order creation or status update.
- Implemented and exported `getDemoTreasury()` so `GET /api/demo-inventory` no longer crashes; the route now handles database errors consistently.
- Allowed unauthenticated access to `/manifest.webmanifest` and `/icons/*` in the Next.js proxy so the PWA manifest and icons load and the app remains installable.
- Replaced outdated "in-memory / reset on restart" copy and documentation with the actual PostgreSQL persistence behavior.
- Invalid order IDs now return `404` instead of a misleading `503` storage error.
- Blocked invalid MoMo status regressions when MTN temporarily reports `PENDING` after `SUCCESSFUL`.

### Added

- Shared configuration in `lib/constants.json` (token address, quote, order rules, MoMo demo rate) used by the client, server scripts, and admin dashboard.
- Pure server helper modules for validation, order state transitions/counters, and in-process rate limiting, each with Node unit tests.
- Per-user in-process rate limits on order creation, order status updates, and MoMo sandbox requests (HTTP 429 with `Retry-After`).
- Computed demo treasury inventory derived from saved demo orders.
- Request body size pre-checks using `Content-Length`.
- Report-only Content-Security-Policy header; fonts are now self-hosted through `next/font`.
- ESLint flat configuration (`eslint-config-next`) and a GitHub Actions CI workflow.
- Expanded BodaCoin contract tests (decimals, zero-address transfer, approvals/transferFrom, burnFrom, EIP-2612 permit and expiry, no mint function).
- `verify:sepolia` script; mainnet Polygon/BSC deploy scripts and network configs were removed from this Sepolia-only prototype.
- Sepolia treasury transfer flow: signed-in users can request 100 test BODA once per 24 hours per account and recipient via the faucet, and admins can send custom test BODA transfers (up to 1,000,000 BODA) from `/admin`.
- Server-side treasury module (`scripts/treasury.js`) that signs Sepolia ERC-20 transfers only after a chain-ID check and balance validation, records attempts in the `boda_treasury_transfers` table, and checks transaction receipts.
- New API routes: `GET/POST /api/treasury/faucet`, `GET /api/treasury/transfers/:transferId`, and admin-only `POST /api/admin/treasury/transfer`; `/api/admin/overview` now includes treasury wallet status and transfer history.
- Moved `ethers` to production dependencies and documented `BODA_TREASURY_PRIVATE_KEY` (optional fallback to `PRIVATE_KEY`).
- Changelog file.

### Changed

- `last_seen_at` updates are throttled to at most once every five minutes per account.
- Admin customer column "Recipient wallets" is now "Order recipient addresses", matching what the query actually counts.
- Internal navigation uses `next/link`; the account page shows clipboard copy feedback.
- Base and small font sizes were increased and `!important` overrides were removed for readability.
- `dotenv` moved to production `dependencies`.
- MoMo config API now derives its values from the shared constants module.

### Deferred

- Splitting the large `BodaPreview` and admin dashboard client components into smaller components.
- Distributed (multi-instance) rate limiting, enforced (non-report-only) CSP, dependency upgrades for the remaining audit advisories, and production payment/treasury functionality.
