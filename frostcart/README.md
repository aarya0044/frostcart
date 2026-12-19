# FrostCart — community group buying & smart ordering (prototype)

Independent coordination layer for group grocery orders. Not affiliated with Blinkit/Zepto/Instamart. No real payments.

## Run
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build
```
Demo login: `demo@frostcart.app` / `demo123` (or click "Try the demo"). All seeded users share password `demo123`
(riya@, karan@, meera@, neha@... `@frostcart.app`; `vendor@frostcart.app` for the vendor view).

**Live demo trick:** open two tabs (log in as different users). Cart changes sync across tabs instantly via the `storage` event.

## Architecture
- `src/data/store.ts` — **localStorage mock backend** (NOT AWS). The UI only calls `api.*` and `useStore()`.
- `src/lib/rewards.ts` — pure logic: tiers, progress, discounts, per-member dues, consolidated list.
- `src/pages`, `src/components` — UI. Committed cart value and payments received are shown separately.

## AWS migration plan (not implemented yet)
| Prototype | AWS |
|---|---|
| `api.register/login` | Amazon Cognito (User Pool; `role` as custom attribute) |
| `api.*` methods | API Gateway (REST) → Lambda (one handler per method, same names/signatures) |
| `State` in localStorage | DynamoDB single table: `PK=GROUP#id, SK=META | MEMBER#uid | ITEM#id | PAY#uid | CYCLE#n`; GSI on `code` and `USER#uid` |
| cross-tab sync | API Gateway WebSocket or AppSync subscriptions + DynamoDB Streams |
| cycle reminders | EventBridge Scheduler → Lambda (notifies host; never auto-orders/charges) |
| hosting | AWS Amplify Hosting |
Swap `store.ts` for an `awsClient.ts` exposing the same `api` shape; set `VITE_DATA_MODE=aws`.

## Implemented
Auth + profile/roles, one-time groups, invite code join, shared cart with Zepto-style **Quick add essentials** & weight-aware auto-price estimator, live progress + host-configurable tiers, group-size & bulk-quantity bonuses, demo coupons (`FROST50`, `SOCIETY5`, `FESTIVE100`, `LOCAL4`), loyalty points, per-member discounted dues, permanent clubs (weekly/monthly, next date, fresh cart per cycle, history + one-click **Repeat** order, pause/leave), host reminders, payment tracking (host confirms, demo UPI link), close/freeze, consolidated list, mark placed, pickup codes + collected tracking, society-only groups, and Local Vendors & Vendor Order Dashboard (`/app/vendors`).

## Not yet implemented (requires AWS backend)
Real backend/auth/realtime (Cognito + API Gateway + Lambda + DynamoDB + WebSockets/AppSync), real-time grocery price APIs (ONDC Buyer APIs / data.gov.in / Partner Vendor Portal), real UPI/payment gateway webhooks, EventBridge scheduled reminders, and password hashing (demo passwords are plain text in localStorage).
