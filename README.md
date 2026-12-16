# Rani ki Vav

Phase 0 is a static hosting preview. The Gate loads first. Select **Descend** to request the 3D scene and play a brief 220 Hz tone.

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
| `npm run shots -- http://127.0.0.1:4173/ phase-0` | Capture both Gate sizes in `docs/review/phase-0/` |

## Deploy to Embarko

Build the project and deploy the contents of `dist/` as static files. The directory containing `index.html` should also contain `assets/`. Open the Embarko URL, select **Descend**, and confirm the box appears and the tone fades in. Choose **Keep** if Embarko prompts you to retain the deployment.

On iOS Safari, repeat the tap with Silent Mode off, then test with it on to record any difference. The tone starts from the button's tap handler and ends after two seconds.

Vite builds with relative asset URLs, so the same output also works under a directory path such as `/stepwell/`.
