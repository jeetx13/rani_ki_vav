# Rani ki Vav

[**Explore the live experience on Embarko**](https://rani-ki-vav.embarko.app/)

A cinematic, scroll-driven 3D interpretation of Rani ki Vav, the stepwell in Patan, Gujarat. Descend through the pavilions and stairs to the water, then rise through the shaft toward the sky.

## Experience

- Native scrolling guides an authored camera path through a procedural scene.
- Sun controls, depth markers, carving hotspots and source notes invite closer exploration.
- Synthesized sound responds to depth, with synchronized drips and water ripples.
- Reading mode, reduced-motion stills and WebGL fallbacks provide alternate ways through the experience.
- Photo export, sharing, a live cross-section and an optional film descent are available in the interface.

The reconstruction and depth display are illustrative. Scene geometry, textures and audio are generated locally.

## Setup

Use Node.js 20 or newer and npm.

```sh
npm ci
npx playwright install chromium
npm run dev
```

Open the local URL printed by Vite. Select **Descend** to enter the scene and enable sound.

## Build and preview

```sh
npm run build
npm run preview
```

The static production output is in `dist/`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build the static site |
| `npm run preview` | Serve the production build locally |
| `npm run test` | Run Vitest |
| `npm run lint` | Run ESLint |
| `npm run shots -- http://127.0.0.1:4173/ phase-8` | Capture the twelve review shots at both viewports |
| `npm run sheet -- http://127.0.0.1:4173/ release-3.0` | Generate review contact sheets |
| `npm run sweep -- http://127.0.0.1:4173/` | Measure the camera sweep |
| `npm run bench -- http://127.0.0.1:4173/ release-3.0 120` | Measure rendering and startup |
| `npm run performance -- http://127.0.0.1:4173/ after` | Run the throttled mobile benchmark |
| `npm run lighthouse -- http://127.0.0.1:4173/ after` | Run mobile Lighthouse |
| `npm run check:release -- http://127.0.0.1:4173/` | Check production hosting and release budgets |
| `npm run og` | Regenerate the social preview image |

Run browser checks against a running preview. The debug URL `?debug=1&skipGate=1&hud=1&p=0.2&sun=30&quality=medium` exposes `window.__rkv` for scene inspection. On a device, use `?perf=1` to collect a renderer report.

## Project structure

| Path | Contents |
| --- | --- |
| `src/scene/` | Procedural geometry, materials, lighting, camera and rendering |
| `src/audio/` | Synthesized sound and synchronized drip scheduling |
| `src/state/` and `src/lib/` | State, scroll controls and tested utilities |
| `src/ui/` and `src/styles/` | Gate, HUD, dialogs, reading mode and design tokens |
| `src/content/` | Copy, facts and source credits |
| `public/` | Icons, manifest and social preview |
| `scripts/` | Browser checks, benchmarks and capture tools |
| `docs/` | Specification, art direction, progress and release evidence |

## Deploy to Embarko

Run `npm ci` and `npm run build`, then upload the contents of `dist/` as a static site. If uploading a ZIP, place `index.html`, `assets/` and the other built files at the archive root. Vite uses relative asset paths for directory hosting.

The canonical URL and social metadata point to [rani-ki-vav.embarko.app](https://rani-ki-vav.embarko.app/). If the deployment address changes, update the URLs in `index.html`, regenerate the social image with `npm run og` and rebuild.

## Release notes

See the [release 3.0 verification report](docs/review/polish/release-3.0/RELEASE.md), [change log](docs/CHANGELOG.md) and [progress log](docs/PROGRESS.md). Physical-device audio, native sharing and hardware GPU performance still need device verification.
