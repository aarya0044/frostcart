# Price lookup Lambda (`/prices/search`)

Given a product name and a pincode, return the cheapest matching in-stock price nearby, or `null`.
The app then keeps its own estimate when it gets `null`, so a failure here never breaks the UI.

```
GET /prices/search?q=Amul%20Taaza%20Milk%201%20L&pincode=411005
200 { "price": 54, "matchedName": "...", "seller": "...", "source": "ondc", "fetchedAt": 1760000000000 }   or   null
400 { "error": "..." }
```

## Layout
| File | What it does | Needs network? |
|---|---|---|
| `src/matching.ts` | pack-size parsing (`1 kg` = 1000 g), name matching, cheapest-offer pick with unit-price scaling | no |
| `src/service.ts` | cache, provider timeout, waiting for async callbacks, never throws | no |
| `src/cache.ts` | `MemoryCache` (tests) and `DynamoCache` (AWS, TTL) | DynamoDB |
| `src/providers/sample.ts` | fake listings so everything runs with no ONDC access (**default**) | no |
| `src/providers/aggregator.ts` | adapter for an aggregator REST API (**edit one function when a provider is chosen**) | yes |
| `src/providers/beckn.ts` | direct ONDC: request signing, search message, callback parsing and verification | yes |
| `src/onSearch.ts` | `POST /ondc/on_search` callback for direct ONDC | yes |
| `src/handler.ts` | the API entry point, reads config from environment variables | |
| `template.yaml` | AWS SAM template: 2 Lambdas, DynamoDB table with TTL, API throttling | |

Pick the provider with the `Provider` parameter: `sample` (default), `aggregator`, `beckn`.

## Run the tests (no AWS needed)
```powershell
npm test                    # from the repo's app folder; includes these tests
npm run typecheck:backend
```

## Deploy
Needs an AWS account and the [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html). From `backend/ondc-search`:
```powershell
sam build
sam deploy --guided          # first time; keep Provider=sample to test the wiring
```
Copy the `ApiBase` output into the frontend `.env.local` (`VITE_API_BASE_URL`) and set `VITE_PRICE_PROVIDER=ondc`.
Set `AllowedOrigin` to the real site URL before going public.

## Using an aggregator
1. Store the API key: `aws secretsmanager create-secret --name frostcart/aggregator-key --secret-string "<key>"`.
2. Open `src/providers/aggregator.ts`. Change **only** the request line and `mapAggregatorResponse` to match the provider's docs. Add a test with one of their real sample responses in `src/service.test.ts`.
3. Redeploy with `Provider=aggregator`, `AggregatorUrl=...`, `AggregatorSecretId=frostcart/aggregator-key`.

## Direct ONDC checklist (not done, nothing here has run against the real network)
The signing, search message and callback parsing are written and unit tested offline against self-generated keys.
Before it can work for real, someone must:
1. Register as a buyer app (BAP) with ONDC (staging first) and get a subscriber id, unique key id and signing keys. Official docs: the ONDC developer guide and [ONDC-Official/ondc-sdk](https://github.com/ONDC-Official/ondc-sdk).
2. Put the signing seed in Secrets Manager (base64 of the 32-byte ed25519 seed) and set `BecknKeySecretId`.
3. Host the public callback URL on a domain you control, and implement ONDC's **`/on_subscribe`** endpoint plus the **site verification file**. ONDC calls these to prove you own the domain; they are *not* implemented here.
4. Confirm against staging: the gateway URL, domain code (`ONDC:RET10`), city code (`std:020` for Pune), core version, and the exact `search` fields their validator expects. Adjust `buildSearch` if the validator complains.
5. Confirm the registry `/lookup` request/response shape in `lookupPublicKey` (used to verify callbacks).
6. Run ONDC's certification/log-submission steps before production.

Signature verification of callbacks is on by default. Only set `VERIFY_SIGNATURES=false` on a private test stack.
