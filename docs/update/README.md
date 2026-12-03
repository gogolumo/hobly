# Bundle builder and account polish

This update follows the direct request to improve the three-activity selection, category browsing, and account entry. The attached update pack also describes a broader redesign and seasonal homepage campaigns; those are outside this update's scope.

## Design choices

- The bundle builder now starts with one compact offer statement, followed by two clear plan options. A search field, an image-led category rail, and readable activity cards make it easier to scan and compare choices. Selected activities remain visible in a desktop summary or a mobile tray.
- Discover uses the same visual category language while retaining its existing search, filters, cards and URL routes.
- Login and registration place the fields at the centre of a cream card. The craft photo and daisy support the page without replacing labels or controls. Demo accounts remain available in a collapsed disclosure.
- Prices, session requirements, booking checks, the hero, torus, logo, and other pages retain their existing behaviour and design.

The category and activity patterns were informed by the public [ClassPass search guide](https://help.classpass.com/hc/en-us/articles/204312229-How-do-I-search-for-classes), [Too Good To Go's browsing flow](https://www.toogoodtogo.com/en-us/how-does-the-app-work), and [Shop's discovery guide](https://help.shop.app/en/shop/shopping/discover). The supplied pack's bundle, discover and login screenshots informed the composition. No third-party interface artwork or copy was copied.

## Screenshots

`before/` and `after/` contain desktop (1440 × 900) and mobile (390 × 844) viewport captures for builder, discover, login and registration. Recreate them with `node scripts/capture-update.mjs after` while the site is running.

## Checks

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
- `npm run test:e2e` against an isolated `HOBLY_DATA_DIR`: 30 existing scenarios passed in Chromium and WebKit. Two additional search/category scenarios passed in both browsers.
- Axe WCAG A/AA checks found no violations on builder, discover, login and registration at 1440 px and 390 px.

The craft photograph is illustrative stock media; its source and licence are recorded in `docs/ASSETS.md`.
