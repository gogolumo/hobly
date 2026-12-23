# Hobly seasonal homepage

Five campaigns use the existing homepage, real catalog, SVG brand assets, Three.js torus, cart and checkout. **Classic** keeps the standard homepage. Small, decorative seasonal accents sit alongside the torus; its branded mesh and texture remain unchanged. This feature changes presentation and curation only; the Discovery Bundle is still **€39.99** (`src/lib/catalog.ts`).

## Run and preview

```bash
npm install
npm run dev -- --port 3001
```

In local development, open one of:

- [Classic](http://localhost:3001/?seasonPreview=default)
- [Christmas](http://localhost:3001/?seasonPreview=christmas)
- [New Year](http://localhost:3001/?seasonPreview=new-year)
- [Better Together](http://localhost:3001/?seasonPreview=better-together)
- [Spring](http://localhost:3001/?seasonPreview=spring)
- [Summer](http://localhost:3001/?seasonPreview=summer)

The menu also lists these local preview links. Preview is a route query parameter for the current inspection only; it does not change the stored user choice. Invalid IDs and any preview request in production render the site's not-found screen. In Next's streamed response that screen can have HTTP 200, so clients should treat the page content as the guard rather than rely on status alone. Regular production visitors have no preview control.

The menu's **Automatic** and **Classic** controls store `hobly-season-mode` as a first-party cookie. Missing, unknown and legacy `Seasonal` values resolve to Automatic. The catch-all route is already dynamically rendered and reads the cookie per request. It resolves the initial theme on the server to avoid a hydration flash. The service worker uses network-first navigation and does not cache themed HTML. An open homepage schedules the next Brussels midnight, recalculates on return to a visible tab, and cancels its timer when the page unmounts. Different cookie sessions receive their own server-rendered state.

## Calendar

All boundaries are **00:00 Europe/Brussels**, inclusive start and exclusive end. The pure resolver in `src/lib/seasons.ts` takes an explicit `Date`; first matching entry in `seasonPriority` wins if future campaigns overlap. Disabled entries are skipped.

| Campaign | Start | End |
| --- | --- | --- |
| Christmas | 1 December | 8 January (following year) |
| New Year | 8 January | 1 February |
| Better Together | 7 February | 15 February |
| Spring | 1 March | 1 June |
| Summer | 1 June | 1 September |
| Classic | All remaining dates | Next campaign |

## Photography and curation

Five transparent editorial cutouts were generated for this implementation using OpenAI image generation, then resized and encoded locally as WebP. No full-page mockups or third-party stock photos are used at runtime. The Christmas evergreen garland comes from the supplied Hobly Seasons Implementation Pack; its wreath containing a baked torus is excluded. Each campaign uses the same scene on desktop and mobile, with the mobile frame clipped and repositioned in CSS. The HTML image has a descriptive alt; the garland and other decorative layers are hidden from assistive technology. Only the active hero image loads at high priority.

| Campaign | Scene/focus | Curation IDs |
| --- | --- | --- |
| Christmas | Three friends in winter knitwear; group on right, mobile faces centered | pottery, pasta, crochet, photography, boardgames |
| New Year | Different cast with notebook and camera; group on right | pottery, painting, guitar, yoga, photography |
| Better Together | Two friends shaping clay; both faces and hands in mobile crop | pottery, pasta, painting, dance, boardgames |
| Spring | Friends with camera and blossoms; fresh green clothing | walk, photography, painting, yoga, bouldering |
| Summer | Friends with camera in summer clothes; warm light | walk, photography, yoga, dance, painting |

The collection filters those IDs through the current published activities and their future sessions with remaining capacity. It shows fewer cards if fewer are available; if none match, it falls back to the available catalog or the Discover link. Prices and activity pages come from the live app state. The seasonal promotion links to the existing builder, except Better Together, which links to Crews. No discounts, credits or new products were added.

## Browser screenshots

The “before” captures use the same typography branch before seasonal changes. The “after” images are real Chromium captures at 1440×900 and 390×844 with reduced motion enabled. Recreate after captures with `node scripts/capture-seasons.mjs` while the local dev server runs on port 3001.

| Mode | Desktop | Mobile |
| --- | --- | --- |
| Classic before | [1440](screenshots/classic-before-1440.webp) | [390](screenshots/classic-before-390.webp) |
| Classic after | [1440](screenshots/classic-after-1440.webp) | [390](screenshots/classic-after-390.webp) |
| Christmas | [1440](screenshots/christmas-1440.webp) | [390](screenshots/christmas-390.webp) |
| New Year | [1440](screenshots/new-year-1440.webp) | [390](screenshots/new-year-390.webp) |
| Better Together | [1440](screenshots/better-together-1440.webp) | [390](screenshots/better-together-390.webp) |
| Spring | [1440](screenshots/spring-1440.webp) | [390](screenshots/spring-390.webp) |
| Summer | [1440](screenshots/summer-1440.webp) | [390](screenshots/summer-390.webp) |

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
HOBLY_BASE_URL=http://localhost:3001 npm run test:e2e
HOBLY_BASE_URL=http://localhost:3002 npm run check:brand
HOBLY_BASE_URL=http://localhost:3002 npm run check:brand:a11y
```

Final results: 20 unit tests and 46 Chromium/WebKit E2E tests passed. The 14 season and torus E2E cases were rerun after the decorative accents and passed. Lint, typecheck, production build, brand checks and brand accessibility checks passed. E2E ran against a separate fresh demo database under `/tmp`; project demo data was not reset. Visual scans cover 320, 360, 390, 430, 768, 1024, 1440 and 1920 CSS pixels in Chromium and WebKit for all six modes, including heading/CTA bounds and horizontal overflow. Browser tests cover mode persistence, preview isolation, collection links, cart persistence, invalid preview, and a clock-driven Brussels midnight/visibility refresh. Two production sessions with different cookies rendered different initial themes, and production preview requests showed the not-found page. These are browser simulator checks; a physical iPhone has not been used for this seasonal change.
