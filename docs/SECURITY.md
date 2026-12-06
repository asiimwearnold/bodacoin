# Security and secrets

## Never commit secrets

Do not commit, paste into chat, or expose in browser code:

- wallet private keys or seed phrases
- `SEPOLIA_RPC_URL` if it contains a private provider key
- MTN subscription keys, API User credentials, or API Keys
- production signing keys or credentials

Keep local credentials in `.env` and `.env.momo`. The example files contain placeholders only. Before the first commit, inspect `git status` and the staged file list; `.gitignore` is a safeguard, not a substitute for review.

If a secret is exposed, revoke or rotate it with the provider and move assets to a safe wallet if the affected key controls funds. Removing a secret from the latest commit does not remove it from Git history.

## Wallet and network safety

- Use a dedicated Sepolia test wallet for development and fund it only with test ETH.
- Never place a mainnet wallet key in this project's `.env`.
- Confirm the network and contract address before a deployment.
- The web preview is read-only for MetaMask; it does not request signatures.
- The current contract has fixed supply; no additional BODA can be minted.

## Hosting safety limits

The local server has no user authentication, authorization, CSRF protections, request throttling, or persistent database. Demo order state is stored in process memory. The server is bound to loopback. Do not change it to listen publicly or deploy it as-is. The MTN API credentials must remain server-side and the sandbox routes should be protected from public abuse even on a private test host.

Production would require a security review, access controls, rate limiting, robust input validation, audit logging, persistent storage, secret manager, secure treasury signing, monitoring, backup and incident-response procedures.
