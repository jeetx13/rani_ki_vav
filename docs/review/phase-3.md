# Phase 3 review

The descent now reaches the 9.5 × 9.4 m tank, crosses the stone passage into the circular shaft, and rises toward its opening. Stepped tank walls, circular masonry and five rings of gradually larger cantilevered brackets use the shared stone shader. The tank and lower pool use procedural water with reflected masonry cues, sun glints, gold illumination and timed aqua ripples. The two surfaces use the same deterministic event sequence that spatial audio can consume.

The shaft camera preserves the nominal PRD route as its reference. It eases the side-to-side niche headings and clears the passage before pitching toward the pool. The final ascent stops below the rim to keep the rings and sky disc in view. The ruler follows current camera depth and the closing readout shows the deepest point reached.

## Shot review

S8–S11 use Medium at the default sun setting. S12 uses High for bloom and enters from p=0.88 to carry the actual maximum depth into the closing readout. Scores are out of 5. Motion uses the rendered camera sweep as well as the continuous-path unit test.

| Shot and viewport | Light | Composition | Material | Colour | Depth and fog | Type and UI | Motion | Overall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [S8 mobile](phase-3/s8-390x844.png) | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4.0 |
| [S8 desktop](phase-3/s8-1440x900.png) | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4.1 |
| [S9 mobile](phase-3/s9-390x844.png) | 5 | 4 | 5 | 5 | 4 | 4 | 4 | 4.4 |
| [S9 desktop](phase-3/s9-1440x900.png) | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 4.6 |
| [S10 mobile](phase-3/s10-390x844.png) | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4.0 |
| [S10 desktop](phase-3/s10-1440x900.png) | 4 | 4 | 5 | 4 | 4 | 4 | 4 | 4.1 |
| [S11 mobile](phase-3/s11-390x844.png) | 5 | 4 | 4 | 4 | 4 | 4 | 4 | 4.1 |
| [S11 desktop](phase-3/s11-1440x900.png) | 5 | 4 | 5 | 4 | 4 | 4 | 4 | 4.3 |
| [S12 mobile](phase-3/s12-390x844.png) | 5 | 5 | 4 | 4 | 5 | 4 | 4 | 4.4 |
| [S12 desktop](phase-3/s12-1440x900.png) | 5 | 5 | 5 | 4 | 5 | 4 | 4 | 4.6 |

- **S8 and S9** move from the pavilion shadow to the dark tank. The gold light patch and aqua ripples give the surface a focal point. The stone casing around the bore keeps the passage readable. S8 favors the tank and passage in the frame, with Pavilion D visible during the preceding approach.
- **S10 and S11** use the gold column and bracket silhouettes to show the shaft's depth. The rim frame looks across the bore and the bottom frame looks toward the pool. The overhead sky disc is revealed in S12.
- **S12** frames the bright disc with several rings of masonry. The closing card shows illustrative maximum depth and leaves the opening visible.

## Verification

- **AC-03.** Playwright checks 401 rendered poses across 400 intervals. It logs every step over 2 m and fails on excessive rotation between frames. The path test also checks that the last frame looks straight up.
- **AC-04.** The tank label fades in when depth passes 22 m, the 25 m tick lights near the bottom, and the deepest point persists through the rise. The final ruler is about 18 m while the closing card reads 25 m.
- **AC-05.** The tank, water, entry passage, circular shaft and bracket rings render along the full camera route.
- **AC-06.** The browser verified Lite with zero rendered dust points, antialiasing disabled and the base water and lighting retained. High supplies bloom on the S12 aperture.
- All 35 tests, lint and the production build passed.

## Renderer and build

The Playwright sweep used Chromium with SwiftShader at 480×320. It submitted 401 poses and observed no movement over 2 m. The largest step was 0.559 m and the largest turn was 10.43° at p=0.4725. The deepest sample was 25.373 m. The ascent ended at 18.4 m with the maximum still recorded.

| Tier | Peak draw calls | Peak triangles | Peak rendered dust points |
| --- | ---: | ---: | ---: |
| Medium, full sweep | 17 | 67,942 | 150 |
| Lite, seven scene checkpoints | 15 | 67,942 | 0 |

| Output | Gzipped |
| --- | ---: |
| Entry JavaScript | 52.91 kB |
| Lazy Scene | 72.70 kB |
| Three.js vendor | 177.82 kB |
| Entry CSS | 4.35 kB |
| HTML | 0.79 kB |

The lazy scene and Three.js total 250.52 kB gzipped.

## Pending

Spatial drip audio and sharing actions remain for later work. The sweep verifies rendered camera poses and geometry counts in Chromium. Physical-device FPS, Embarko hosting and iOS audio remain unverified.
