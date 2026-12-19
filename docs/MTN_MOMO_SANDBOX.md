# MTN MoMo sandbox

## Scope

The MoMo integration is a developer sandbox prototype. It sends Collections RequestToPay and status requests to MTN's sandbox endpoint using the sandbox target environment. It uses EUR and preconfigured test scenarios. It does not use a real subscriber wallet, charge real UGX, prove a UGX order was paid, sell BODA, or transfer tokens.

The sandbox's successful payment updates a PostgreSQL-backed **demo** balance at the illustrative rate of 100 demo BODA per EUR. This is not the proposed UGX price and has no cash or on-chain value. A `SUCCESSFUL` payment status is not allowed to regress to `PENDING` on later status checks.

## Credentials

Create a sandbox API User and API Key using MTN's sandbox provisioning process and subscribe to Collections. Set these variables in `.env.momo`:

```dotenv
MTN_COLLECTION_SUBSCRIPTION_KEY=your_collections_sandbox_subscription_key
MTN_API_USER=your_sandbox_api_user_uuid
MTN_API_KEY=your_sandbox_api_key
```

Never put these in `web/`, commit them, or share them in chat. Restart `npm run dev:web` after changing `.env.momo`.

## Test flow

1. Start the local preview with all three sandbox values configured.
2. Submit a scenario in the MTN MoMo sandbox card.
3. The API's `202 Accepted` means the request was accepted for processing, not that payment completed.
4. Use **Check payment status** to retrieve the final result.
5. A successful result updates only the local demo balance; it does not change the Sepolia token balance.

The form lists successful, pending, rejected, and failed scenarios. Use the test values configured in `scripts/momo-sandbox.js`; never substitute a real user's number.

## References

- [MTN MoMo Developer Portal](https://momodeveloper.mtn.com/)
- [MTN MoMo Open API overview for Uganda](https://www.mtn.co.ug/helppersonal/mtn-open-api/)
- [Sandbox key and API User guide](https://momodevelopercommunity.mtn.com/how-to-59/understanding-momo-open-api-keys-sandbox-and-production-455)

Production onboarding, pricing, fees, permitted use cases, settlement, and refunds require direct confirmation from MTN. Sandbox credentials and endpoints are not production credentials or endpoints.
