# Rani ki Vav

The static Gate paints first. Select **Descend** to enter the 3D stepwell and play a brief 220 Hz tone. Phase 3 follows the plateau and four pavilions to the tank and well shaft, then rises toward the shaft opening.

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
| `npm run shots -- http://127.0.0.1:4173/ phase-4` | Capture S7, the niche card and the closing card at both review sizes |
| `npm run sweep -- http://127.0.0.1:4173/` | Sweep the full camera route in 400 steps and measure Medium and Lite |
| `node scripts/check-niches.mjs http://127.0.0.1:4173/` | Check the eight hotspots, dialogs, and exact scroll restoration in Chromium |

Append `?debug=1&skipGate=1&hud=1&p=0.2&sun=30&quality=medium` to the preview URL to inspect the HUD. `window.__rkv` provides `setProgress`, `setSun`, `setQuality` and `state()` for browser checks.

## Deploy to Embarko

Build the project and deploy the contents of `dist/` as static files. The directory containing `index.html` should also contain `assets/`. Open the Embarko URL, select **Descend**, and confirm the HUD appears and the tone fades in. Choose **Keep** if Embarko prompts you to retain the deployment.

On iOS Safari, repeat the tap with Silent Mode off, then test with it on to record any difference. The tone starts from the button's tap handler and ends after two seconds.

Vite builds with relative asset URLs, so the same output also works under a directory path such as `/stepwell/`.
