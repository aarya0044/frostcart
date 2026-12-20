# FrostCart

FrostCart is a group-grocery ordering prototype for friends, flatmates, neighbours, and local communities. It combines individual shopping lists into one shared order, displays discounts that unlock as the group spends more, calculates fair member-level dues, and tracks payment and pickup.

The project is a React and TypeScript application that currently runs entirely in the browser. Group data is stored in `localStorage`, and changes can be synchronized across tabs in the same browser. It is not yet a production multi-user or payment system.

> Independent prototype. FrostCart is not affiliated with Blinkit, Zepto, Swiggy Instamart, ONDC, or any listed retailer.

## Features

- Create one-time grocery groups or recurring weekly/monthly clubs
- Join groups by invite code or society
- Add, edit, and remove personal cart items
- Browse a product shelf with estimated or optional live prices
- Unlock order-value, group-size, and bulk-item discounts
- Configure host-managed reward tiers and apply demo coupons
- Split a closed order by exact member subtotal
- Track payment status and generate member pickup codes
- Repeat previous orders and award loyalty points
- Maintain recurring-club history, pauses, and schedules
- Browse local vendors and use the vendor dashboard
- Demonstrate ONDC-style price lookup through an optional AWS Lambda

## Tech stack

| Area | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Routing | React Router |
| Styling | Tailwind CSS, PostCSS |
| Icons | lucide-react |
| State prototype | Browser `localStorage` with cross-tab storage events |
| Tests | Vitest |
| Optional price service | AWS SAM, Lambda, API Gateway, DynamoDB |

## Repository layout

The application source is inside the nested `frostcart` directory:

```text
frostcart/
  README.md                 This documentation
  frostcart/
    src/
      App.tsx               Application routes
      components/           Shared UI and order components
      pages/                Landing, auth, dashboard, groups, and vendor pages
      data/store.ts         localStorage-backed prototype API
      data/seed.ts          Demo users, groups, and vendors
      data/catalog.ts       Product catalog
      lib/rewards.ts        Tiers, coupons, dues, cycles, and recurring logic
      lib/prices.ts         Estimated and optional live price lookup
    backend/
      ondc-search/          Optional AWS SAM price lookup service
    public/images/          Landing and product images
    docs/                   Architecture, QA, handoff, setup, and design notes
    package.json
```

## Prerequisites

- Node.js 18 or newer
- npm 9 or newer
- A modern browser

SAM and AWS credentials are required only for the optional ONDC price backend.

## Run locally

Open PowerShell in the repository root.

```powershell
cd .\frostcart
npm install
npm run dev
```

Then open `http://localhost:5173`.

To stop the development server, press `Ctrl+C`.

The first start seeds demo users and groups. Browser data is persisted under the `frostcart:v1` localStorage key.

## Demo account

Use:

```text
Email: demo@frostcart.app
Password: demo123
```

Other seeded accounts use the same password:

```text
riya@frostcart.app
karan@frostcart.app
meera@frostcart.app
neha@frostcart.app
vendor@frostcart.app
```

You can also create a local account through the registration page.

## Try the two-tab prototype

1. Start the app and log in as the demo host.
2. Open the dashboard and create or open a group.
3. Copy the group's invite code.
4. Open a second tab and log in as another demo user.
5. Join using the invite code and add items.
6. Return to the first tab and confirm that the cart, member count, and discount progress update.

Updates synchronize only between tabs in the same browser origin. Separate devices do not share this prototype data.

## Available scripts

Run these commands from `frostcart\frostcart`:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Typecheck frontend and backend, then build `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run all 108 Vitest tests |
| `npm run typecheck:backend` | Typecheck the ONDC Lambda TypeScript |

### Build and preview

```powershell
npm run build
npm run preview
```

Vite prints the preview URL, usually `http://localhost:4173`.

## Configuration

Copy the example environment file:

```powershell
Copy-Item .env.example .env.local
```

Restart `npm run dev` after changing environment variables.

| Variable | Default / purpose |
|---|---|
| `VITE_PRICE_PROVIDER` | `estimate` uses the local product estimator. Set to `ondc` to enable the Lambda lookup. |
| `VITE_API_BASE_URL` | API Gateway base URL, for example an AWS SAM `ApiBase` output |
| `VITE_DEFAULT_PINCODE` | Default pincode for price lookup; example: `411005` |
| `VITE_SUBSCRIBE_URL` | Optional Google Apps Script web app URL for footer email sign-ups |
| `VITE_DATA_MODE` | Prototype placeholder for the future AWS data mode |
| `VITE_AWS_REGION` | AWS region placeholder |
| `VITE_COGNITO_*` | Cognito placeholders for future authentication |

