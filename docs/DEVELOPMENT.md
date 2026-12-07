# Development setup

## Requirements

- Node.js 20.9 or later (required by the current Next.js version)
- npm
- Privy app configuration for account sign-in and linked Ethereum wallets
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

For MoMo sandbox use, copy `.env.momo.example` to `.env.momo` and configure the Collections sandbox subscription key, API User UUID, and API Key. The Next.js server loads these values from `.env.momo` when its server-side MoMo module starts. Keep both env files out of Git.

Create a Privy app and enable email, SMS, and wallet login. Put its App ID in `NEXT_PUBLIC_PRIVY_APP_ID` in `.env`. Once you sign in, copy your Privy ID from `/account` and put it in `BODA_ADMIN_PRIVY_IDS` to access `/admin`. The account gate applies in local development and production; without the App ID the app redirects to a setup page and stays locked.

## Common commands

```powershell
npm test
npm run compile
npm run deploy:local
npm run dev
```

`deploy:local` uses Hardhat's temporary local network; it is not Sepolia. `deploy:sepolia` submits a transaction to Sepolia and uses the `PRIVATE_KEY` and `SEPOLIA_RPC_URL` from `.env`:

```powershell
npm run deploy:sepolia
```

Do not deploy to Polygon or BSC without separately reviewing the network configuration, contract, wallet, fees, and business purpose.

## Local preview workflow

1. Start `npm run dev` from the repository root.
2. Open `http://127.0.0.1:4173`.
3. Create an account or sign in with email, phone, or an Ethereum wallet.
4. Link a wallet in `/account` if it is not already linked, then read its BODA balance on Sepolia.
5. Test the MoMo EUR sandbox card separately if `.env.momo` is configured.
6. Expand **Test tools** to use the separate MTN EUR sandbox and UGX order simulation. The order status controls are manual simulations and do not trigger payment or token transfer.

Press Ctrl+C in the server terminal to stop it. Restart after changing `.env.momo` so the process reloads the credentials. If port 4173 is busy, run `npm run dev -- --port 4174`.

## GitHub handoff

Check whether this folder is already a Git repository and review its current state before staging files. Do not run `git init` in a folder that already has a repository. Do not assume generated files or local credentials are safe to add:

```powershell
git status --short
git add .
git status --short
git diff --cached --name-only
git check-ignore -v .env .env.momo
```

Confirm the staged file list contains no `.env`, `.env.momo`, private key, RPC URL with a secret, `node_modules`, `artifacts`, or `cache`. If no remote is configured, add the empty GitHub repository as `origin`; then commit and push:

```powershell
git commit -m "Prepare Boda Coin testnet project"
git remote add origin <your-GitHub-repository-URL>
git branch -M main
git push -u origin main
```

If GitHub authentication or the remote setup fails, stop and resolve it before retrying. Never paste credentials or tokens into the repository or chat.
