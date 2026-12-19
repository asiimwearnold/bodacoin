# Mobile access and install

## Current phone support

The customer page has a mobile layout and a small bottom navigation for Wallet, Test tools, and Account. The app has a Next.js web manifest and 192×192 and 512×512 PNG icons. It does not currently include a service worker, offline storage, or native phone features. The Next.js proxy excludes `/manifest.webmanifest` and `/icons/*` from the sign-in redirect so browsers can fetch them before authentication.

## Install the PWA

Installation is for a hosted build, not the current local URL. The local development server binds to `127.0.0.1`, and PWA installation requires a secure HTTPS origin.

1. Deploy the app to a Node.js-capable Next.js host with HTTPS. Static export is not suitable because the app uses Route Handlers.
2. Add the hosted domain to the allowed origins in the Privy app settings. Set the correct `NEXT_PUBLIC_PRIVY_APP_ID` and administrator allowlist in the host environment.
3. Open the HTTPS address on an Android phone in Chrome and sign in. Use Chrome's menu to choose **Install app** or **Add to Home screen** (the exact wording can vary by device/browser).
4. Open BODA from the new home-screen icon and verify sign-in, wallet selection, balance refresh, and the bottom navigation.

On iPhone, open the HTTPS site in Safari and use **Share → Add to Home Screen**. Browser support and installation steps differ; verify Privy login and the wallet connection on the devices you plan to support.

## Offline and security behavior

The PWA can be installed without offline support. Do not cache authentication pages, wallet balances, API responses, order records, or private account data in a service worker. If offline behavior is added later, limit caching to static app assets and show a clear offline state for live account and blockchain information.

## Native Android option later

If a Play Store listing becomes important, evaluate a Trusted Web Activity (TWA) after the hosted PWA is stable. TWA packages the hosted site in a lightweight Android app and requires a verified domain association and app signing. A future TWA or Capacitor Android build can run in cloud CI; this project does not need Android Studio on the current computer for the PWA milestone. A full native or Capacitor app is only justified if BODA needs device features that the web app cannot provide.
