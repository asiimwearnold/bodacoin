# Development setup

## Requirements

- Node.js 18 or later
- npm
- MetaMask configured for Sepolia for wallet-preview use
- MTN MoMo sandbox credentials only if testing the separate MoMo sandbox panel

## Install

From the project root:

```powershell
npm install
```

## Environment files

For Hardhat network access, copy `.env.example` to `.env` and fill only the values needed for the selected test network:

- `PRIVATE_KEY`: a dedicated test wallet's private key; never use a mainnet treasury key
- `SEPOLIA_RPC_URL`: a Sepolia RPC URL from your provider
- `ETHERSCAN_API_KEY`: optional verification key
- `POLYGON_RPC_URL` and `BSC_RPC_URL`: optional network endpoints; deployment scripts exist, but these networks are not the project's current target

For MoMo sandbox use, copy `.env.momo.example` to `.env.momo` and configure the Collections sandbox subscription key, API User UUID, and API Key. The local web server reads this file at startup. Keep both env files out of Git.

## Common commands

```powershell
npm test
npm run compile
npm run deploy:local
npm run dev:web
```

`deploy:local` uses Hardhat's temporary local network; it is not Sepolia. `deploy:sepolia` submits a transaction to Sepolia and uses the `PRIVATE_KEY` and `SEPOLIA_RPC_URL` from `.env`:

```powershell
npm run deploy:sepolia
```

Do not deploy to Polygon or BSC without separately reviewing the network configuration, contract, wallet, fees, and business purpose.

## Local preview workflow

1. Start `npm run dev:web` from the repository root.
2. Open the printed `http://127.0.0.1:<port>` URL.
3. Select Sepolia in MetaMask and connect to read the token balance.
4. Test the MoMo EUR sandbox card separately if `.env.momo` is configured.
5. Test the UGX order preview with a recipient address. Its status controls are manual simulations and do not trigger payment or token transfer.

Press Ctrl+C in the server terminal to stop it. Restart after changing `.env.momo` so the process reloads the credentials.

## First GitHub handoff

This working folder has not been initialized as a Git repository yet. After reviewing the project and creating an empty repository on GitHub, run:

```powershell
git init
git branch -M main
git add .
git status --short
git diff --cached --name-only
git check-ignore -v .env .env.momo
```

Confirm the staged file list contains no `.env`, `.env.momo`, private key, RPC URL with a secret, `node_modules`, `artifacts`, or `cache`. Then commit and connect the empty GitHub repository:

```powershell
git commit -m "Prepare Boda Coin testnet project"
git remote add origin <your-GitHub-repository-URL>
git push -u origin main
```

If GitHub authentication or the remote setup fails, stop and resolve it before retrying. Never paste credentials or tokens into the repository or chat.
