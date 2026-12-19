# Handoff: what is done and what the team must do next

Written for whoever picks this up. The branch is `feature/ondc-live-prices`. The original author is no longer available, so everything needed is here.

## What exists today
- A working **prototype** of the whole app (React + TypeScript + Vite + Tailwind). All data lives in the browser (`localStorage`); there is no server, so nothing is shared between devices yet.
- Group ordering, rewards and coupons, shared cart with a product shop, payments tracking, pickup codes, monthly clubs, vendor view, login/sign-up, "Forest and Sage" design, landing page.
- 108 automated tests (`npm test`) and a clean build (`npm run build`). QA fault list: `docs/QA-report.md` (all fixed).
- A **price lookup Lambda** (`backend/ondc-search`) with a sample provider, an aggregator adapter and a direct-ONDC implementation. Tested offline only. **Not deployed.**
- Footer email sign-up that can write to a Google Sheet (`docs/email-sheet-setup.md`). **Not connected yet.**

Run it: `npm install`, `npm run dev`, open http://localhost:5173. Demo login: `demo@frostcart.app` / `demo123`.

## What is NOT done (in the order I would do it)

### 1. Review and merge this branch (30 min)
Read the diff, run `npm install && npm test && npm run build`, click through the app once, then merge to `main`. The repo is nested one folder deeper than ideal (`frostcart/frostcart/`); we left it alone on purpose. Fixing it is a separate, careful `git mv`.

### 2. Connect the email sign-up to a sheet (10 min)
Follow `docs/email-sheet-setup.md`. Without it, emails typed in the footer are lost.

### 3. Photos: check the rights (1 hour)
The 14 shop photos and 3 landing photos were supplied by the project owner and show real brands (Amul, Lay's, Surf Excel, Nescafe, Parle-G, Tata Tea, Morton). Some look like retailer or stock-site images. Fine for a prototype; **before a public launch** replace them with photos you own or have a licence for, or get brand permission. Other photos are open-licensed from Wikimedia: credits are in `public/images/CREDITS.md` and shown on `/credits`. Keep that page.

### 4. Live prices (days, mostly waiting)
Do these in parallel:
- **Ask 2 or 3 ONDC technology providers for a quote** and the questions in `docs/ONDC-direct-vs-aggregator.md`. No self-serve price API was found, so this needs a conversation. Ask: price per search, pincode search, API format, rate limits, whether prices are live.
- **Deploy the Lambda with `Provider=sample`** to prove the wiring (`backend/ondc-search/README.md`). Put the output URL in `.env.local` as `VITE_API_BASE_URL`, and `VITE_PRICE_PROVIDER=ondc`. Prices will show from the fake list.
- When a provider answers: edit `src/providers/aggregator.ts` (one function), add a test with their real sample response, redeploy with `Provider=aggregator`.
- Or go direct: follow the "Direct ONDC checklist" in the backend README. That is a multi-week process with ONDC (registration, on_subscribe, certification).

### 5. Replace the fake backend with a real one (the biggest job, weeks)
Everything in `src/data/store.ts` (`api.*`) is the seam: each function becomes an API call and the screens stay the same. Target design and diagrams are in `README.md` (Architecture). Suggested order:
1. **Auth first.** Passwords are currently stored as **plain text in the browser**. Move to Amazon Cognito (or another provider) before any real user signs up. This is the most important security item.
2. **Data API and database.** API Gateway + Lambda + DynamoDB. Move group, member, cart, payment, cycle data. Check on the server (not just in the UI) that only the host can apply coupons, edit rewards, assign vendors or mark orders placed. The rules are written in `src/lib/rewards.ts` and `store.ts`; reuse them and keep the unit tests.
3. **Shared updates.** Today tabs sync via a browser event. Use polling first, WebSockets only if needed.
4. **Reminders.** Cycle reminders by email/SMS (EventBridge + SES or SNS).
5. **Payments.** The app only *records* who paid. Real money needs a payment gateway (for example Razorpay or Cashfree) with the member's UPI. Do not store card data. This needs a business account and KYC.
6. **Hosting.** AWS Amplify for the site, a custom domain, HTTPS, and lock `AllowedOrigin` in the Lambda to that domain.
7. Remove `demo123` login and the demo seed data from production builds.

### 6. Legal and trust (before real users)
- Privacy policy and terms pages (the app collects names, emails, addresses/areas). India's DPDP Act applies; get the email consent wording checked.
- Keep the "not affiliated with Blinkit, Zepto or Swiggy Instamart" note.
- Do not call prices "live" until they are.

### 7. More testing
- Browser-level tests (Playwright) for: join with invite code, create group, vendor assignment, payments, pickup. The logic is unit-tested; these screens are not.
- Test on real phones, and run an accessibility check (keyboard use, contrast).
- Add a 404 page.

## Known limits (documented, not bugs)
Plaintext passwords; data only in the browser; prices are estimates until step 4; no 404 page; Google Fonts load from Google at runtime; the Lambda's direct-ONDC path has never talked to the real network.

## Where things are
| Topic | File |
|---|---|
| Rewards math, coupons, cycles | `src/lib/rewards.ts` |
| All app data and actions | `src/data/store.ts`, `src/data/seed.ts` |
| Products and shop | `src/data/catalog.ts`, `src/components/ProductShelf.tsx` |
| Price client (frontend) | `src/lib/prices.ts` |
| Price Lambda | `backend/ondc-search/` |
| Design tokens | `tailwind.config.js`, `src/index.css`, `docs/UI-direction.md` |
| Config options | `.env.example`, README "Configuration" |
