# Rani ki Vav

The static Gate paints first. Select **Descend** to enter the 3D stepwell and start the synthesized sound. The descent leads from the plateau and four pavilions to the tank and well shaft, then rises toward the shaft opening.

## Setup

Use Node.js 20 or newer and npm.

```sh
npm ci
npx playwright install chromium
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite for local development |
| `npm run build` | Type-check and write the production site to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run test` | Run Vitest once |
| `npm run lint` | Run ESLint |
| `npm run shots -- http://127.0.0.1:4173/ phase-6` | Capture reading mode, the reduced-motion experience and the share dialog at both review sizes |
| `npm run shots -- http://127.0.0.1:4173/ phase-7 after` | Capture the twelve art-direction shots on Medium mobile and High desktop |
| `npm run shots -- http://127.0.0.1:4173/ phase-8` | Capture the final S1–S12 frames at both viewports |
| `npm run og` | Regenerate the 1200×630 social preview from the share-card drawing code |
| `npm run sweep -- http://127.0.0.1:4173/` | Sweep the full camera route in 400 steps and measure Medium and Lite |
| `npm run performance -- http://127.0.0.1:4173/ after` | Run the 4× CPU-throttled Medium and Lite mobile sweep |
| `npm run bench -- http://127.0.0.1:4173/ release-2.1 120` | Record the current production sweep and startup/renderer metrics |
| `npm run sheet -- http://127.0.0.1:4173/ release-2.1` | Create the S1–S12 contact sheet at both review sizes |
| `npm run lighthouse -- http://127.0.0.1:4173/ after` | Run mobile Lighthouse and save HTML and JSON |
| `npm run check:release -- http://127.0.0.1:4173/` | Check Gate first paint, asset budgets, keyboard operation and strict subpath hosting |
| `node scripts/check-niches.mjs http://127.0.0.1:4173/` | Check the eight hotspots, dialogs, and exact scroll restoration in Chromium |
| `node scripts/check-audio.mjs http://127.0.0.1:4173/` | Check the native Web Audio graph, blocked-audio retry, depth response, and visibility handling |
| `node scripts/check-phase6.mjs http://127.0.0.1:4173/` | Check share actions, reading mode, WebGL fallbacks, reduced motion, auto-descend and social metadata in Chromium |
| `node scripts/check-r5b.mjs http://127.0.0.1:4173/` | Check illustrative light grade, cross-section, photo and film modes |

Append `?debug=1&skipGate=1&hud=1&p=0.2&sun=30&quality=medium` to the preview URL to inspect the HUD. `window.__rkv` provides `setProgress`, `setSun`, `setQuality` and `state()` for browser checks.

## Structure

| Path | Contents |
| --- | --- |
| `src/scene/` | Procedural masonry, water, light, reliefs, camera and renderer |
| `src/audio/` | Synthesized layers, mixer and synchronized ripple scheduler |
| `src/state/` and `src/lib/` | Store, native-scroll controls, pure engines and tests |
| `src/ui/` and `src/styles/` | Gate, HUD, dialogs, reading page and design tokens |
| `src/content/` | Approved copy, facts and source credits |
| `public/` | Favicon, generated Open Graph image and robots.txt |
| `scripts/` | Reproducible screenshot and release checks |
| `docs/` | PRD, art direction, progress, change log, and phase reviews |

The build produces the static site in `dist/` and a gzip-sized bundle treemap in `docs/review/phase-8/bundle.html`.

## Deploy to Embarko

Run `npm ci` and `npm run build`, then upload the contents of `dist/` as static files in the Embarko dashboard. The directory containing `index.html` should also contain `assets/`, `og-image.png`, `favicon.svg` and `robots.txt`. A ZIP should have these files at its root. Open the assigned Embarko URL, select **Descend**, and confirm the HUD appears and the sound fades in. Choose **Keep** if Embarko prompts you to retain the deployment, and verify that it is listed in your account.

On iOS Safari, repeat the tap with Silent Mode off, then test with it on to record any difference. Toggle Sound and switch tabs to check that audio fades, suspends, and resumes.

For Android and GPU-accelerated desktop performance verification, open the deployed URL with `?perf=1`, complete the descent and use **Copy report** to save the measured frame and renderer statistics. The local SwiftShader benchmark is a relative comparison. The release archive is `rani-ki-vav-release-2.1.zip`.

Vite builds with relative asset URLs, so the same output also works under a directory path such as `/stepwell/`.

The canonical and social metadata use `https://rani-ki-vav.embarko.app/`. If Embarko assigns a different address, update the absolute URLs in `index.html`, run `npm run og`, and rebuild before uploading.
