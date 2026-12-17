# Phase 6 review

The closing card exports the deepest point reached as a 1080 × 1350 PNG. The image uses a stepped section, a gold depth marker, and a gold lattice on indigo. The share dialog reuses the native dialog focus and scroll restoration. File sharing falls back to downloading the PNG. Copy link falls back to a selected read-only URL.

Reading mode follows the five acts and includes 11 captions and headings, eight niche entries, nine public fact notes, the closing copy, and both source credits. The 300 ms crossfade keeps the old scene mounted until the switch completes. Reduced motion holds a camera pose and caption through each interval and continues to redraw when the sun changes. Missing WebGL2, context loss, and renderer errors take the reader to the same page with a reason.

Auto starts on the HUD after Descend with `?autoplay=1`. Its 75-second profile eases at both ends, with the carving interval running at 40% of the transit speed. Wheel, touch, keyboard input, and opening a niche cancel it. The reduced-motion preference disables Auto.

## Captures

| View | 390 × 844 | 1440 × 900 |
| --- | --- | --- |
| Reading mode | [Mobile](phase-6/reading-390x844.png) | [Desktop](phase-6/reading-1440x900.png) |
| Reduced-motion still | [Mobile](phase-6/reduced-motion-390x844.png) | [Desktop](phase-6/reduced-motion-1440x900.png) |
| Share dialog | [Mobile](phase-6/share-390x844.png) | [Desktop](phase-6/share-1440x900.png) |

[Share card at full size](phase-6/share-card-1080x1350.png) · [1200 × 630 social preview](../../public/og-image.png)

The reading captures use the section drawing as the visual anchor above the first act. The still holds the pavilion framing and caption. A stronger sky scrim keeps the mobile HUD legible. The share dialog leaves the bottom-left badge area clear on both sizes. The downloaded card reads 25 m from a run that visited the shaft before ascending.

## Measurements and verification

- All 42 Vitest checks passed. ESLint and the production build passed.
- Headless Chromium verified the Web Share payload, PNG download and clipboard fallbacks, dialog focus restoration, reading-mode content and crossfade, all three 3D fallback routes, still framing and sun changes, and each Auto cancellation input.
- Gzipped production sizes were 63.11 kB for the entry, 75.44 kB for the scene, 178.75 kB for Three, 6.07 kB for CSS, and 0.97 kB for HTML.
- The 400-step camera sweep recorded 401 frames and zero jumps. Maximum translation was 0.559 m and maximum depth was 25.37 m.
- Medium recorded 25 draw calls, 87,754 triangles and 150 points. Lite recorded 23 calls, 77,340 triangles and zero points.
- The reading palette gives cream on teal a 12.89:1 contrast ratio and gold on teal 10.66:1. The primary closing action gives cream on madder 5.71:1.
- The social metadata and PNG were verified against the local production preview. The canonical address is the planned `https://rani-ki-vav.embarko.app/`. Live link previews and the native OS share sheet still need verification on the deployed site and a supported device.
