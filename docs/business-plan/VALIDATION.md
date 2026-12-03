# Prototype validation — 3 December 2026

The working local demonstration is available at `http://localhost:3000`. This report distinguishes observed local behaviour from connected integrations and commercial readiness.

## Observed local results

| Check | Result |
| --- | --- |
| Production build | Passed on Next.js 16.5.0 |
| ESLint | Passed, no warnings |
| TypeScript strict check | Passed; duplicate filesystem copies of generated `.next` type files are excluded |
| Domain/signature tests | 15 passed |
| Main browser workflows | 20 passed across Chromium and WebKit |
| Dedicated torus checks after its revision | 6 passed across Chromium and WebKit |
| PostgreSQL migration and assertions | Passed in a disposable local cluster with minimal Supabase Auth stubs |
| Demo reset command | Verified against an isolated temporary data directory |
| Responsive viewports | 1440 × 900, 1280 × 800, 768 × 1024, 430 × 932, 390 × 844, 360 × 800 |
| Large mobile text | Hero headline doubled at 360 px; no horizontal overflow and both actions remained inside the hero |
| Offline navigation | Dedicated offline page shown; booking changes require connectivity |

The customer workflow covers searching/filtering, preparation cards, session selection, checkout, confirmed server-side bookings, refresh persistence and cancellation. Both Discovery and Extended bundles were exercised. Tests cover a real HTTP race for the final place, idempotency, foreign-booking privacy, provider ownership, adult Crew creation/join/leave/capacity, reports, administrator audit entries, favourites, registration, logout, CSRF, empty states, Escape/focus restoration and 404 handling. Live Stripe operations are disabled.

The browser capture report records the requested desktop/mobile section order, two visible hero actions at all six default viewports, no broken images and no page-wide horizontal scroll. Expected failures from deliberately going offline are recorded separately from online errors. Mobile WebKit means emulation; no physical iPhone test has been performed.

The original SVG torus was replaced with a real, UV-textured Three.js model, then adjusted following feedback to widen its opening and add soft shadows. The portrait, wordmarks, navigation, cards and glass were preserved. Current revision evidence is in `../torus/`.

## Accessibility

The final axe scans recorded zero violations for the configured WCAG A/AA tags on desktop Home, mobile Home, Discover and the activity page. Focus restoration, keyboard activation, larger mobile tap targets, reduced motion and offscreen animation pausing were checked. This is an automated/local result, rather than a claim of complete WCAG conformance or a substitute for assistive-technology testing. Initial findings are retained separately in `accessibility-initial.json`.

## Performance

Lighthouse 13.7.0 ran against the production server with its default simulated mobile profile, sequentially without competing browser jobs:

| Page | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | --- | --- | --- |
| Home | 66 | 100 | 100 | 100 | 2.8 s | 1,510 ms | 0.071 |
| Discover | 100 | 98 | 100 | 100 | 0.6 s | 10 ms | 0.001 |
| Activity | 100 | 100 | 100 | 100 | 1.5 s | 10 ms | 0 |

Home does **not** meet the ≥90 performance target in this profile. WebGL/library/shader initialization is a remaining performance concern; the matching static image keeps the torus visible before the live renderer is ready. The scene is lazy loaded, capped at 30 fps and paused offscreen. These scores are measurements of this host and profile, rather than universal guarantees. Full reports and timestamps are in `lighthouse-*.json`; rerun with `npm run audit:lighthouse`.

## Connected and commercial work

The local demo does not need external credentials. SQL migrations, RLS, booking/Crew RPCs, Stripe test intent preparation and signed-event processing are implemented foundations. Signature tests do not create external transactions. Supabase Auth and the connected data adapter still need wiring to the UI; multi-provider payout/reversal/refund flows, payment-aware seat holds and reconciliation also remain implementation work. Adding credentials alone is insufficient. See the connected-mode section in the root README.

No live payments, payouts, real emails, verified commercial providers, actual participants, attendance or demand have been tested or claimed. No public deployment has been performed.

## Business-plan materials

Read inputs: the chat visual reference, `Hobly_Codex_Prompt.md`, and sections 2, 3, 5, 7.2 and 10 of `Hobly_Business_Plan_Group24.docx`. The specifically named Complete version was unavailable. Replacement English sections are in `sections.json`. Six browser screenshots are provided in `figures/`; full-page captures remain alongside this report.

`Hobly_Business_Plan_Prototype_Update.docx` is a separate review copy with the replacement prose and six screenshots. All 18 original tables were checked as unchanged. The source DOCX and financial workbook were preserved.
