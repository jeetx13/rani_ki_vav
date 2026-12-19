# R5a — Live Gate

The original static HTML/CSS Gate remains the first paint. After the existing warm-up, the prepared S1 scene appears behind the title over 700 ms. The same Canvas renders the subtle breathing camera at a capped 12 fps and stops immediately during the Descend fade. A soft local scrim keeps the title readable without changing the scene or moving the camera. The already-mounted HUD is inert and visually hidden until the interaction is enabled. The live-only styles and reading illustration code are deferred to the existing lazy paths to keep the critical Gate within budget. The new transition rules use design tokens, animate opacity and transform, and cover reduced motion and forced colors.

The visual comparison and dedicated Playwright test are in `r5a/gate-before.json` and `r5a/gate-after.json`, with Gate and post-Descend captures at 390×844 and 1440×900. All 24 route shots were reviewed against R4a. Between the two Gate presentations the artwork, authored camera and light remain the same. The static fallback and reduced-motion path are retained.

## Transition objective

| Viewport | R4a worst frame | R5a worst frame |
| --- | ---: | ---: |
| 390×844 | 125.73 ms | 33.4 ms |
| 1440×900 | 16.8 ms | 16.8 ms |

The initial and first two correction records retain the measured failures. The full stressed run identified the native audio-context constructor as the delay at the click. The final implementation prepares a single suspended, zero-master-gain audio graph in parallel with the lighting bake, and resumes only on Descend. On browsers that deny preparation, context creation is retried on the gesture. The audio browser test verifies zero pre-tap gain and no resume calls, one session, the blocked-audio recovery path, wind and reverberation at depth, mute, and visibility. Physical iOS Safari audio activation remains device pending.

The 4× CPU-throttled benchmark's transition maxima are 16.8 ms (Medium) and 33.3 ms (Lite), both below the 100 ms objective.

## Gates and measurements

| Metric | R4a | R5a |
| --- | ---: | ---: |
| Medium mean sweep (ms) | 312.907 | 303.038 |
| Lite mean sweep (ms) | 144.998 | 143.412 |
| Medium peak calls / triangles | 39 / 87,374 | 39 / 87,374 |
| Lite peak calls / triangles | 37 / 79,808 | 37 / 79,808 |
| Shader programs before/after | 22/22 | 22/22 |
| Canvas mounts | 1 | 1 |
| Gate raw bytes | 299,685 | 297,037 |
| Lazy Scene + Three gzip bytes | 262,709 | 262,826 |
| Fast 4G release FCP (ms) | 1,576 | 516 |
| Mobile Lighthouse FCP (ms) | 1,805.25 | 1,804.70 |
| Mobile Lighthouse score | 68 | 65 |

The 51 unit tests, lint, production build, single-context stability check, keyboard and nested static mount pass. Lighthouse remains within three points of R4a and FCP has improved in both release and simulated audit measurements. The renderer sweep uses the same dimensions and 4× CPU throttling. Hardware FPS remains unverified.

The full Phase 6 browser checks pass, and the layout check at both 360×740 and 390×844 reported zero caption, target, badge or overflow violations. The last audio-only correction leaves the previously captured 24 scene images unchanged.

