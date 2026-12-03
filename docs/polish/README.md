# Human design polish — 3 December 2026

This pass keeps the approved Variant 01 identity, orange hero, portrait, 3D torus, category artwork, navigation and demo booking model. It improves activity accuracy, plain-language copy, bundle selection, sign-in and checkout.

## Visual comparison

| View | Before | After |
| --- | --- | --- |
| Desktop home | [Screenshot](before-desktop-home.png) | [Screenshot](after-desktop-home.png) |
| Mobile home | [Screenshot](before-mobile-home.png) | [Screenshot](after-mobile-home.png) |
| Desktop builder | [Screenshot](before-desktop-builder.png) | [Screenshot](after-desktop-builder.png) |
| Mobile builder | [Screenshot](before-mobile-builder.png) | [Screenshot](after-mobile-builder.png) |
| Desktop sign-in | [Screenshot](before-desktop-login.png) | [Screenshot](after-desktop-login.png) |
| Mobile sign-in | [Screenshot](before-mobile-login.png) | [Screenshot](after-mobile-login.png) |

The [QA screenshots](qa/) cover 1440, 390 and 360 px widths for home, Discover, pasta detail, registration, builder at 0/2/3 selections, guest and signed-in checkout, sign-in and confirmation. The mobile builder now keeps count, price and the checkout action above the bottom navigation. The full selected-item sidebar remains available in the page.

## Changes

- Replaced dance, pasta, crochet and bouldering activity photos with action-accurate, locally optimized WebP images. See [asset sources and licences](../ASSETS.md#activity-photo-corrections-3-december-2026). These are illustrative stock photos, not partner photos.
- Rewrote user-facing copy in English, keeping “Turn curiosity into a hobby.” on the home hero. Seed activity descriptions now state what people do, what is supplied and what to bring. Dates, ages, languages, prices and availability were not changed.
- Gave Discovery and Extended separate local drafts. The builder checks drafts against published activities, future sessions and live availability; it drops stale picks, limits the bundle to three hobbies and preserves selections when switching tariffs.
- Made the sign-in form primary, with a smaller daisy panel. Checkout names the selected dates and total, states the 24-hour cancellation deadline and makes the demo payment status explicit.
- Adjusted the desktop hero wordmark spacing and the scale and edge highlights of the mobile glass panels while retaining the existing portrait and torus.
- Existing local demo files update only fixture text that still matches the previous seed. Provider-edited copy, accounts, bookings, prices and session data are retained.

## Verification

- `npm run lint`, `npm run typecheck`, `npm test` (16 passing), `npm run build`.
- `npm run test:e2e`: 30 passing across Chromium and WebKit. Covers booking, cancellation, registration, admin/provider boundaries, 3D torus, three-item cap, date change, tariff switching, draft reload and stale drafts.
- `node scripts/qa-polish.mjs`: 33 screenshots; no horizontal overflow, broken visible images or browser console errors at the tested widths.
- Existing `data/demo.json` was backed up locally before migration. Counts remained 49 bookings, 14 profiles and 13 crews; prices remained unchanged. The production server runs at `http://localhost:3000` with the existing local demo store.

The site remains a local demo with illustrative listings and no real payments or confirmed partners.
