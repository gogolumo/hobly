# Hobly Variant 01 integration

Source: `Hobly_Brand_Kit.zip` and `Hobly_Brand_Guide.pdf` supplied by the project owner. The supplied outlined SVG paths are copied unchanged to `public/brand/`.

- Light backgrounds: `/brand/hobly-primary.svg`.
- Orange hero: `/brand/hobly-cream.svg`.
- Dark surfaces: `/brand/hobly-on-dark.svg` is included for reuse.
- App identity: supplied orange H icon at 16, 32, 180, 192, and 512 px, plus separate maskable exports. The optional O mark is not used as the app identity.
- Social preview: `public/brand/preview.png`, composed from the supplied primary SVG and the existing 3D torus render. Regenerate with `node scripts/build-brand-preview.mjs`.
- The torus remains a separate Three.js hero object. Its geometry, texture, animation, and position were not changed.
- Supplied `web/brand-tokens.css` is imported from `src/app/brand-tokens.css`. Existing licensed Outfit/DM Sans files remain the site fonts to preserve the approved page layout; Plus Jakarta Sans is described as proposed in the guide, and no font files were supplied.

`scripts/check-brand.mjs` checks the manifest, static paths, icon dimensions, visible wordmarks, width at 100 CSS px, and horizontal overflow in Chromium and WebKit across desktop/mobile. Screenshots and `checks.json` are in this directory. The baseline screenshots are copied from the pre-integration visual QA.

## Verification, 3 December 2026

- The default Turbopack production build, ESLint, TypeScript, and 15 domain tests passed.
- Brand browser check: 7 routes at 2 widths in each of Chromium and WebKit, 28 route views total, with no page errors or horizontal overflow. All logo and icon requests returned successfully.
- Axe check: home, discover, activity, bundles, Crews, login, registration, checkout, profile, and about at desktop/mobile (20 route views); no violations for the configured WCAG 2 A/AA, 2.1 AA, and 2.2 AA tags. This is automated coverage, not a complete accessibility certification.
- Existing E2E suite on a separate production server with disposable demo data: 25 of 26 passed on the first run; the single Chromium reduced-motion torus timing check passed immediately when rerun alone. The torus code was not changed.
- Production screenshots: `chromium-desktop-home.png`, `chromium-mobile-home.png`, their WebKit equivalents, login screens, and the 404 page. `small-icons.png` enlarges the supplied 16/32 px icons for visual inspection.
