# Hobly torus revision

The original element was a flat SVG ellipse with two text paths. It has been replaced with a real Three.js torus, a perspective camera, physical studio lighting and a generated seamless UV texture. The word `hobly` covers the entire surface, including the inner wall. The rendering uses the original local Outfit 900 font, isolated as `Hobly Torus Texture` so the approved interface typography update does not alter this branded graphic.

The geometry has a broad inflated body, an elliptical tube cross-section and a compound spatial tilt. A separate roll in camera space produces the diagonal silhouette. The opening was widened following the user's additional feedback. At the same 350-pixel render size, the transparent opening grew from 329 pixels in the first 3D iteration to 1,395 pixels in the final pose.

The lime material uses soft reflections, restrained clearcoat and self-shadowing. Two warm, soft compositing shadows follow the key-light direction. The torus overlaps the glass and portrait, extends slightly below the desktop hero, and retains the same mesh, camera, UVs and pose on mobile. Only its CSS size and placement change.

Motion is limited to small, slow changes of tilt, gentle floating and bounded pointer parallax on desktop. Rendering is capped at 30 fps, pauses outside the viewport or in a hidden tab, and stops for `prefers-reduced-motion`. GPU resources and event listeners are disposed on navigation.

`public/assets/hobly-torus-3d.webp` is a 900 × 900 transparent still rendered from the same scene. It appears immediately, then crossfades to WebGL without changing the pose. It remains visible when WebGL is unavailable. The image is a local render, not an AI-generated replacement.

Scope: the torus component, its isolated styles, Three.js dependencies and the replacement of the former SVG. The portrait, wordmarks, navigation, cards, glass, backgrounds and other layouts were preserved.

## Evidence

- `before-desktop.png`, `before-mobile.png`: preserved screenshots of the previous SVG version.
- `first-model.png`, `revised-model.png`, `shadow-model.png`: visual iterations.
- `chromium-desktop.png`, `chromium-mobile.png`: final desktop and mobile composition.
- `webkit-desktop.png`, `webkit-mobile.png`: WebKit comparison.
- `browser-checks.json`: renderer, viewport and error observations.
- `tests/e2e/torus.spec.ts`: viewport integration, reduced motion, pausing and no-WebGL fallback checks.

These are real browser renders. Mobile checks use emulation, not a physical iPhone.

Final checks: production build, ESLint and strict TypeScript passed. All six dedicated browser tests passed (three in Chromium and three in WebKit), including live WebGL in both engines, reduced motion, pausing offscreen, no-WebGL fallback and hero action accessibility at six viewport sizes. No page errors or horizontal overflow were observed in the final desktop/mobile captures.
