# Mainnet go-live requirements

Sepolia BODA cannot be bridged to mainnet. Going live requires deploying a new BODA contract on the chosen mainnet chain; testnet balances remain on Sepolia. Any migration of testnet holders is a separate snapshot/airdrop decision, and testnet tokens have no real-world value.

## 1. Chain and contract decisions

- Choose the target chain: Ethereum L1 or an EVM L2/other EVM chain. Budget deployment gas and ongoing transfer gas, and confirm wallet/exchange support.
- Complete an independent contract audit/review before the token holds real value. Keep the fixed-supply, no-mint design or re-audit any change.
- Decide the initial owner and treasury: deploy with a multisig or hardware-wallet treasury address as `initialOwner`, not a deployer EOA. The current `scripts/deploy.js` passes the deployer address.
- Decide allocation, vesting, and whether `Ownable` should remain (it currently has no admin functions).

## 2. Keys, deployment, and verification

- Create a new mainnet deployer key. Never reuse the Sepolia key and do not keep a mainnet key in a plain `.env` file.
- Add explicit opt-in mainnet network configuration to `hardhat.config.js` (RPC URL, chain ID, explorer API key).
- Deploy, verify the source on the block explorer, record the new contract address, and test small transfers from the treasury to a controlled wallet.

## 3. Application changes

The app is currently Sepolia-hardcoded:

- `lib/constants.json`: token address and Sepolia chain ID.
- `scripts/treasury.js`: Sepolia chain-ID guard, `SEPOLIA_RPC_URL`, faucet limits.
- `app/components/BodaPreview.js`, `app/admin/treasury-panel.js`, `app/admin/dashboard.js`: chain switching and Sepolia Etherscan links.
- `hardhat.config.js`: Sepolia-only network configuration.

Before mainnet, make chain ID, token address, RPC URL, and explorer URLs environment-driven, update wallet chain switching, disable the test faucet on mainnet, and update docs and copy.

## 4. Legal, compliance, and commercial

- Obtain Ugandan legal/compliance advice on virtual-asset activity, FIA/VASP registration, AML/KYC, consumer disclosures, and tax.
- Finalize terms of service, pricing, fees, refund terms, privacy policy, and data-retention rules.
- Complete MTN production onboarding and verified callbacks/refunds/reconciliation if using MoMo, or choose another approved payment provider.
- Plan liquidity/listing only if trading is intended; a DEX pool requires real liquidity and compliance approval.

## 5. Operations and testnet holders

- Fund the mainnet treasury with native gas and define a distribution plan.
- Set up monitoring/alerting, backups, restore drills, and a key-rotation/incident runbook.
- Decide whether to snapshot/airdrop to Sepolia holders. Filter eligible wallets carefully; do not treat farmed testnet balances as real claims.

The admin Operations page shows these items with their current status alongside the rest of the launch checklist.
