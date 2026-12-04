# Asset sources and prompts

All production media are local in `public/assets/`. The chat reference supplied the visual direction. Its device frames and screenshot were not embedded in the site. Display type uses Bricolage Grotesque; body and interface type use DM Sans. Both are self-hosted as Latin-subset variable WOFF2 fonts from the official Google Fonts repository, licensed under the SIL Open Font License. Their original licenses are in `public/fonts/bricolage-grotesque-OFL.txt` and `public/fonts/dm-sans-OFL.txt`. The isolated torus texture continues to use its original Outfit 900 font and license.

## Original generated images

Tool: built-in `image_gen.imagegen`, not the API/CLI fallback. Generated on 3 December 2026. Transparent alpha was requested and preserved for the portrait, six category objects and still life. Generated PNG originals remain in the session's Codex generated-images directory; project-bound copies were resized and encoded locally as WebP, with an AVIF portrait. These are illustrative images of fictional models and scenes, rather than real partners or participants.

The following are the final prompt specifications. Each asset was generated separately.

| Asset | Prompt |
| --- | --- |
| `hero.avif`, `hero.webp` | Photorealistic transparent cutout portrait for a playful premium hobby marketplace: joyful young adult Mediterranean woman, curly dark brown hair in a messy updo, large gold hoop earrings, chunky vivid tangerine knitted sweater, eyes closed laughing, head tilted back and left, one arm behind her head, waist-up. Warm golden studio light, authentic knit texture, editorial commercial photography, complete hair/arm, genuine transparency. No text, graphics or other objects. Tall 1024×1536. |
| `bundle.webp` | Wide premium studio still-life, transparent: large orange cardboard box facing camera at a slight angle, exact cream italic bold “Hobly” on front, lower third lime and black repeating large circle pattern. Lilac yarn ball front-left, ceramic cup of paintbrushes behind-left, silver/black vintage camera front-right, purple small box with repeating tiny cream h letters behind-right. Soft warm studio light, realistic tactile materials. Landscape 1536×1024, full grouped objects, no badges or UI. |
| `art.webp` | Transparent premium studio photo of three artist paintbrushes fanning upward diagonally and a thick orange paint squiggle squeezed from a small white aluminium tube. Isolated grouped arrangement, purple reflected light, playful tactile editorial quality, no text, square. |
| `cooking.webp` | Transparent premium studio photo of a handmade peach terracotta speckled mixing bowl and steel balloon whisk resting diagonally upward-right from inside the bowl. Full objects, warm golden studio light, no text, square. |
| `crafts.webp` | Transparent premium studio photo of one big lilac yarn ball, detailed soft wool fibres, one loose strand looping around it in the foreground. Warm soft light, no text, square. |
| `music.webp` | Transparent premium studio photo of black/deep-purple over-ear headphones, slightly clockwise, facing camera, padded earcups, rich textures and lilac highlights. Whole object, no text, square. |
| `movement.webp` | Transparent premium studio photo of a lime textured yoga mat loosely rolled at front-left, unrolling toward back-right. Rich texture, warm light, full object, no text, square. |
| `nature.webp` | Transparent macro photo of one white daisy, textured yellow centre, green stem and two leaves, face toward camera, delicate realistic petals and warm sunshine. Full object, no text, square. |
| `crew-running.webp` | Wide authentic lifestyle photo of three diverse young adult friends casually jogging beside each other on a sunny Antwerp riverside park path. Candid laughter, ordinary running clothes, leisurely pace, bright warm afternoon, pale blue sky and soft clouds. Medium-wide full figures, warm film colours, no text/logos. Landscape 1536×1024. |
| `crew-creative.webp` | Wide authentic studio lifestyle photo: close view of three young adults' hands making a collective acrylic painting on a table in an airy sunlit art studio. A brush placing vivid yellow paint on a lavender/pastel-blue canvas, lilac/orange paint pots, tactile real paint, soft cloudy sky through a distant window, welcoming beginner workshop. No faces required, no text/logos. Landscape 1536×1024. |
| `crew-climbing.webp` | Wide authentic lifestyle photo of two young adult beginner climbers at a beautiful outdoor bouldering wall. One person low on the wall safely practising over a crash mat, another smiling beside it. Warm sunlit terracotta/sandstone textures, pastel-blue sky and pale clouds, relaxed warm natural light, full setting. No text/logos. Landscape 1536×1024. |

