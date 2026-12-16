# Phase 2 review

The descent renders the plateau cut, seven instanced flights, four stepped pavilions, retaining walls, and eight empty niche recesses. One stone shader supplies coursing, mottling, weathering, lighting and depth fog across the masonry. The sun slider steers the procedural light, entrance cone, pavilion beam and dust. High adds bloom and a vignette. All tiers use ACES and the CSS film grain.

The PRD camera table remains the reference path. The rendered path adds smoothly weighted framing and clearance at Pavilion B. The entrance cut was darkened between captures, the sky window opened up in S5, and the approach at p=0.68 gained stepped retaining ledges and a little bounced light.

## Shot review

All captures use Medium, the default sun setting, and the debug harness. Scores are out of 5. Motion reflects the sampled camera path and the native-scroll check because the review PNGs are stills.

| Shot and viewport | Light | Composition | Material | Colour | Depth and fog | Type and UI | Motion | Overall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [S1 mobile](phase-2/s1-390x844.png) | 5 | 4 | 4 | 4 | 4 | 4 | 4 | 4.1 |
| [S1 desktop](phase-2/s1-1440x900.png) | 5 | 5 | 4 | 4 | 4 | 4 | 4 | 4.3 |
| [S2 mobile](phase-2/s2-390x844.png) | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4.0 |
| [S2 desktop](phase-2/s2-1440x900.png) | 4 | 5 | 4 | 4 | 4 | 4 | 4 | 4.1 |
| [S3 mobile](phase-2/s3-390x844.png) | 5 | 4 | 4 | 4 | 4 | 4 | 4 | 4.1 |
| [S3 desktop](phase-2/s3-1440x900.png) | 5 | 5 | 4 | 4 | 5 | 4 | 4 | 4.4 |
| [S4 mobile](phase-2/s4-390x844.png) | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4.0 |
| [S4 desktop](phase-2/s4-1440x900.png) | 4 | 5 | 4 | 4 | 4 | 4 | 4 | 4.1 |
| [S5 mobile](phase-2/s5-390x844.png) | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4.0 |
| [S5 desktop](phase-2/s5-1440x900.png) | 5 | 5 | 4 | 4 | 4 | 4 | 4 | 4.3 |
| [S6 mobile](phase-2/s6-390x844.png) | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4.0 |
| [S6 desktop](phase-2/s6-1440x900.png) | 4 | 4 | 5 | 4 | 4 | 4 | 4 | 4.1 |

- **S1 and S2.** The plateau makes the cut legible before the light reveals the stairs. The low glare and haze soften the horizon. On Medium the recess and foreground stone provide the shadow framing at the lip, with the post-process vignette reserved for High.
- **S3 and S4.** The entrance beam and visible dust lead the eye through the portal. The treads and pillar rhythm read clearest in landscape, and the portrait shots retain the depth cue through stacked lintels and light bands.
- **S5 and S6.** Looking up through the framed roof opening breaks the downward rhythm. The following shot returns to the close stone and a teal far field.

## Verification

- **AC-03.** The waypoint spline and the rendered path were sampled at 0.001 progress. The tests check waypoint continuity, slew, sway, aspect FOV and clearance from masonry through p=0.68. Chromium checked the debug seeks, depth readout, sun input and the native scroll response.
- **AC-05 for this phase.** The seven flights land at the specified heights. The four pavilions use one through four storeys, with partial upper roofs and missing outer bays. The tank approach has a temporary dry stone bed and retaining ledges.
- **AC-06.** Switching to Lite removed dust, post-processing and antialiasing. The stone, sky, beams and fog still rendered. Switching to High restored dust and exercised the bloom and vignette pipeline.
- All 32 tests, lint and the production build passed. The Chromium smoke run recorded no application or GLSL errors.

## Renderer and build

The browser sampled Medium at 11 positions between p=0 and p=0.68 at 1440×900. Peaks were 10 draw calls, 52,932 triangles and 150 points. The observed minimums were 6 calls and 52,804 triangles. Lite at the threshold recorded 8 calls, 52,932 triangles and zero points. High at S3 recorded 27 calls, 52,949 triangles and 450 points, including post-processing passes.

| Output | Gzipped |
| --- | ---: |
| Entry JavaScript | 52.78 kB |
| Lazy Scene | 68.67 kB |
| Three.js vendor | 177.82 kB |
| Entry CSS | 4.17 kB |
| HTML | 0.78 kB |

The lazy scene and Three.js total 246.49 kB gzipped.

## Pending

The tank, water, shaft, niche reliefs and later journeys remain upcoming work. Device FPS, Embarko hosting and the iOS audio check remain unverified.
