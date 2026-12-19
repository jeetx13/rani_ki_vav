# Phase 8 release review

The current acceptance table and release evidence are in [release 2.1](release-2.1.md).

The release keeps the procedural descent, the reading route, and the authored audio. The Gate stylesheet is in the static HTML, the HUD is a separate lazy chunk, the build emits a gzip-sized visualizer report, and all release assets use relative local paths. The new spatial batches allow the renderer to cull sections of the masonry independently. Medium and Lite use lighter surface and relief calculations. The release profile includes a strict subpath hosting check.

**Release status:** 19 of 23 acceptance criteria pass the available checks. Four are open for physical-device verification or authenticated hosting. The complete local browser regression suite passed.

## Evidence

- [Bundle treemap](phase-8/bundle.html)
- Mobile Lighthouse [before](phase-8/lighthouse-before.html) and [after](phase-8/lighthouse-after.html)
- Four-times CPU-throttled mobile timing traces [before](phase-8/performance-before.json) and [after](phase-8/performance-after.json)
- [Static Gate, keyboard and strict mount report](phase-8/release-check.json)
- [Phase 7 art direction review](phase-7.md) and [change log](../CHANGELOG.md)

## Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| AC-01 | PASS | JavaScript-disabled Chromium shows the prerendered Gate with its CSS. The throttled Gate check compares first contentful paint with the scene request. |
| AC-02 | FAIL — device verification pending | Chromium exercises gesture activation, the blocked-audio retry and visibility handling. Physical iOS Safari audio unlock and the Silent Mode behavior have not been tested. |
| AC-03 | PASS | The 401 rendered positions cover the entire native-scroll route, including the upward ending, with no camera jumps above 2 m. |
| AC-04 | PASS | The sweep verifies the tank landmark and 25 m tick as the camera passes them, plus the current and maximum depth. The 23 m and 30 m labels use the corresponding positions on the depth scale. |
| AC-05 | PASS | Layout and camera tests, the authored geometry and final S1–S12 images cover seven flights, four multi-storey pavilions, the plateau, tank, shaft and brackets. |
| AC-06 | PASS | The Lite sweep records no dust points and antialiasing off. The tier skips postprocessing and uses cheaper water and un-bevelled relief silhouettes. |
| AC-07 | PASS | Keyboard slider operation changes the sun uniform in Chromium. All eight highlight mappings are exercised by the niche script. The sun math is unit-tested. |
| AC-08 | PASS | Chromium tests every niche at 390×844 and 1440×900, including opening, Escape dismissal, source navigation, exact scroll restoration and focus restore. |
| AC-09 | PASS | Native Tab order and 2 px focus outline verified across the HUD, Enter on all eight niche buttons and Reading mode, and native arrow keys on the range input. Gate and dialog targets checked in earlier phases. |
| AC-10 | PASS | The verbatim content deck and public fact notes are from PRD §10 and §11. The content-lint Vitest checks all strings, JSX labels and metadata against the prohibited terms. |
| AC-11 | PASS | The Sources dialog and Reading page include UNESCO World Heritage Centre and Wikipedia links with their licences; the niche and reading checks assert both credits. |
| AC-12 | PASS | Native Chromium audio-graph test and pure mix tests exercise wind frequency, room tone, water, reverb buckets, synchronized drips and 400 ms mute fades. |
| AC-13 | PASS | A shaft visit followed by ascent exports the 25 m maximum in a PNG verified as 1080×1350. Pure tests cover clipping and rounding of the depth marker. |
| AC-14 | PASS — browser contract | Chromium validates the file and text handed to the Web Share API and downloads actual PNG fallback files. Clipboard denial selects the clean URL. Native mobile share sheet remains a device check. |
| AC-15 | DEVICE PENDING | Both tiers satisfy draw-call and triangle limits. Chromium here uses CPU SwiftShader and 4× CPU throttling; the trace is a measured software-rendering proxy. Actual Android and GPU-accelerated desktop FPS require real `?perf=1` reports. |
| AC-16 | PASS | Mobile Lighthouse and an independent CDP Fast 4G test measure Gate first contentful paint below 2 s. |
| AC-17 | PASS | The mobile layout audit, full camera sweep, audio and interaction checks report no application console errors and no 360 px horizontal overflow. |
| AC-18 | PASS | Both 360×740 and 390×844 runs inspect the 140×64 px lower-left keep-out, 44 px controls and captions at 18 poses. |
| AC-19 | PASS | Chromium emulates reduced motion and verifies fixed progress poses, live sun-slider changes and disabled Auto. |
| AC-20 | PASS | Injected WebGL2 failure, context loss and renderer failure navigate to Reading mode with a status explanation. |
| AC-21 | PASS | Reading-mode checks count five acts, eleven captions, eight niches, nine public fact notes and both source credits. |
| AC-22 | FAIL — deployment blocked | The public planned address [rani-ki-vav.embarko.app](https://rani-ki-vav.embarko.app/) displays a 404. The Embarko dashboard requires sign-in, and the plugin inventory contains no Embarko connector. The production static output is ready for an authenticated upload and retention. |
| AC-23 | FAIL — live preview unverified | The local release contains matching canonical, title, Open Graph and Twitter tags plus a verified 1200×630 PNG. Social crawlers cannot verify the intended live preview until AC-22 is resolved. |

## Front-end budget and Lighthouse

| Gate and bundle measurement | Release |
| --- | ---: |
| Gate HTML + entry JS + actually requested Latin WOFF2 | 297,195 bytes raw |
| Gate gzip JS/HTML plus already-compressed WOFF2 | 172,308 bytes |
| Lazy Scene + Three vendor chunk, gzip | 255,223 bytes |
| HUD JavaScript, gzip | 5.01 kB |
| HUD CSS, gzip | 3.69 kB |
| Fast 4G actual first contentful paint (4× CPU) | 1,564 ms |
| First lazy scene/vendor request, same run | 1,595 ms |

The Gate budget remains below 300 kB even if the 253-byte favicon is included. The scene budget is far below 1.5 MB gzip. The inline HTML stylesheet removes the previous render-blocking CSS request. The HUD, 3D vendor and scene code arrive after the Gate paints. Drei has no runtime imports.

| Mobile Lighthouse 12.8.2 | Before | Release |
| --- | ---: | ---: |
| Performance | 94 | 98 |
| Accessibility | 100 | 100 |
| Best practices | 96 | 100 |
| SEO | 92 | 100 |
| First contentful paint | 1,963 ms | 1,813 ms |
| Largest contentful paint | 2,113 ms | 2,113 ms |
| Total blocking time | 203 ms | 22 ms |
| Cumulative layout shift | 0.0002 | 0.0014 |

The Lighthouse run uses simulated mobile Fast 4G, 150 ms RTT, 1,638 kbps throughput and a four-times CPU slowdown. Remaining diagnostics include the deliberately omitted source maps, deferred 3D JavaScript being unused while the Gate is open, and preview back/forward cache limitations. The render-blocking stylesheet and robots.txt findings were resolved.

## Four-times CPU-throttled full sweep

Playwright runs the actual Chromium renderer at 390×844 CSS pixels, device scale factor 2 and CPU throttle rate 4. After warming representative shader poses, it drives 120 equally spaced forward samples and awaits each rendered camera pose. The measurement is elapsed time per sampled render, including browser scheduling. The detected renderer is ANGLE Vulkan using Google SwiftShader (software rendering). One intermediate run was discarded because a stylesheet split incorrectly limited the canvas to 150 px. The benchmark now asserts the full viewport and drawing buffer dimensions.

| Tier | Before mean | Release mean | Before p95 | Release p95 | Release worst | Release effective FPS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium | 826.9 ms | 674.8 ms | 2,306.3 ms | 1,810.4 ms | 2,052.7 ms | 1.48 |
| Lite | 312.9 ms | 237.2 ms | 775.6 ms | 566.2 ms | 622.5 ms | 4.22 |

Average time improved by 18.4% for Medium and 24.2% for Lite. Worst time improved by 30.1% and 40.4%, respectively. The optimized shaders compile separate quality variants and skip lighting computations on surfaces outside their influence, with a fast path for open plateau ground. Medium touch devices render at 487×1055 after the cap adjustment; Lite maintains 390×844.

| Rank | Medium progress | Medium frame time | Lite progress | Lite frame time |
| --- | ---: | ---: | ---: | ---: |
| 1 | 0.175 | 2,052.7 ms | 0.1833 | 622.5 ms |
| 2 | 0.1667 | 1,981.2 ms | 0.0583 | 604.1 ms |
| 3 | 0.1833 | 1,962.0 ms | 0.0667 | 598.6 ms |
| 4 | 0.1917 | 1,869.0 ms | 0.1917 | 585.7 ms |
| 5 | 0.1167 | 1,849.2 ms | 0.0500 | 581.6 ms |

| Renderer.info peak | Before calls | Release calls | Before triangles | Release triangles | Dust points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Medium | 25 | 39 | 87,754 | 79,034 | 150 |
| Lite | 23 | 37 | 77,340 | 71,468 | 0 |

The larger number of smaller instanced batches reduces triangle submission while remaining well below the PRD's 150-call ceiling. Medium's 79,034 triangles and Lite's 71,468 both meet their respective limits. The 4× software-rendered FPS falls below the device target; these timings are not measurements of a GPU-accelerated phone or desktop.

## Regression verification

- All 43 Vitest tests passed. ESLint and the production TypeScript/Vite build passed without warnings.
- The separate 400-step camera sweep returned 401 rendered poses, zero jumps, 0.519 m maximum translation and a 13.80° maximum turn. Both geometry budgets passed with the same peaks above.
- The 390×844 and 1440×900 hotspot tests passed all eight cards, source credits, focus, scroll restoration, About and Replay.
- The native Chromium audio regression recorded 400→150 Hz wind and 0.8→4.5 s reverb impulse lengths, with a stereo graph peak of 0.121 (−18.34 dBFS).
- The share and reading-mode regression passed. The exported depth was 25 m, and the PNG dimensions were 1080×1350 for the share card and 1200×630 for the Open Graph image.
- Both mobile audits passed all 18 checkpoints with zero collisions, blocked targets or keep-out violations.
- All 24 final captures were visually reviewed at both sizes against the Phase 7 shot list. The softer Medium surface grain retains the framing, gold light, water and closing aperture treatment.

## Known issues

- AC-02 and the native share sheet require a physical iOS Safari or supported mobile-device test.
- AC-15 requires hardware-accelerated desktop and mid-range Android FPS measurements. The local throttled trace cannot establish those platform targets.
- AC-22 and AC-23 require an authenticated Embarko deployment, confirmation that the app is retained, and verification of its public URL and share preview. The planned URL returned 404 during the release check.

## Production hygiene

The application has no direct production console logging or source maps. The preview uses valid robots.txt. All runtime assets are local and resolve relative to the site's mount. The release test mounts the files at `/stepwell/`, loads both the reading hash and the lazy 3D entry without server rewrites, and receives a genuine 404 for a missing asset. The visualizer and audit reports are outside `dist/`. The final release capture uses Medium on the 390×844 viewport and High on the 1440×900 viewport.

The upload-ready `rani-ki-vav-release-1.0.zip` contains 20 release files, with `index.html` at the ZIP root and no source maps. It is 605,151 bytes and is kept outside Git, alongside the generated `dist/` directory.

## Final images

| Shot | Mobile | Desktop |
| --- | --- | --- |
| S1 | [390×844](final/s1-390x844.png) | [1440×900](final/s1-1440x900.png) |
| S2 | [390×844](final/s2-390x844.png) | [1440×900](final/s2-1440x900.png) |
| S3 | [390×844](final/s3-390x844.png) | [1440×900](final/s3-1440x900.png) |
| S4 | [390×844](final/s4-390x844.png) | [1440×900](final/s4-1440x900.png) |
| S5 | [390×844](final/s5-390x844.png) | [1440×900](final/s5-1440x900.png) |
| S6 | [390×844](final/s6-390x844.png) | [1440×900](final/s6-1440x900.png) |
| S7 | [390×844](final/s7-390x844.png) | [1440×900](final/s7-1440x900.png) |
| S8 | [390×844](final/s8-390x844.png) | [1440×900](final/s8-1440x900.png) |
| S9 | [390×844](final/s9-390x844.png) | [1440×900](final/s9-1440x900.png) |
| S10 | [390×844](final/s10-390x844.png) | [1440×900](final/s10-1440x900.png) |
| S11 | [390×844](final/s11-390x844.png) | [1440×900](final/s11-1440x900.png) |
| S12 | [390×844](final/s12-390x844.png) | [1440×900](final/s12-1440x900.png) |
