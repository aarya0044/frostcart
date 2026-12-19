# 🧊 FrostCart

**Group grocery ordering for friends, flatmates and neighbours.** Combine everyone's list into one order, watch the progress bar unlock bigger discounts together, split the bill fairly, and pick up with a code.

> Prototype. Independent coordination layer — not affiliated with Blinkit, Zepto or Instamart. No real payments are processed.

---

## ✨ Features

| Area | What it does |
|---|---|
| **Groups** | One-time or permanent (weekly / monthly) groups, invite code or link, society-only groups |
| **Shared cart** | Members add, edit and remove their own items; Zepto-style quick-add shelf; weight-aware price estimator |
| **Live progress** | Progress bar updates live as items are added (cross-tab sync in the prototype) |
| **Smart discounts** | Order-value tiers (host-configurable, e.g. ₹2,000 → 3%, ₹3,000 → 5%, ₹5,000 → 8%), group-size bonus (5+ members +2%, 8+ +3%), bulk-quantity bonus (8+ items +1%, 15+ +2%), coupons `FROST50` `SOCIETY5` `FESTIVE100` `LOCAL4` |
| **Bill splitting** | Host closes the order → each member's exact share after discounts; payment tracking (UPI details, mark as paid) |
| **Fulfilment** | Consolidated shopping list for Blinkit / Zepto / Instamart or a local shop; per-member pickup codes (`FC-XXXX`) and collected tracking |
| **Recurring clubs** | Same members each cycle, fresh cart per cycle, order history, one-click **Repeat last order**, loyalty points, host reminders |
| **Local Vendors** | Kirana shops with bulk deals, delivery/pickup options, Vendor Order Dashboard (`/app/vendors`) |
| **Live prices (WIP)** | ONDC-backed real prices by pincode — see [Live prices](#-live-prices-ondc) |

## 🚀 Quick start

```bash
git clone https://github.com/aarya0044/frostcart.git
cd frostcart/frostcart
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build
```

**Demo login:** `demo@frostcart.app` / `demo123` (or click *Try the demo*). All seeded users use `demo123`
(`riya@`, `karan@`, `meera@`, `neha@` … `@frostcart.app`; `vendor@frostcart.app` for the vendor view).

### Try multi-user live updates
The prototype stores data in browser `localStorage`, so use **two tabs of the same browser**:
1. **Tab 1** — log in as the host, create a group, copy the invite code.
2. **Tab 2** — log in as a friend, join with the code, add items.
3. Tab 1's cart total, member count and discount progress bar update automatically.

## 🗂️ Project structure

```
src/
  data/store.ts      localStorage mock backend (api.* + useStore()) — swapped for AWS later
  data/seed.ts       demo users, groups, vendors
  lib/rewards.ts     pure logic: tiers, progress, discounts, per-member dues, consolidated list
  data/catalog.ts    starter product catalog for the shop view
  lib/prices.ts      price estimator + optional live ONDC price lookup (falls back to estimate)
  *.test.ts          Vitest unit tests next to the code they cover
  pages/             Landing, Auth, Dashboard, Explore, GroupDetail, Permanent, Vendors, Profile…
  components/        CartPanel, OrderPanel, PaymentsPanel, ProgressCard, TierEditor, ui…
backend/
  ondc-search/       Price lookup Lambda: sample, aggregator and direct-ONDC providers (tested offline, not deployed)
public/images/       product + hero photos, CREDITS.md
docs/                ONDC comparison, UI direction, QA report
```

Stack: React 18 · TypeScript · Vite · Tailwind CSS · React Router · lucide-react.

## 🛒 Live prices (ONDC)

Goal: when a member types an item, replace the local estimate with a **live price from registered kirana/grocery sellers in the group's pincode** via the ONDC (Beckn) buyer network.

**Status:** frontend wiring done; backend code written and unit tested but not deployed (see [`backend/ondc-search/README.md`](backend/ondc-search/README.md)).

- `src/lib/prices.ts` — `estimatePrice()` shows instantly; `fetchLivePrice()` upgrades it (debounced, cached 5 min). Any failure or missing config silently keeps the estimate.
- Enable with `VITE_PRICE_PROVIDER=ondc`, `VITE_API_BASE_URL=<API Gateway URL>`, `VITE_DEFAULT_PINCODE=<pincode>`.
- ONDC is **not** a plain API-key service: it needs buyer-app registration with the ONDC registry, ed25519 request signing and an async `on_search` callback. Credentials stay in the Lambda (AWS Secrets Manager) — never in `VITE_*` variables, which ship to the browser.

## 🧭 Next steps for the team

See [`docs/HANDOFF.md`](docs/HANDOFF.md): an ordered list of what is done and what remains.

## ⚙️ Configuration

Copy `.env.example` to `.env.local`. All values are optional for local development.

| Variable | Purpose |
|---|---|
| `VITE_PRICE_PROVIDER` | `ondc` turns on live prices (needs the Lambda); default uses the local estimator |
| `VITE_API_BASE_URL` | API Gateway URL for `/prices/search` |
| `VITE_DEFAULT_PINCODE` | Pincode used for live price lookups (`411005`) |
| `VITE_SUBSCRIBE_URL` | Google Apps Script URL that saves footer sign-up emails to a sheet, see [`docs/email-sheet-setup.md`](docs/email-sheet-setup.md) |

## 🏗️ Architecture

### Today: prototype (runs entirely in the browser)

```mermaid
flowchart LR
  U["Member / Host / Vendor<br/>(browser tabs)"] --> UI["React app<br/>pages + components"]
  UI -->|"api.* calls, useStore()"| ST["store.ts<br/>mock backend"]
  ST <-->|"read / write"| LS[("localStorage")]
  LS -.->|"storage event<br/>syncs other tabs"| ST
  UI --> RW["rewards.ts<br/>tiers, bonuses, coupons, dues"]
  UI --> PR["prices.ts<br/>price estimator"]
```

Everything is simulated in the browser, so there is no real multi-user, payment or live price data yet.

### Target: AWS with live ONDC prices

```mermaid
flowchart TB
  subgraph Client["Browser"]
    APP["FrostCart web app<br/>React + Vite"]
  end

  subgraph AWS["AWS (ap-south-1)"]
    AMP["Amplify Hosting<br/>static site"]
    COG["Cognito<br/>sign-up, login, roles"]
    APIGW["API Gateway<br/>REST + WebSocket"]
    LG["Lambda: groups, cart,<br/>payments, cycles"]
    LP["Lambda: /prices/search"]
    DDB[("DynamoDB<br/>groups, members, items, payments")]
    PC[("DynamoDB<br/>price cache, short TTL")]
    EB["EventBridge Scheduler"]
    LR["Lambda: cycle reminders"]
    SM["Secrets Manager<br/>aggregator API key"]
  end

  AGG["ONDC aggregator API"]
  ONDC["ONDC network<br/>local kirana sellers"]

  APP -->|"loads site"| AMP
  APP -->|"sign in, JWT"| COG
  APP -->|"HTTPS + JWT"| APIGW
  APIGW --> LG
  APIGW --> LP
  LG <--> DDB
  DDB -.->|"streams, live updates"| APIGW
  LP <--> PC
  LP -->|"reads key"| SM
  LP -->|"search by pincode"| AGG
  AGG --> ONDC
  EB --> LR
  LR --> DDB
  LR -.->|"notify host"| APIGW
```

Why a backend for prices: the aggregator key must never reach the browser, results are cached to save cost and time, and the app falls back to its local estimate if anything is slow or down.

### Live price flow

```mermaid
sequenceDiagram
  actor M as Member
  participant W as Web app
  participant L as Lambda /prices/search
  participant C as Price cache
  participant A as ONDC aggregator

  M->>W: types "atta 5kg"
  W->>W: shows instant estimate
  Note over W: waits 600 ms, then asks for a live price
  W->>L: GET /prices/search?q=atta 5kg&pincode=411005
  L->>C: lookup
  alt cached and fresh
    C-->>L: price
  else not cached
    L->>A: search by pincode
    A-->>L: seller catalogs
    L->>L: pick cheapest matching item
    L->>C: store with TTL
  end
  L-->>W: price, item, seller (or null)
  W-->>M: shows "Live price" and seller
  Note over W,M: on null or error, the estimate stays
```

### Group order lifecycle

```mermaid
stateDiagram-v2
  [*] --> Open: host creates group
  Open --> Open: members add items, progress and discount update
  Open --> Closed: host closes order
  Closed --> Open: host reopens (only if nothing paid)
  Closed --> Placed: host orders on Blinkit, Zepto, Instamart or a local shop
  Placed --> Completed: every member collects with pickup code
  Completed --> Open: recurring club starts next cycle
  Completed --> [*]
```

### Prototype to AWS mapping

| Prototype | AWS |
|---|---|
| `api.register/login` | Amazon Cognito (User Pool; `role` as custom attribute) |
| `api.*` methods | API Gateway (REST) to Lambda, same names and signatures |
| `State` in localStorage | DynamoDB single table: `PK=GROUP#id, SK=META \| MEMBER#uid \| ITEM#id \| PAY#uid \| CYCLE#n`; GSIs on `code` and `USER#uid` |
| Cross-tab sync | API Gateway WebSocket or AppSync + DynamoDB Streams |
| Cycle reminders | EventBridge Scheduler to Lambda (notifies host; never auto-orders or charges) |
| Live prices | Lambda + DynamoDB price cache + ONDC aggregator (see `docs/ONDC-direct-vs-aggregator.md`) |
| Hosting | AWS Amplify Hosting |

Swap `store.ts` for an `awsClient.ts` exposing the same `api` shape and set `VITE_DATA_MODE=aws`.

## 🧪 Tests

```bash
npm test          # 108 unit tests (Vitest)
npm run build     # typecheck + production build
```

Covers discount tiers, group-size and bulk bonuses, coupons, bill splitting, recurring dates, the price estimator, the product catalog, and the whole data layer (auth, groups, cart rules, host-only actions, order lifecycle, repeat orders, loyalty points). Known faults found by testing are tracked in [`docs/QA-report.md`](docs/QA-report.md).

## 🖼️ Photos

Product and hero photos come from Wikimedia Commons. Credits and licences: [`public/images/CREDITS.md`](public/images/CREDITS.md), also shown in the app at `/credits`.

## 🧭 Roadmap / not done yet

- [ ] Real backend: auth, persistence, realtime (Cognito, API Gateway, Lambda, DynamoDB, WebSockets/AppSync)
- [ ] ONDC live prices (onboarding, signed `search`, `on_search` callback, cache)
- [ ] Other price sources: data.gov.in, partner vendor portal
- [ ] Real UPI / payment-gateway webhooks
- [ ] EventBridge scheduled reminders
- [ ] Password hashing (demo passwords are plain text in localStorage)
- [x] UI refresh (Forest & Sage)
- [x] Unit tests for pricing logic and the data layer
- [ ] Browser-level tests for the screens (join by code, create group, payments, pickup)
- [ ] Pick an ONDC aggregator and implement the Lambda

## 🤝 Contributing

Work on a feature branch (this one: `feature/ondc-live-prices`), run `npm run build` before pushing, and open a pull request against `main`.
