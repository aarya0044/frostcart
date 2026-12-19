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
  lib/prices.ts      price estimator + optional live ONDC price lookup (falls back to estimate)
  pages/             Landing, Auth, Dashboard, Explore, GroupDetail, Permanent, Vendors, Profile…
  components/        CartPanel, OrderPanel, PaymentsPanel, ProgressCard, TierEditor, ui…
backend/
  ondc-search/       Lambda skeleton for ONDC price search (not functional yet)
```

Stack: React 18 · TypeScript · Vite · Tailwind CSS · React Router · lucide-react.

## 🛒 Live prices (ONDC)

Goal: when a member types an item, replace the local estimate with a **live price from registered kirana/grocery sellers in the group's pincode** via the ONDC (Beckn) buyer network.

**Status:** frontend wiring done; backend is a skeleton (see [`backend/ondc-search/README.md`](backend/ondc-search/README.md)).

- `src/lib/prices.ts` — `estimatePrice()` shows instantly; `fetchLivePrice()` upgrades it (debounced, cached 5 min). Any failure or missing config silently keeps the estimate.
- Enable with `VITE_PRICE_PROVIDER=ondc`, `VITE_API_BASE_URL=<API Gateway URL>`, `VITE_DEFAULT_PINCODE=<pincode>`.
- ONDC is **not** a plain API-key service: it needs buyer-app registration with the ONDC registry, ed25519 request signing and an async `on_search` callback. Credentials stay in the Lambda (AWS Secrets Manager) — never in `VITE_*` variables, which ship to the browser.

## ☁️ AWS migration plan

| Prototype | AWS |
|---|---|
| `api.register/login` | Amazon Cognito (`role` as custom attribute) |
| `api.*` methods | API Gateway (REST) → Lambda, same names/signatures |
| `State` in localStorage | DynamoDB single table: `PK=GROUP#id, SK=META \| MEMBER#uid \| ITEM#id \| PAY#uid \| CYCLE#n`; GSIs on `code` and `USER#uid` |
| Cross-tab sync | API Gateway WebSocket or AppSync + DynamoDB Streams |
| Cycle reminders | EventBridge Scheduler → Lambda (notifies host; never auto-orders or charges) |
| Live prices | Lambda + DynamoDB price cache + ONDC buyer APIs |
| Hosting | AWS Amplify Hosting |

Swap `store.ts` for an `awsClient.ts` exposing the same `api` shape and set `VITE_DATA_MODE=aws`.

## 🧭 Roadmap / not done yet

- [ ] Real backend: auth, persistence, realtime (Cognito, API Gateway, Lambda, DynamoDB, WebSockets/AppSync)
- [ ] ONDC live prices (onboarding, signed `search`, `on_search` callback, cache)
- [ ] Other price sources: data.gov.in, partner vendor portal
- [ ] Real UPI / payment-gateway webhooks
- [ ] EventBridge scheduled reminders
- [ ] Password hashing (demo passwords are plain text in localStorage)
- [ ] UI refresh
- [ ] Automated tests (rewards/discount logic is pure and a good first target)

## 🤝 Contributing

Work on a feature branch (this one: `feature/ondc-live-prices`), run `npm run build` before pushing, and open a pull request against `main`.