Do not place ONDC signing keys or aggregator API keys in `VITE_*` variables. Vite variables are bundled into browser code. Store live-price credentials in AWS Secrets Manager or the Lambda environment.

## Optional live-price backend

The optional price service is in `frostcart/backend/ondc-search`.

Run its tests from the application directory:

```powershell
npm test
npm run typecheck:backend
```

Full deployment instructions are in [backend/ondc-search/README.md](frostcart/backend/ondc-search/README.md).

The service can use:

- `sample` — local fake listings and no network access
- `aggregator` — a selected ONDC technology provider adapter
- `beckn` — direct ONDC/Beckn requests with asynchronous callback handling

The direct ONDC implementation is offline-tested and is not deployed or certified. Real ONDC onboarding requires an approved buyer app, public callback hosting, signing credentials, registry configuration, and certification.

## Application routes

| Route | Page |
|---|---|
| `/` | Landing page |
| `/login` | Demo or account login |
| `/register` | Account registration |
| `/credits` | Image credits |
| `/app` | Member dashboard |
| `/app/explore` | Explore groups |
| `/app/groups/new` | Create a group |
| `/app/groups/:id` | Shared cart and order management |
| `/app/permanent` | Recurring clubs |
| `/app/permanent/:id` | Club schedule and history |
| `/app/vendors` | Local vendor dashboard |
| `/app/profile` | Profile settings |

Unknown routes redirect to `/`.

## How the prototype works

```mermaid
flowchart LR
  Browser["Member / host / vendor browser"] --> UI["React pages and components"]
  UI --> API["Prototype api object"]
  API --> Store["store.ts"]
  Store --> LocalStorage[("localStorage")]
  LocalStorage -.->|"storage event"| Store
  UI --> Rewards["rewards.ts"]
  UI --> Prices["prices.ts"]
```

The UI is designed around an `api.*` object in `src/data/store.ts`. The intended migration is to replace that object with an AWS-backed client while preserving existing method signatures.

## Production migration

The app is explicitly a prototype. Before real use:

- Replace `localStorage` users and passwords with Cognito or another secure identity provider
- Move groups, carts, cycles, payments, and vendors to DynamoDB through API Gateway and Lambda
- Add server-side authorization for host-only actions
- Replace browser storage synchronization with polling, WebSockets, or AppSync
- Use a real payment provider and webhooks; do not store payment-card information
- Deploy the ONDC price lookup and lock CORS/origins to the production domain
- Add privacy terms and consent flows
- Replace demo data and demo credentials
- Add browser-level tests and accessibility testing

The existing `docs/HANDOFF.md` provides an ordered implementation backlog.

## Testing

The suite currently contains 108 tests across:

- Reward tiers and bulk/group bonuses
- Coupons and bill splitting
- Recurring-club schedules
- Price estimation and catalog data
- Authentication, group, cart, and host rules
- Order lifecycle and loyalty points
- ONDC matching and Lambda handlers

Run:

```powershell
npm test
npm run build
```

Both passed in the verified project environment. `build` typechecks the frontend and the backend ONDC TypeScript before creating the Vite bundle.

## Documentation

- [Frontend and project README](frostcart/README.md)
- [Implementation handoff](frostcart/docs/HANDOFF.md)
- [QA report](frostcart/docs/QA-report.md)
- [ONDC direct versus aggregator](frostcart/docs/ONDC-direct-vs-aggregator.md)
- [Email sheet setup](frostcart/docs/email-sheet-setup.md)
- [UI direction](frostcart/docs/UI-direction.md)
- [Image credits](frostcart/public/images/CREDITS.md)

## Known prototype limitations

- Passwords and demo accounts are stored locally and are not suitable for production
- Data is not shared across devices
- Live ONDC prices are disabled until the optional backend is configured
- Payment status is manually tracked; no real money is processed
- The footer email service works locally by storing addresses or optionally through Google Apps Script
- Google Fonts may be loaded from Google at runtime
- Unknown routes redirect to the landing page rather than showing a 404 page

## Contributing

Create a feature branch, keep changes focused, and run the project checks before opening a pull request:

```powershell
npm test
npm run build
```