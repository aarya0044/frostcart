# QA report

Run on branch `feature/ondc-live-prices`.

**Status: sections A and B are fixed (69 tests pass).** Section C photos were improved for potatoes, detergent, noodles and coffee. Section D are known prototype limits that remain by design. The footer email box is still a visual-only form (it says so on the page).

**How it was tested**
- 63 automated tests (`npm test`): discount/tier/coupon maths, bill splitting, price estimator, catalog, and the whole data layer (register, login, groups, cart rules, host-only actions, order lifecycle, recurring cycles). 56 pass, **7 fail, and each failure is a real fault** (section A).
- Every page loaded in a browser at laptop size and at 375 px phone width: console errors, broken images, horizontal overflow, all page text read for spelling.
- `npm run build` (typecheck + production build) passes.
- **Not covered:** I did not click through every button flow (join by invite code, create-group form, vendor assignment, payments screen, pickup codes) in the browser. The data layer behind them is unit-tested, the screens are not.

## A. Faults confirmed by failing tests

| # | Fault | Effect | Fix |
|---|---|---|---|
| A1 | Monthly clubs scheduled on the 31st jump two months (31 Jan becomes 3 Mar) | Wrong next order date | Clamp to the last day of the month in `addCycle` |
| A2 | An empty discount field (NaN) passes tier validation | Group created with a broken tier; discounts become NaN | Reject non-numbers in `cleanTiers` |
| A3 | Editing an item has no price ceiling (addItem caps at ₹1,00,000, update accepts ₹1,000,000,000) | Cart total can be inflated | Apply the same limits and rounding in `updateItem` |
| A4 | Any member, not just the host, can apply or remove the group coupon | A member can change everyone's discount | Host-only `applyCoupon` |
| A5 | Loyalty points are awarded when the order is placed; README says on completed orders | Points awarded for orders never collected | Award in `markCollected` when status becomes completed (once) |
| A6 | "Repeat last order" copies *other members'* items when you had none that cycle | Wrong items in your cart | Only repeat your own saved items |
| A7 | Pressing Repeat twice doubles the cart | Duplicate lines | Skip items already in the cart or ask first |

Also found while testing: the seeded club history has no saved items, so Repeat can never be demonstrated with the demo data.

## B. Problems seen in the running app

| # | Where | Problem |
|---|---|---|
| B1 | Shop | The "% OFF" badges are hidden behind the product photos (only a sliver shows) |
| B2 | Landing, phone | Hero photos shrink to thumbnails and one sits on top of the intro text; header buttons "Log in" and "Start a group" wrap onto two lines |
| B3 | Vendors | Shop addresses are in Bengaluru (Indiranagar, Koramangala, HSR) while the app is set to Pune 411005 |
| B4 | Group page | "1 benefits unlocked": singular/plural not handled |
| B5 | Group page | Progress card says "Next: 5% group discount" but, with the group-size and bulk bonuses, the real next discount is higher, which is confusing |
| B6 | Whole app | Many labels are 10 px uppercase with wide tracking (nav, field labels, badges); hard to read on a laptop |
| B7 | Landing | Several texts use 30–60% opacity (footer legal text, "411005", photo placeholders); low contrast on green |
| B8 | Landing footer | The email box is a dummy (nothing is sent); the "Contact" link points back to the same footer; "Photo credits" opens a raw markdown file |
| B9 | Profile | The "Role" label does not match the other field labels |
| B10 | Landing | Wording nit: "flat's groceries" reads oddly (flatmates'). No spelling mistakes found anywhere else |

## C. Photos

All 25 shop photos and the 4 landing/login photos load and each matches its product. Honest caveats:
- **Potatoes:** a real potato, but sitting on a display stand. Weak.
- **Surf Excel 2 kg:** shows liquid detergent bottles, not powder.
- **Maggi noodles:** dried noodle packs, not instant noodles.
- **Nescafe:** a cup of coffee, not the jar.
- **Brands:** photos are generic (a milk bottle, not Amul).
- Shop photos are 500 px wide, so they will look soft on high-resolution screens; the whole image set is 2.7 MB.
- Photos need attribution; credits are in `public/images/CREDITS.md`.

## D. Known limits (prototype)
- Passwords are plain text in browser storage; anyone can register as host or vendor.
- Data lives in the browser only: "multi-user" works across tabs of one browser, not across devices.
- Live prices are off: the Lambda is a skeleton and the shop uses fixed estimate prices. Pincode 411005 is only used once live prices are connected.
- Fonts load from Google Fonts at runtime.
- Unknown URLs silently redirect to the landing page (no 404 page).
- In development, the Vite server must be restarted when `tailwind.config.js` changes.
