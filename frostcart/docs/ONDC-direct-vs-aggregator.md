# Live prices: direct ONDC vs. an aggregator — decision note

**Goal:** show live kirana/grocery prices by pincode when a member adds an item to the shared cart.

**Important:** ONDC has no "API key". A direct integration means becoming a registered ONDC *buyer app*. An **aggregator** (sometimes called a "technology service provider" or "buyer-app-as-a-service") is a company that is already registered and exposes a simpler API to us.

> This comparison is from general knowledge of how ONDC/Beckn works. Aggregator names, pricing and terms were **not** verified. Get written answers from each provider before deciding.

## Side by side

| | **Direct ONDC (our own buyer app)** | **Aggregator / certified provider** |
|---|---|---|
| What it is | We register FrostCart as a buyer app (BAP) on the ONDC network | We call a provider's REST API; they handle ONDC |
| Onboarding | Registry registration (staging → pre-prod → prod), signing + encryption keys, compliance/testing | Sign up, get an API key, start in sandbox |
| Time to first live price | Weeks to months | Days to a couple of weeks |
| Engineering work | Large: Beckn protocol, ed25519 request signing, public `/on_search` callback, async handling, catalog normalisation | Small: one authenticated REST call from our Lambda |
| Backend needed | Lambda + API Gateway callback + DynamoDB cache (mandatory) | Lambda proxy + cache (to hide the key and control cost) |
| Cost | Network participation/onboarding costs possible; we run more infra | Usually per-call or monthly fee; less infra |
| Control | Full: raw catalogs from every seller, our own matching and ranking | Limited to what their API returns (fields, coverage, rate limits) |
| Data coverage | Whole ONDC network in the pincode | Depends on provider; may be a subset |
| Lock-in / risk | Low lock-in, high effort | Dependent on one vendor's uptime, pricing and terms |
| Maintenance | We track ONDC spec changes | Provider tracks them |
| Fit for a hackathon / prototype | Poor | **Good** |
| Fit for long-term product | **Good** | Fine, and we can migrate later |

## Questions to ask any aggregator
1. Does the API support **grocery search by pincode** and return **price, pack size, seller**?
2. Is there a free sandbox, and what do production calls cost?
3. Rate limits, expected latency, uptime commitments?
4. Can we **show/cache** prices, and for how long? Any attribution requirements?
5. Do prices reflect real seller catalogs, or sample data?
6. Can we later **export our integration** to direct ONDC?

## Recommendation
Start with an **aggregator** to get live prices working quickly, behind our own `/prices/search` Lambda. The frontend (`src/lib/prices.ts`) and that Lambda contract stay the same, so we can swap in direct ONDC later without touching the UI.

Choose **direct ONDC** instead only if the team has the time for registry onboarding and wants full catalog control from day one.

## Decision
- [ ] Aggregator — provider: ____________
- [ ] Direct ONDC
- Default pincode: ____________

---

## Update after research (Dec 2026)

Searching for a ready-made "price search by pincode" aggregator found **no verifiable self-serve product**. What exists:
- **ONDC itself** is the Beckn protocol: a signed `search` goes to the gateway and sellers answer **asynchronously** with `on_search`. The official reference code is [ONDC-Official/ondc-sdk](https://github.com/ONDC-Official/ondc-sdk); staging, pre-prod and production each have their own registry and gateway.
- **Technology service providers (TSPs)** such as agencies that build ONDC buyer apps (for example the STS Buyer App case study, Webkul, Orion Soft). These are custom-build or partner-led services, not public price APIs. Prices, terms and API shape are unknown until you talk to them.

So "pick an aggregator" is really **"get a quote from two or three providers"**; none can be chosen on documentation alone.

### Recommended plan
1. **Build the Lambda against our own adapter interface now** (`searchPrices(query, pincode)` returns offers). Cache, matching and unit normalisation do not depend on the provider.
2. **Start ONDC staging onboarding and, in parallel, ask 2-3 TSPs** the questions in this document. Whichever answers first becomes the adapter.
3. Keep the estimate as the fallback, so the app works the whole time.

### How the real Lambda is written
`GET /prices/search?q=&pincode=`
1. Validate input (3+ characters, 6-digit pincode). Lock CORS to the site's origin; add API Gateway throttling.
2. Look up DynamoDB cache `PRICE#<pincode>#<normalised query>` (TTL about 10 minutes). Return on a hit.
3. Call the provider adapter with a 2.5 second timeout:
   - **Aggregator adapter:** one authenticated REST call; the key comes from Secrets Manager.
   - **Direct adapter:** build a Beckn `search`, sign it (ed25519), POST to the gateway. A second Lambda receives `on_search`, verifies the signature, and writes offers to the cache. The search Lambda waits briefly for the cache; if nothing arrives it returns `null` and the next request finds the cached result.
4. Normalise offers (convert pack sizes to a common unit), keep items whose name matches the query, pick the cheapest in stock, and return `{ price, matchedName, seller }`.
5. Never log personal data; on any error return `null` so the app keeps its estimate.

Tests: matching and unit normalisation are pure functions (unit-tested); the adapters are tested with recorded sample responses.
