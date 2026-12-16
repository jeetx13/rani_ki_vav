# Phase 0 review

The Gate renders with the local Latin fonts and PRD palette. Descend requests the lazy R3F scene, shows “Preparing the descent…” while the chunk is pending, and starts a 220 Hz sine tone with a 1.2-second fade-in. The scene uses one lit sand-colored box on a fixed, pointer-transparent Canvas. The Gate includes procedural grain and a breathing gold shaft.

## Verification

- Node v24.16.0 and npm 12.0.2. `npm run test`, `npm run lint`, and `npm run build` passed. The production build emitted no warnings.
- Vite preview served the production build at `/stepwell/`. Chromium confirmed that page requests stayed under that prefix, that only Cormorant 600 was preloaded, and that both the scene and Three.js were requested after the keyboard activated Descend. An artificial response delay exposed the disabled preparation state.
- Chromium reported one draw call and 12 triangles. Successive captures confirmed rotation. Web Audio resumed after activation, played at 220 Hz, ramped up over 1.2 seconds, and closed after two seconds. SwiftShader reported readback stalls during the test's canvas screenshots.
- Captured and inspected the [390×844 Gate](phase-0/hello-390x844.png) and [1440×900 Gate](phase-0/hello-1440x900.png) with `npm run shots`. At both sizes the shaft stands out from the umber backdrop, the title and primary button read clearly, and the note sits above the Embarko badge area. These images cover the Phase 0 Gate. The in-scene storyboard starts with the plateau in Phase 1.

| Build output | Gzipped |
| --- | ---: |
| Entry JavaScript | 47.76 kB |
| Lazy Scene JavaScript | 43.04 kB |
| Three.js vendor | 177.13 kB |
| Entry CSS | 2.13 kB |
| HTML | 0.48 kB |

The lazy scene and Three.js total 220.17 kB gzipped. The Vite warning threshold allows the single Three.js vendor file at its measured raw size. The 1200×630 preview PNG is a local capture of the procedural Gate.

## Pending

- Verify that Embarko serves the static build and retains it. Test the audio unlock and Silent Mode on a physical iOS Safari device.
- Implement the full scroll debug API with the authored camera and scene. Phase 0 records the Gate at `?debug=1&p=0` and exposes renderer counters after Descend.
