# Hobly inner page polish

This update responds to the supplied screenshots of the profile, About Hobly page, and the community/steps area near the bottom of home. It uses existing Hobly brand colours, the approved logo and torus render, and existing local activity imagery. No new stock assets or unverified testimonials were added.

- **Profile:** a compact orange welcome scene, real counts for confirmed bookings and saved hobbies, clearer shortcut cards, and a focused details form. Profile editing, role links and sign-out still use the existing actions.
- **About:** an editorial introduction, visual explanation of the three steps, an accurate bundle section, and a visible note that activities and bookings are demonstration data.
- **Home:** the Crew section, four benefits, three step cards and final call to action now share a denser colour and image system. The step cards link to the relevant catalog, activity and Crew pages.

Viewport captures at 1440 × 900 and 390 × 844 are in this directory. The `*-full.png` files show the entire profile and About pages. Recreate them with `node scripts/capture-inner-pages.mjs` while running the site against a disposable `HOBLY_DATA_DIR`.

Checks: production build, ESLint, TypeScript, 16 unit tests, and 34 end-to-end scenarios in Chromium and WebKit passed. Axe WCAG A/AA checks on home, About and profile at both viewport widths found no violations. None of those six views has horizontal page overflow.
