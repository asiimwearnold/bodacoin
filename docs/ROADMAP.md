# Project status and roadmap

## Implemented for development

- Fixed-supply BODA ERC-20 contract and Hardhat scripts
- Sepolia wallet balance preview
- Sample shared-token tenant pages
- MTN MoMo EUR sandbox request and status check
- Local UGX quote and order-state simulation at proposed UGX 125 per BODA
- Illustrative in-memory treasury inventory and simulated reserve/fulfillment/refund states

## Not implemented

- Public tenant accounts or administration
- Persistent orders or inventory
- Production MTN credentials, collections, refunds, or settlement reconciliation
- Live UGX pricing, order limits, customer fees, KYC, or user terms
- BODA minting, sale, transfer delivery, exchange listing, swap, or cash-out
- Public hosting or production security controls

## Milestones

1. **Repository handoff:** review documentation, ensure secrets and generated folders are ignored, run tests and compile, then create the GitHub repository and push.
2. **Private staging hardening:** configure a Node host, restrict access, isolate sandbox credentials, and add protection for API routes before allowing external testers.
3. **Production-readiness review:** obtain MTN's written position on crypto-related Collections, production fees and settlement; seek Ugandan legal/compliance guidance on the proposed activity, FIA registration and AML/KYC obligations, payment-provider restrictions, consumer disclosures, and tax.
4. **Production architecture:** only after approvals, build persistent order records, verified MTN events, reconciliation, expiring quotes, secure treasury inventory, transaction signing, chain confirmation, refund workflow, monitoring, and audit trails.

The current quote of UGX 125 per BODA is a draft issuer-set price, not a market quote or guarantee. The current order and treasury simulations are not payments or token deliveries. No live launch should be inferred from this roadmap.

## Public guidance to re-check before production

Sources reviewed on 6 December 2026; they are not a legal opinion and must be rechecked before launch:

- [MTN Uganda Open API](https://www.mtn.co.ug/helppersonal/mtn-open-api/) says commercialized products incur transaction fees and API users must comply with relevant regulatory and policy requirements, including KYC and AML.
- [FIA registration notice](https://fia.go.ug/amendment-of-the-second-schedule-to-the-anti-money-laundering-act-cap-118/) says VASPs are required to register with FIA as accountable persons under the Anti-Money Laundering Act.
- [FIA virtual-assets working document](https://fia.go.ug/sites/default/files/downloads/FIA_Virtual_Assets_Working_Document_12th_June.pdf#page=11) describes VASP activities including fiat/virtual-asset exchange and virtual-asset transfers.
- [Bank of Uganda virtual-assets page](https://bou.or.ug/financial_infrastructure_innovation) describes work on a virtual-assets regulatory framework. Obtain current advice on how this applies to the proposed MoMo collection and token transfer model.
