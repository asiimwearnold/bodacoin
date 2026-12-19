export const OPERATION_STATUS_LABELS = Object.freeze({
  complete: "Complete",
  partial: "Partial",
  remaining: "Remaining",
  external: "External",
});

export const OPERATION_STATUS_CLASS = Object.freeze({
  complete: "op-done",
  partial: "op-demo",
  remaining: "op-missing",
  external: "op-external",
});

export function buildOperationsGroups({ supportEmail = "", treasuryConfigured = false } = {}) {
  return [
    {
      id: "money",
      eyebrow: "MONEY MOVEMENT",
      title: "Payments & reconciliation",
      items: [
        { label: "MTN sandbox", status: "partial", detail: "Sandbox only; EUR test scenarios, no real money" },
        { label: "MTN production account", status: "external", detail: "Requires MTN onboarding and production approval" },
        { label: "Verified payment callbacks", status: "remaining", detail: "Needs signed webhooks, idempotency, and reconciliation" },
        { label: "Refund and dispute workflow", status: "remaining", detail: "Depends on production payment rails" },
        { label: "Daily payment reconciliation", status: "remaining", detail: "Depends on production payment records" },
      ],
    },
    {
      id: "people",
      eyebrow: "PEOPLE & RECORDS",
      title: "Customer operations",
      items: [
        { label: "Account sign-in", status: "complete", detail: "Privy email, SMS, and wallet sign-in" },
        { label: "Persistent preview ledger", status: "complete", detail: "Neon PostgreSQL for orders, sandbox payments, treasury transfers, support cases, and audit events" },
        { label: "Role-based admin controls", status: "complete", detail: "Admin, support, and viewer allowlists with API role checks" },
        { label: "Customer support case log", status: "complete", detail: "User case form on /account and admin/support queue" },
        { label: "Admin audit log", status: "complete", detail: "Records treasury transfer attempts and support case updates" },
        { label: "Privacy and data-retention policy", status: "remaining", detail: "Needs retention rules and pruning tooling" },
      ],
    },
    {
      id: "token",
      eyebrow: "TOKEN OPERATIONS",
      title: "Treasury & security",
      items: [
        {
          label: "Sepolia treasury sends",
          status: treasuryConfigured ? "complete" : "partial",
          detail: treasuryConfigured ? "Treasury wallet configured on Sepolia; faucet and admin sends available" : "Set SEPOLIA_RPC_URL and a treasury key to enable sends",
        },
        { label: "Production treasury signer", status: "remaining", detail: "Needs a multisig/hardware-wallet or KMS signing policy" },
        { label: "On-chain delivery monitor", status: "remaining", detail: "Reconcile treasury Transfer events with saved transfer records" },
        { label: "Independent contract review", status: "external", detail: "Required before the token holds real value; not completed" },
        { label: "Incident and recovery plan", status: "remaining", detail: "Runbook for key compromise, outages, and restore drills" },
      ],
    },
    {
      id: "business",
      eyebrow: "BUSINESS CONTROLS",
      title: "Policies & reporting",
      items: [
        { label: "Uganda legal/payment approval", status: "external", detail: "FIA/VASP, AML/KYC, and payment-provider review" },
        { label: "Price, fees and refund terms", status: "remaining", detail: "Current UGX 125 quote is a draft simulation only" },
        { label: "Customer-facing support contact", status: supportEmail ? "complete" : "remaining", detail: supportEmail || "Set NEXT_PUBLIC_SUPPORT_EMAIL" },
        { label: "Monitoring and alerting", status: "partial", detail: "GET /api/health exists; external uptime monitors and alerts are pending" },
        { label: "Daily operations report", status: "remaining", detail: "Daily summary/export is not built yet" },
      ],
    },
    {
      id: "mainnet",
      eyebrow: "MAINNET GO-LIVE",
      title: "Requirements to leave Sepolia",
      wide: true,
      note: "Sepolia BODA cannot be bridged to mainnet. Going live requires a new contract deployment; any migration of testnet holders is a separate snapshot/airdrop decision. Testnet tokens have no real-world value.",
      items: [
        { label: "Choose target chain and gas budget", status: "remaining", detail: "Ethereum L1 or an EVM L2/other EVM chain; budget deployment and transfer gas" },
        { label: "Independent contract audit/review", status: "external", detail: "Complete a security review before the token holds real value" },
        { label: "Initial owner and treasury setup", status: "remaining", detail: "Deploy with a multisig/hardware-wallet treasury as initialOwner, not a deployer EOA" },
        { label: "Dedicated mainnet deployer key", status: "remaining", detail: "Create a new key; never reuse the Sepolia key or keep a mainnet key in plain .env" },
        { label: "Hardhat mainnet network + deploy script", status: "remaining", detail: "Add explicit opt-in network config, deploy, and verify source on the explorer" },
        { label: "App network configuration", status: "remaining", detail: "Make chain ID, token address, RPC, and explorer URLs env-driven; disable the test faucet" },
        { label: "Legal, tax, and compliance sign-off", status: "external", detail: "Uganda FIA/VASP registration, AML/KYC, terms, and privacy policy" },
        { label: "Production payment/on-ramp flow", status: "external", detail: "MTN production approval plus callbacks, refunds, and reconciliation, or another approved provider" },
        { label: "Treasury funding and distribution plan", status: "remaining", detail: "Fund treasury with native gas, define allocation/vesting, and test small transfers" },
        { label: "Testnet snapshot/airdrop decision", status: "remaining", detail: "Optional: filter eligible Sepolia wallets; do not treat farmed test balances as real claims" },
        { label: "Liquidity/market plan (if trading)", status: "remaining", detail: "A DEX pool or listing needs real liquidity and compliance approval" },
        { label: "Monitoring, backups, and incident response", status: "remaining", detail: "Uptime alerts, treasury monitoring, restore drills, and a key-rotation runbook" },
      ],
    },
  ];
}
