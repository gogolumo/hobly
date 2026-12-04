# Hobly typography update

Approved interface fonts: Bricolage Grotesque for headings and DM Sans for body text, navigation, controls, forms and supporting copy. The Hobly SVG logo and the procedural torus texture retain their original artwork. The torus alone still loads the local Outfit 900 face.

The website serves two Latin-subset variable WOFF2 files from `public/fonts/`. They retain the source fonts' weight and optical-size axes. Each is declared with `font-display: swap` and preloaded in the root layout. The iOS app bundles Bricolage Grotesque 600/700 static TTF instances and its existing DM Sans 400/500/600/700 faces. The app bundle includes both original SIL Open Font License texts.

Official sources:

- [Bricolage Grotesque font](https://github.com/google/fonts/blob/main/ofl/bricolagegrotesque/BricolageGrotesque%5Bopsz%2Cwdth%2Cwght%5D.ttf) and [OFL](https://github.com/google/fonts/blob/main/ofl/bricolagegrotesque/OFL.txt)
- [DM Sans font](https://github.com/google/fonts/blob/main/ofl/dmsans/DMSans%5Bopsz%2Cwght%5D.ttf) and [OFL](https://github.com/google/fonts/blob/main/ofl/dmsans/OFL.txt)

The WOFF2 files were generated from those official variable TTFs with fonttools `pyftsubset`, preserving all layout features and Latin, punctuation, currency and arrow glyphs. The Bricolage app instances were generated with `fonttools varLib.instancer` at `opsz=48`, `wdth=100`, `wght=600/700`. The final WOFF2 SHA-256 digests are:

- Bricolage Grotesque: `26713be9e15bb0cda13971cf2981f81ba979de6d4c5ddd405fba52356a234a7a`
- DM Sans: `456a48b34416fd23408a942f0f159d58b22a29f46ffc3f991bfc4d6e5e5b9e33`

## Before and after

| Viewport | Before | After |
| --- | --- | --- |
| Mobile, 390 px | ![Before, mobile](home-before-390.webp) | ![After, mobile](home-after-390.webp) |
| Desktop, 1440 px | ![Before, desktop](home-before-1440.webp) | ![After, desktop](home-after-1440.webp) |

The local `scripts/typography-qa.mjs` check also produces route and width reports plus additional screenshots under ignored `artifacts/typography/`.

## Verification

- 24 public routes checked at 360, 390, 430, 768, 1024, 1440 and 1920 px in Chromium and WebKit, plus signed-in customer, provider and admin screens at mobile and desktop widths: 348 route views, no horizontal overflow, clipped labels or missing font loads.
- Computed heading families all resolve to Bricolage Grotesque; body text resolves to DM Sans. Chromium and WebKit layout shift scores on the home page were 0.0000 at 390 and 1440 px.
- Production build, ESLint, TypeScript, 16 unit tests, 38 Playwright tests across Chromium and WebKit, and the native iOS UI test passed. The iOS 1.2 build was signed, installed and launched on the connected iPhone.
