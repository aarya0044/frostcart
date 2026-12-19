# ondc-search Lambda (skeleton — not functional until ONDC onboarding is done)

Serves `GET /prices/search?q=<item>&pincode=<6 digits>` -> `{ price, matchedName, seller }` or `null`.

## Why a backend is mandatory
ONDC has no simple "API key". A buyer app (BAP) must be **registered with the ONDC registry** (staging first),
sign every request with an **ed25519 key pair** (Authorization header), and host a public HTTPS callback
(`/on_search`). Search is **asynchronous**: you POST `/search` to the gateway, sellers answer later by calling your
`/on_search`. So the browser can never call ONDC directly, and secrets must live in AWS Secrets Manager.

## Flow to implement
1. `GET /prices/search` -> check DynamoDB cache (`PK=PRICE#<pincode>#<normalized q>`, TTL ~10 min); return if hit.
2. Build a Beckn `search` (domain `ONDC:RET10` grocery; `location.gps`/`area_code` = pincode; `intent.item.descriptor.name` = q),
   sign it, POST to the ONDC gateway.
3. `POST /on_search` (separate Lambda behind API Gateway) verifies the signature, picks the cheapest matching
   `catalog.providers[].items[]` (`price.value`), and writes it to the cache.
4. The search handler waits briefly (~2-3 s) for the cache to fill, else returns `null` (the frontend then keeps its estimate).

## Needs from the team (blocking)
- ONDC participant onboarding: subscriber ID, unique key ID, signing + encryption key pair, registry environment (staging/preprod/prod)
- A public HTTPS subscriber URL (API Gateway) for `/on_search` and `/on_subscribe`
- Current ONDC retail API spec version to target (check the official ONDC protocol-specs repo; don't rely on this file)
- Decision: integrate directly, or use an ONDC-certified aggregator/seller-app provider that exposes a plain REST API (faster to ship)

Never commit keys. Store in Secrets Manager; the frontend only ever knows `VITE_API_BASE_URL`.