## Activity stock photography

Downloaded from Unsplash image URLs and saved locally. The [Unsplash licence](https://unsplash.com/license) permits downloading and commercial/non-commercial use. No affiliation, provider endorsement, real attendance or venue identity is implied. Identifiable photos should be replaced with partner-approved originals during onboarding.

Source URL pattern: `https://images.unsplash.com/PHOTO_ID?auto=format&fit=crop&w=1000&q=85`.

| Local file | Source photo ID |
| --- | --- |
| `pottery.webp` | `photo-1493106641515-6b5631de4bb9` |
| `painting.webp` | `photo-1460661419201-fd4cecdf8a8b` |
| `music-photo.webp` | `photo-1510915361894-db8b60106cb1` |
| `yoga.webp` | `photo-1544367567-0f2fcb009e0b` |
| `nature-photo.webp` | `photo-1441974231531-c6227db76b6e` |
| `photography.webp` | `photo-1452587925148-ce544e77e70d` |
| `technology.webp` | `photo-1516321318423-f06f85e504b3` |
| `social.webp` | `photo-1610890716171-6b1bb98ffd09` |
| `running.webp` (retained alternate) | `photo-1552674605-db6ffd4facb5` |

### Activity photo corrections (3 December 2026)

The four files below replace imagery that did not show the advertised activity. They were downloaded from Pexels and resized to 1200 px WebP. The [Pexels licence](https://www.pexels.com/license/) allows website use and modification without required attribution. Credit and direct source links are retained here. These are illustrative stock photos, not Hobly partners, Antwerp venues, or booked participants; no endorsement is implied.

| Local file | Source and author | Subject fit |
| --- | --- | --- |
| `dance.webp` | [Group of People Dancing in a Dance Studio](https://www.pexels.com/photo/group-of-people-dancing-in-a-dance-studio-6926598/) by Pavel Danilyuk | Group practising contemporary movement in a dance studio. |
| `cooking-photo.webp` | [Woman Rolling Dough With Rolling Pin](https://www.pexels.com/photo/woman-rolling-dough-with-rolling-pin-10048680/) by Ron Lach | Hands rolling fresh pasta dough beside a pasta machine. |
| `crafts-photo.webp` | [A Person Crocheting](https://www.pexels.com/photo/a-person-crocheting-7585547/) by Miriam Alonso | Hands using a crochet hook and yarn in process. |
| `climbing.webp` | [Indoor Bouldering Climbing Gym Adventure](https://www.pexels.com/photo/indoor-bouldering-climbing-gym-adventure-40895422/) by Vitaly Gariev | People bouldering without ropes on low indoor walls. |
| `auth-pottery.webp` | [Artisan Woman Crafting Ceramic Pot on Pottery Wheel](https://www.pexels.com/photo/artisan-woman-crafting-ceramic-pot-on-pottery-wheel-36012483/) by Sergio Arreola | Editorial craft scene beside the login and registration forms. Decorative and marked `aria-hidden`; warm brown fallback. |

## Code-native brand assets

The canonical wordmarks in `public/brand/`, favicon, app icons and maskable icons were supplied in `Hobly_Brand_Kit.zip` as approved Variant 01 assets. They replace the initial project-created text wordmark and icons. See `docs/brand/README.md`. The repeating h pattern and glass shapes remain project-created HTML/CSS. The torus is a real Three.js mesh with a procedural UV typography texture. Its transparent 900 × 900 fallback is `public/assets/hobly-torus-3d.webp`, rendered from the same scene. See `docs/torus/README.md`. Three.js uses the MIT licence. Lucide supplies interface icons under its ISC licence. No code or logo artwork from the optional inspiration websites was copied.
