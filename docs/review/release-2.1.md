# Release 2.1 — Acceptance and review

The static package is produced from the verified R5b source. The current release retains the PRD camera and depth path, authored content, reading fallback and synthesized audio. This table supersedes the historical [Phase 8 acceptance table](phase-8.md).

| AC | Result | Evidence |
| --- | --- | --- |
| AC-01 | PASS | Prerendered Gate, JavaScript-disabled first paint and deferred scene verified by `check:release`. |
| AC-02 | device pending | Chromium gesture, suspended silent graph, recovery and visibility are tested. Physical iOS Safari unlock and Silent Mode are still unverified. |
| AC-03 | PASS | Authored path and clearance unit tests, historical 401-position route sweep, current 120-sample route bench and native film traversal. |
| AC-04 | PASS | Depth tests, tank/shaft landmarks and maximum-depth share export. R5b live section uses quarter-metre camera coordinates. |
| AC-05 | PASS | Final S1–S12 sheets, geometry tests, seven flights, four pavilions, plateau, tank, shaft and brackets. |
| AC-06 | PASS | Lite bench has zero dust points and stays within 120k triangles. Initial Lite creation disables AA, later tier swaps preserve the existing Canvas; Lite uses simpler water and skips postprocessing. |
| AC-07 | PASS | Keyboard range input, five baked sun-visibility volumes, all eight niche mappings, and three distinct illustrative colour grades verified. |
| AC-08 | PASS | Eight interactive niches, Escape dismissal, sources navigation, scroll and focus restoration at both viewports. |
| AC-09 | PASS | Keyboard Tab order, focus outline, slider arrows, reduced-motion and forced-colors interaction checks. R5b features also have keyboard paths. |
| AC-10 | PASS | PRD approved copy and facts plus the explicitly requested queue UI labels; banned-claim content-lint passes. |
| AC-11 | PASS | UNESCO World Heritage Centre and Wikipedia credits in Sources and Reading mode. |
| AC-12 | PASS | Depth-dependent synthesized audio, wind, room tone, water, reverb and bounded mute/recovery verified by unit and Chromium audio tests. |
| AC-13 | PASS | The original share card produces an actual 1080×1350 PNG with 25 m maximum reached. Photo mode separately exports current scene/depth. |
| AC-14 | PASS — browser contract | Chromium validates files handed to Web Share and downloads real PNG fallbacks, with manual link selection if clipboard access fails. The native OS share UI is device pending. |
| AC-15 | device pending | SwiftShader is a relative measurement. Real Android and GPU-accelerated desktop reports from `?perf=1` with **Copy report** are still required to establish the 30/60 fps targets. |
| AC-16 | PASS | Gate FCP under 2 s on the throttled Fast 4G release check. |
| AC-17 | PASS | 360 px and 390 px layout sweeps, full software renderer route and interaction checks. |
| AC-18 | PASS | 140×64 px badge keep-out and 44 px targets checked at 18 poses and two portrait widths. |
| AC-19 | PASS | Reduced-motion stepped stills, live slider, no animated Gate or HUD entry, Auto and Film disabled. |
| AC-20 | PASS | WebGL2 failure, renderer failure and context loss expose Reading mode. |
| AC-21 | PASS | Five acts, all eleven captions, eight niches, nine public fact notes and source credits in Reading mode. |
| AC-22 | deployment pending | Static upload archive prepared locally; authenticated Embarko upload and retention are still pending. |
| AC-23 | live preview pending | Local canonical and social tags plus 1200×630 generated social PNG verified. Live social preview requires deployment. |

R4b is skipped under the queue failure policy. Its third correction achieved 1.732× R0 portrait S7 Laplacian variance, below the 2× threshold. The original scene remains intact and the review is preserved in [R4b](r4b.md). DejaQ returned HTTP 404 during its scheduled reference capture and was documented in [P1](premium/refs.md).

## Final release checks

| Measurement | R5b checkpoint | Release 2.1 |
| --- | ---: | ---: |
| Medium sweep mean (ms) | 287.769 | 281.196 |
| Lite sweep mean (ms) | 133.473 | 135.582 |
| Medium peak calls / triangles | 39 / 87,374 | 39 / 87,374 |
| Lite peak calls / triangles | 37 / 79,808 | 37 / 79,808 |
| WebGL contexts / Canvas mounts | 1 / 1 | 1 / 1 |
| Warmed and final shader programs | 22 | 22 |
| Gate raw / compressed (bytes) | 297,297 / 172,064 | 297,297 / 172,064 |
| Scene + Three gzip (bytes) | 262,377 | 262,377 |
| Fast 4G FCP (ms) | 1,008 | 1,620 |
| Lighthouse mobile performance | 64 | 66 |
| Lighthouse accessibility / best practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 |

All six release gates passed. 54 Vitest tests, ESLint and TypeScript/Vite build passed. The current medium/lite sweep uses software SwiftShader and 4× CPU throttling. The stressed Medium startup had one 166.7 ms transition outlier, with 66.7 ms on Lite. The previous identical R5b build recorded 67.5/33.4 ms; the final ordinary stability check recorded 16.8 ms, with no remount or late compilation. The trace is preserved and physical device performance remains pending.

The final [S1–S12 contact sheet](release-2.1/contact-sheet.png) covers 390×844 and 1440×900. All 24 shots were viewed. The [release check](release-2.1/release-check.json), [bench](release-2.1/after.json), [Lighthouse](release-2.1/lighthouse-after.json), [stability](release-2.1/stability.json), [audio](release-2.1/audio-check.txt), [niches](release-2.1/niches-check.txt), [Phase 6](release-2.1/phase6-check.txt) and [layout](release-2.1/layout-check.txt) checks passed. Two layout audits sampled 18 poses each with zero violations. The four premium features were previously verified on the same production code in [R5b](r5b.md).

The root upload archive `rani-ki-vav-release-2.1.zip` is 622,965 bytes. Its 24 entries match the exact bytes in `dist/` and have `index.html`, `assets/`, favicon, Open Graph image and robots.txt at the archive root. SHA-256: `B623F3EDABA9C59E5D2AED40B7D756F35385A4CBAB4478470DC9B641CE794468`. [Archive manifest](release-2.1/archive.json).

Queue summary: eight items passed (R3, R4a, R5a, P1, P2, P3, R5b, P4). One item (R4b) skipped after the documented failed objective. No unhandled queue items remain. 19 of 23 PRD acceptance criteria pass the available local verification; four remain device/deployment/live-preview pending.
