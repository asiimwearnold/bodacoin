# Accounts and wallet access

## Sign-in design

The Next.js app uses Privy for account authentication. The sign-in options are email, phone (SMS), and Ethereum wallet. A user can sign in with any one of these; they can also link another method from `/account`. For email/phone users, the provider is configured to offer an embedded Ethereum wallet when the account has no wallet. Existing MetaMask and other supported Ethereum wallets can be linked.

The server verifies the Privy access-token signature and the token audience against the configured Privy App ID. `proxy.js` protects every page except `/login`; API Route Handlers also verify the session before processing. Demo orders and MTN sandbox payment references/balances are scoped to the signed-in Privy user ID. PostgreSQL stores the Privy ID and first/last-seen timestamps; it does not store email or phone data.

## Configure local development

1. Create an app in the Privy dashboard.
2. Enable email, SMS, and wallet login methods in the app settings. Configure email/SMS delivery and allowed origins for the local URL and your eventual hosted domain.
3. Copy the Privy App ID into the project `.env`:

   ```dotenv
   NEXT_PUBLIC_PRIVY_APP_ID=your-app-id
   ```

4. Restart `npm run dev:web`, then open `/login` and create an account with email, phone, or wallet.
5. Open `/account` and copy your Privy user ID. Add it to `.env` to enable the admin dashboard:

   ```dotenv
   BODA_ADMIN_PRIVY_IDS=did:privy:your-user-id
   ```

   For multiple administrators, separate IDs with commas. Restart the app after changing `.env`.

6. Create a Neon PostgreSQL database, copy its pooled connection string into `.env` as `DATABASE_URL`, and restart the app. The app creates its required tables automatically on the first authenticated API request. Use a separate database for local development and Vercel Preview/Production.

The app deliberately stays locked when `NEXT_PUBLIC_PRIVY_APP_ID` is missing. Set it before starting local development and before building a hosted deployment; changing it requires restarting/rebuilding the app. The App ID is public configuration, not a secret. Keep MTN keys and any future signing credentials server-only.

## What this milestone does not provide

- Privy remains the identity provider. The app persists Privy IDs and account timestamps, not profile/contact details.
- Orders and MTN sandbox payment references/status/demo credits persist in PostgreSQL. Demo treasury values are computed from saved demo orders and are not a chain balance or real BODA inventory.
- `/admin` uses environment-configured admin/support/viewer role allowlists rather than a database permission system or SSO. It reads demo-wide records through admin APIs, and admin actions are recorded in the admin audit log.
- Signed-in users can open and view their own support cases on `/account`; admin and support roles manage the case queue.
- Wallet sign-in or embedded wallet creation does not mean Boda controls or backs the assets. The prototype reads BODA on Sepolia and does not ask the user's wallet to sign or send transactions; test faucet transfers are sent from the server-side treasury wallet.
- Showing multiple tokens needs a supported-chain/token registry and reliable balance/transaction indexing. This is a future wallet-portfolio feature, separate from account sign-in.

See [Security](SECURITY.md) and [Admin dashboard](ADMIN_DASHBOARD.md).
