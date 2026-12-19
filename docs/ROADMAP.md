# Project status and roadmap

## Implemented for development

- Fixed-supply BODA ERC-20 contract and Hardhat scripts
- Sepolia wallet balance preview
- Privy account sign-in, linked wallets, and admin ID allowlist
- Mobile customer layout and installable PWA manifest/icons
- Sample shared-token tenant pages
- MTN MoMo EUR sandbox request and status check
- Local UGX quote and order-state simulation at proposed UGX 125 per BODA
- PostgreSQL persistence for Privy IDs, demo order records, and MTN sandbox request/status/demo-credit records
- Admin account directory and separate sandbox payment ledger
- Simulated order states and demo treasury inventory derived from saved demo orders
- Shared configuration constants, validation/order-state helpers, Node unit tests, ESLint, and a GitHub Actions CI workflow
- In-process per-user rate limits on order, sandbox, and treasury write endpoints
- Sepolia treasury faucet (100 test BODA per 24 hours per account and recipient) and admin treasury transfer panel with on-chain balance and transfer history
- Server-side Sepolia treasury signing with chain-ID guard, transfer persistence, and confirmation status checks
- Role-based admin access (admin/support/viewer), admin audit log, and customer support case queue with user case tracking
- Public minimal health endpoint for hosting monitors and configurable customer support contact

## Not implemented

- Tenant creation, tenant-specific settings, or tenant data separation
- Production-grade order/payment ledger, reconciliation, or on-chain transaction history
- Production MTN credentials, collections, refunds, or settlement reconciliation
- Live UGX pricing, order limits, customer fees, KYC, or user terms
- Production BODA sale, minting, automated order-to-transfer delivery, exchange listing, swap, or cash-out
- Public hosting or production security controls

## Milestones

1. **Repository handoff:** reconcile docs, ensure secrets and generated folders are ignored, add CI checks, run tests and compile, then create the GitHub repository and push.
2. **Private staging and phone trial:** configure a Node host with HTTPS, restrict access, isolate sandbox credentials, test Privy/wallet behavior on phones, and add hosting-level API limits before allowing external testers.
3. **Production-readiness review:** obtain MTN's written position on crypto-related Collections, production fees and settlement; seek Ugandan legal/compliance guidance on the proposed activity, FIA registration and AML/KYC obligations, payment-provider restrictions, consumer disclosures, and tax.
4. **Production architecture:** only after approvals, build verified MTN events, reconciliation, expiring quotes, secure treasury inventory, transaction signing, chain confirmation, refund workflow, monitoring, and audit trails. Current PostgreSQL records are preview records, not a production financial ledger.

The current quote of UGX 125 per BODA is a draft issuer-set price, not a market quote or guarantee. The current order and treasury simulations are not payments or token deliveries. No live launch should be inferred from this roadmap.

## Public guidance to re-check before production

Sources reviewed on 6 December 2026; they are not a legal opinion and must be rechecked before launch:

- [MTN Uganda Open API](https://www.mtn.co.ug/helppersonal/mtn-open-api/) says commercialized products incur transaction fees and API users must comply with relevant regulatory and policy requirements, including KYC and AML.
- [FIA registration notice](https://fia.go.ug/amendment-of-the-second-schedule-to-the-anti-money-laundering-act-cap-118/) says VASPs are required to register with FIA as accountable persons under the Anti-Money Laundering Act.
- [FIA virtual-assets working document](https://fia.go.ug/sites/default/files/downloads/FIA_Virtual_Assets_Working_Document_12th_June.pdf#page=11) describes VASP activities including fiat/virtual-asset exchange and virtual-asset transfers.
- [Bank of Uganda virtual-assets page](https://bou.or.ug/financial_infrastructure_innovation) describes work on a virtual-assets regulatory framework. Obtain current advice on how this applies to the proposed MoMo collection and token transfer model.
