# Phase 1 review

The static Gate uses the PRD's umber vignette, faint grain and breathing gold shaft. Vite places the Gate in the built HTML, and React hydrates it before preloading the 3D scene. Descend starts the tone and runs the 200 ms button fade, 700 ms Gate fade and 900 ms stage fade. Native scrolling unlocks at 600 ms.

The Zustand store connects progress, the caption windows, the depth ruler, the sun slider and the quality tier. Raw progress selects captions. The camera-height preview uses progress damped at rate 6 with a 50 ms frame-delta cap. Debug seeking sets both values exactly. The empty canvas records 0 draw calls and 0 triangles.

## Verification

- `npm run test` passed all 24 tests. `npm run lint` and `npm run build` passed without build warnings.
- **AC-01.** Chromium rendered the Gate with JavaScript disabled. At 390×844, a throttled local run measured 1,456 ms first contentful paint at 1.6 Mbps down and 150 ms latency. Holding the lazy scene response kept Descend disabled while the Gate stayed visible.
- **AC-09.** Keyboard order was Descend, Reading mode and Lite on the Gate, then Auto, Sound, Reading mode and the sun slider after descent. Chromium verified the 2 px rings, button activation, arrow-key slider changes and the Reading route. Reduced motion disabled Auto and kept the sun slider keyboard-operable. Disabling WebGL reached Reading mode. Normal interaction emitted no application console errors; SwiftShader logged four GPU readback notices.
- **AC-18.** Browser geometry checks passed at 360×740, 390×844 and 1440×900. HUD controls and landmarks cleared the bottom-left 140×64 keep-out. No horizontal overflow was measured on those viewports.
- The harness verified exact progress, caption selection, a persistent maximum depth, sun and tier overrides, and native scrolling back to the surface.

| Review frame | 390×844 | 1440×900 |
| --- | --- | --- |
| Gate | [Mobile](phase-1/gate-390x844.png) | [Desktop](phase-1/gate-1440x900.png) |
| HUD p=0.0 | [Mobile](phase-1/hud-p0.0-390x844.png) | [Desktop](phase-1/hud-p0.0-1440x900.png) |
| HUD p=0.2 | [Mobile](phase-1/hud-p0.2-390x844.png) | [Desktop](phase-1/hud-p0.2-1440x900.png) |
| HUD p=0.5 | [Mobile](phase-1/hud-p0.5-390x844.png) | [Desktop](phase-1/hud-p0.5-1440x900.png) |
| HUD p=0.8 | [Mobile](phase-1/hud-p0.8-390x844.png) | [Desktop](phase-1/hud-p0.8-1440x900.png) |

All ten captures were inspected. The Gate keeps a single shaft behind the title and actions. The HUD leaves the scene area open and places the serif caption in the lower third. At p=0.0 and p=0.5 there is no active caption window. At p=0.8, the tank label fits beside the long caption after adjustments at both widths.

| Build output | Gzipped |
| --- | ---: |
| Entry JavaScript | 52.96 kB |
| Lazy Scene JavaScript | 42.80 kB |
| Three.js vendor | 177.13 kB |
| Entry CSS | 3.92 kB |
| HTML | 0.79 kB |

## Pending

- The empty stage leaves the storyboard's geometry and act lighting for the 3D phases. The HUD reads interpolated PRD waypoint heights until CameraRig supplies camera Y.
- Phase 6 supplies the full Reading mode content. The Embarko deployment and physical iOS Safari Silent Mode remain pending.
