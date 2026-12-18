# R4a — Environment and grade

The terrain ring uses four displaced, contiguous mesh strips around the original cut. A periodic CPU bake provides irregular dry-earth albedo and normals with mipmaps. Its world-space lighting samples the worker's sky and two interpolated sun-visibility volumes around the cut, so low sun positions can cast longer soft shadows. A single instanced card batch adds a distant silhouette line and dispersed foreground shrubs. The new sky mixes a Rayleigh phase term, Mie forward scattering, a soft solar disc, a low horizon haze and thin drifting clouds. The stone grade warms directly illuminated surfaces and cools the shaded areas. The existing ACES filmic tone mapping, 3% static grain and cheap vignette remain in use.

## Objectives against R0

| Shot and viewport | Top-third minus bottom-third luminance | Hue deviation ratio to R0 |
| --- | ---: | ---: |
| S1 390×844 | 20.01% | 1.96× |
| S1 1440×900 | 18.40% | 1.64× |
| S3 390×844 | 29.01% | 2.24× |
| S3 1440×900 | 25.65% | 2.43× |

S1 exceeds the 15-percentage-point luminance gap at both viewport sizes. All four S1/S3 hue ratios exceed 1.5×. The initial smoke did not meet every hue threshold and displayed a regular ground pattern. Its screenshots and numbers are retained in `r4a/attempt-0-*`; the final `contact-sheet.png` and `image-metrics.json` show the corrected irregular bake and shading. All 24 final views were visually reviewed. The readable horizon, quiet shrubs, bright rim and warmed shafts establish the threshold, while the cooler occluded contact surfaces continue the descent into the tank. The eight hero niches and shaft closing composition remain intact.

## Renderer measurements

| Metric | R3 | R4a |
| --- | ---: | ---: |
| Medium mean cost (ms) | 298.648 | 312.907 |
| Lite mean cost (ms) | 138.925 | 144.998 |
| Medium peak draw calls / triangles | 37 / 79,030 | 39 / 87,374 |
| Lite peak draw calls / triangles | 35 / 71,464 | 37 / 79,808 |
| Canvas mounts | 1 | 1 |
| Programs before/after warm-up sweep | 18/18 | 22/22 |

Medium cost is 4.77% above the previous tag, within the permitted 10%. The 120-step SwiftShader run retains the same buffer dimensions and CPU throttle as R3. Physical-device performance remains pending.

The final production build passes 50 unit tests, lint and TypeScript. Gate raw assets total 299,685 bytes, and the lazy Scene and Three gzip total is 262,709 bytes. The throttled release check recorded FCP at 1,576 ms and scene loading at 1,620.2 ms. Lighthouse mobile performance score is 68, one point below R3 and within the three-point tolerance; accessibility, best practices and SEO score 100. The release keyboard and static nested-mount checks, the full Phase 6 browser checks, and the 22-program single-Canvas quality/reading/idle/visibility checks pass.

Layout verification at 360×740 and 390×844 passed all 18 poses in each viewport with zero badge, target, caption and horizontal-overflow violations.
