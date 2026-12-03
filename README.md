# Hobly

A responsive Antwerp hobby marketplace prototype, built from the supplied Hobly visual reference. The working local demo includes discovery, preparation cards, single-session bookings, three-hobby bundles, adult Crews, customer accounts, provider tools and moderation.

## Run locally

Requires Node.js 22.9+ and npm. Verified here with Node 26.10.0.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3000**. A configured `.env.local` is already present in this workspace. The current preview runs with `npm start` after a production build.

```bash
npm run build
npm start
```

The demo requires explicit `HOBLY_DEMO_MODE=true`. It seeds itself on the first request. No Supabase or Stripe account is needed for the local demo. No real payment details, email delivery or reservations are used.

## Try it

At `/login`, choose a clearly labelled demo profile:

| Profile | Role | What to try |
| --- | --- | --- |
| Alex | Customer, 18+ | Book a first try, build either bundle, save a hobby, join or create a Crew |
| Jamie | Customer, under 18 | Book eligible activities; verify that 18+ activities and Crew participation are refused |
| Robin | Provider | `/provider/dashboard`: own listings, dates, prices, capacity, bookings and demo subscription |
| Morgan | Administrator | `/admin`: providers, users, listings, Crews, reports, bookings and audit log |

Additional fixture profiles `other` and `provider-2` are available through the demo API for isolation tests. All demo identities are fictional. Test profile birth dates reflect the December 2026 prototype. A declared date of birth is not identity verification.

1. `/discover` → filter or search → open `/activities/pottery`.
2. Read the First-Try Card, select a date, add to the bag and continue to checkout.
3. Sign in, accept the demo terms and confirm. Find the reference in `/bookings`; reload and cancel if eligible.
4. `/bundles/build` → pick three different hobbies and one date each → checkout for €39.99. Extended requires two dates per hobby and costs €74.99.
5. `/crews` → open a group → join, leave or report. `/crews/create` lets adult accounts create a group.

## Data and business rules

The local server persists its state in `data/demo.json`. File permissions are restricted. Each operation takes an exclusive filesystem lock and writes through an atomic rename. This supports concurrent requests on one local filesystem and survives normal process restarts. It is not a distributed/serverless database. If the process is forcibly killed while holding a lock, stop the server before removing the orphan `data/store.lock` directory.

Prices, age limits, role checks and capacity are checked on the server. Booking requests reserve every selected session together or reject the whole order. Idempotency keys prevent duplicate orders. Cancellation restores capacity and applies to the whole booking until 24 hours before its first visit. Each visit keeps a price, title, provider and date snapshot. Bundle cents are allocated deterministically, and their sum matches the order total. Demo transactions involve no actual payment or refund.

Dates are seeded relative to the first run, and displayed in `Europe/Brussels`. Form inputs account for winter/summer time and reject the nonexistent hour during the spring clock change. Use `HOBLY_TEST_NOW=2026-12-03T10:00:00.000Z` before resetting for predictable fixture dates.

```bash
# Removes all local demo accounts, bookings, favourites and changes.
HOBLY_DEMO_MODE=true npm run demo:reset
```

The next request recreates fixtures. To clear a browser's bag and bundle draft too, remove `hobly-cart` and `hobly-bundle-draft` from local storage. Sessions in other tabs are revoked by resetting the server data.

First Try prices are €8–20. Discovery is €39.99 and Extended is €74.99. Provider basic listings are free; demo subscription plans are €14.99/month introductory and €39.99/month standard. Commission is 15% of **completed** booking value. Dashboard earnings exclude processing fees and taxes. GMV, commission and provider earnings are shown separately and derived from demo records; they are not real sales. Source of truth: `src/lib/catalog.ts`.

