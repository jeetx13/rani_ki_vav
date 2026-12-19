# R5b — Premium features

All four features use the existing scene and native-scroll route. The illustrative Chase the Light slider blends five palette-matched temperature keys with the existing five baked sun volumes. The default value 30 retains the authored grade. Dawn and dusk soften near-horizontal entrance shafts, and the grade is visible in the sky, stone and shaft colour. The two-viewport dawn, noon and dusk screenshots document the range.

The SVG cross-section uses the seven actual authored flight profiles, four pavilion outlines, tank at about 23 m and shaft at about 30 m. Its marker reads the rendered camera X and depth in quarter-metre increments. The panel sits below the readout and follows progress while native scroll remains active. The feature test verifies the two counts, marker movement, keyboard toggle and forced-colors/reduced-motion paths.

Photo mode captures the current rendered frame inside the same renderer frame before WebGL's drawing buffer is discarded. An offscreen 2D image composes the portrait 1080×1350 output, actual illustrative depth and approved hashtag. It supports file sharing and PNG download. The review PNGs show the current scene and contain over 525 distinct sampled scene colours. The image is a portrait crop of the live buffer; its detail depends on the current drawing-buffer resolution.

Film mode starts at the plateau, hides the HUD and adds letterbox bands. It uses the 75-second authored eased auto-descent, reveals the closing card at the end and cancels on touch, wheel or keyboard input. The browser-clock test reaches roughly 0.519 at 37.5 s and 1 at 75 s, with actual native scrolling. Reduced-motion users retain the stills route and film is disabled.

| Check | P3 | R5b |
| --- | ---: | ---: |
| Medium sweep (ms) | 289.211 | 287.769 |
| Lite sweep (ms) | 130.640 | 133.473 |
| Medium peak draw calls / triangles | 39 / 87,374 | 39 / 87,374 |
| Lite peak draw calls / triangles | 37 / 79,808 | 37 / 79,808 |
| Canvas mounts / WebGL contexts | 1 / 1 | 1 / 1 |
| Warm-up programs / post-use programs | 22 / 22 | 22 / 22 |
| Gate raw (bytes) | 297,037 | 297,297 |
| Lazy Scene/Three gzip (bytes) | 262,065 | 262,377 |
| Lighthouse mobile | 64 | 64 |

[Feature browser test](r5b/features.json), [benchmark](r5b/after.json), [before sheet](r5b/before-contact-sheet.png), [after sheet](r5b/contact-sheet.png), [mobile photo](r5b/photo-390x844.png), [desktop photo](r5b/photo-1440x900.png). All 24 authored shots and the feature-specific captures were visually examined. SwiftShader data is relative. Actual GPU and physical device tests remain pending.
