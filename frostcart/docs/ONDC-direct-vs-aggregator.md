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