## Checks and evidence

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium webkit
# Start the local server in a separate terminal first.
npm run test:e2e
npm run capture
npm run check:brand
npm run check:brand:a11y
npm run audit:a11y
# Requires a local Chrome/Chromium installation; run without competing browser jobs.
npm run audit:lighthouse
# Optional: requires local PostgreSQL command-line binaries.
npm run test:postgres
```

PostgreSQL checks create a disposable cluster, apply the migration with minimal Supabase Auth stubs, test actual SQL and RLS, and shut the cluster down. They do not connect to your existing databases. E2E tests use the server on port 3000 and mutate labelled demo fixtures; reset after running them if you want a clean presentation.

See [the validation report](docs/business-plan/VALIDATION.md), [browser checks](docs/business-plan/browser-checks.json), screenshots in `docs/business-plan/`, and six document-ready images in `docs/business-plan/figures/`. Mobile Safari coverage means **Playwright WebKit emulation**, rather than a physical iPhone test. Automated accessibility findings complement, and do not replace, manual assistive-technology testing.

The official Hobly Variant 01 identity uses the supplied outlined SVG wordmarks, H-based favicon and PWA icons, and the guide's orange/cream/lime/purple/ink tokens. The 3D torus remains separate from the wordmark. See [brand assets and before/after screenshots](docs/brand/README.md). Set `NEXT_PUBLIC_SITE_URL` to the final public origin when publishing so social previews resolve correctly.

The app includes keyboard-operable controls, native modal dialogs with focus restoration, reduced-motion handling, mobile navigation with safe-area spacing, a PWA manifest and app icons. The service worker caches static media/fonts and a dedicated offline page. Navigation requests use the network; failed navigation shows the offline page. Personal pages, authenticated responses and booking mutations are not put in a shared cache. Saving changes requires connectivity.

## Implementation

Next.js App Router, React, strict TypeScript, Tailwind 4 plus custom CSS, Zod, Lucide, local server persistence, Supabase SDK, Stripe SDK, Playwright and Node's test runner. Raster assets are independent files; the page is real HTML, CSS and interactive React. Glass, the typographic torus, patterns and icons are separate code layers. The torus now uses a real Three.js mesh, a seamless UV typography texture, soft shadows and restrained spatial motion. It preserves a matching local still when WebGL is unavailable; see [the torus revision](docs/torus/README.md). The original reference is not used as a webpage background.

| Location | Responsibility |
| --- | --- |
| `src/components/Hobly.tsx` | Responsive views and interactions |
| `src/app/brand-tokens.css` | Supplied Variant 01 palette and proposed UI type token |
| `src/app/globals.css` | Layouts, accessible color shades and motion |
| `src/components/Brand.tsx` | Supplied SVG wordmarks in the hero, header, footer and loading states |
| `src/lib/seed.ts` | Fictional Antwerp catalogue and relative session dates |
| `src/lib/rules.ts` | Shared pricing, eligibility and booking validation |
| `src/lib/service.ts` | Server operations, ownership, authentication and role checks |
| `src/lib/store.ts` | Local atomic transaction adapter |
| `src/lib/connected.ts` | Supabase and Stripe test integration boundary |
| `supabase/migrations/` | PostgreSQL foundation, RLS and atomic booking RPCs |
| `tests/` | Business rules, signatures, browser flows and SQL assertions |

Local registration always creates a customer, hashes passwords with salted scrypt and uses an opaque HTTP-only session cookie. Demo role selection only works in explicitly enabled demo mode. No service credentials are shipped to the browser. The demo is intended for local evaluation, not public production hosting.

## Connected mode: implemented foundation and remaining work

The **fully working booking experience uses the local demo adapter**. Supabase Auth is not yet wired to the browser sign-in screens or the view-state adapter. Merely adding environment variables does not turn the demo into a commercial app. With demo disabled, local mutations fail closed.

Prepared and locally checked:

- PostgreSQL schema covering profiles, providers, venues, categories, activities, sessions, bookings/items, bundles/items, payments/events/refunds, favourites, Crews/membership, subscriptions, reviews, reports and audit records.
- RLS, trusted customer-profile creation, immutable client roles, customer booking isolation, provider ownership and service-only mutation boundaries.
- SQL RPCs for atomic demo confirmation, idempotency, cancellation and adult Crew creation/join/leave.
- Stripe test-only PaymentIntent creation from an authenticated Supabase user's server-side order snapshot, with single-provider destination charges and multi-provider transfer groups.
- Raw-body webhook signature verification, transactional event deduplication, amount/currency/intent matching and monotonic payment transitions. A browser redirect never marks a payment paid.
- Live Stripe secrets and live events are refused. The local demo never calls the payment endpoints.

Still to implement and verify with dedicated test accounts:

- Connect Supabase Auth sessions and the PostgreSQL data adapter to all UI operations; use trusted onboarding for provider/admin roles.
- Connect provider onboarding and confirm test account capabilities. Complete multi-provider transfer release, reversal and partial-refund accounting, authenticated refund requests and subscription billing webhooks.
- Add payment-aware seat holds, expiry/reconciliation and late-event recovery before a paid checkout. The current SQL confirmation RPC is explicitly a **demo** RPC, rather than a paid reservation state machine.
- Complete connected moderation/audit procedures and full database integration tests under Supabase's actual Auth environment.

Configure the names in `.env.example` through local environment files or hosting settings. Never commit secrets. Apply the migration to a dedicated Supabase test project with the Supabase CLI, then verify RLS using separate accounts. Stripe event signature tests here do not create an external payment. A future test listener can use:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Reference documentation: [Next.js](https://nextjs.org/docs/app), [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Stripe webhooks](https://docs.stripe.com/webhooks).

For Vercel, import the Next.js repository, set environment variables, use `npm run build`, and connect the persistent PostgreSQL adapter **before** enabling account or booking mutations. Filesystem demo state is unsuitable for Vercel's ephemeral instances. No deployment, real email, live charges or payouts have been performed.

Before a commercial pilot, the team must settle verified listings and agreements, appropriate age verification, community opening criteria, support contact/retention policies, refunds and consumer terms, processing-fee allocation, tax/VAT treatment, payout rules, insurance and IP assignment. `HOBLY_CREWS_ENABLED=false` disables local Crew participation while keeping read-only browsing available.

## Input materials and assets

Read: the chat's desktop/mobile visual reference, `Hobly_Codex_Prompt.md`, and sections 2, 3, 5, 7.2 and 10 of `Hobly_Business_Plan_Group24.docx`. The specifically named `Hobly_Business_Plan_Complete.docx` was unavailable; the Group 24 version was used. The original document and financial workbook are untouched.

See [asset sources and generation prompts](docs/ASSETS.md). Eleven original raster images were created with the built-in image generator and saved locally. Stock activity photos and open font licences are documented. The revised business-plan copy and English replacement sections are in `docs/business-plan/`.
