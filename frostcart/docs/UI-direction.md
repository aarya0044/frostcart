# UI direction (draft, not finalised)

Reference: Blinkit-style grocery UI — flat, dense, utilitarian. Blue and white, with one contrast colour.

## Rules
- **Colour:** deep blue (`navy-*`) for structure and primary actions, white cards on a pale blue-grey page (`ice-50`). Amber (`sun-*`) is the *only* highlight, used for savings, discounts and the main call to action. Green (`mint-*`) is for success states only.
- **Flat surfaces:** thin borders, almost no shadow, small corner radius (6–10 px). No gradients, glows, blur or glass effects.
- **No decoration:** no emojis, no decorative icons (icons only where they carry meaning, e.g. nav), no neon colours.
- **No motion for show:** no entrance animations, hover lifts or pop-ups. Loading spinners only.
- **Content first:** prices, quantities and totals are the largest, highest-contrast elements.

## Where it lives
Colours, radii and shadow are tokens in `tailwind.config.js`. Shared pieces are in `src/components/ui.tsx`, `Layout.tsx` and `ProgressCard.tsx`.

## Not yet done
- Product-grid style quick-add (Blinkit-like product cards with image, pack size and an Add / stepper control)
- Sticky cart summary bar on mobile
- Review the remaining screens (Explore, Clubs, Vendors, Profile) for leftover old styling
- Accessibility check on amber-on-blue contrast
