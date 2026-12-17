# Phase 4 review

Eight abstract reliefs sit inside the PRD recesses. The shared stone shader gives the selected relief a gold rim and applies 60% lighting to the others. Each authored camera turn brings a relief into view. The 44 px DOM targets follow the camera, with a 30 Hz cap on touch and narrow viewports. Target projection checks both the 12 m range and intervening masonry.

The carving is the focus of S7. The cream detail sheet rises over the frozen scene, and Sources stays within the same dialog so a reader can return to the carving. The dark closing card keeps the sky disc in view and groups the actions below the approved copy. Its readout uses the maximum depth from the descent.

## Captures

| View | 390 × 844 | 1440 × 900 |
| --- | --- | --- |
| S7 at p=0.461 | [Mobile](phase-4/s7-390x844.png) | [Desktop](phase-4/s7-1440x900.png) |
| Cosmic form card | [Mobile](phase-4/niche-card-390x844.png) | [Desktop](phase-4/niche-card-1440x900.png) |
| Closing card | [Mobile](phase-4/closing-390x844.png) | [Desktop](phase-4/closing-1440x900.png) |

S7 uses shadowed stone around the lit relief, with the caption and hint in the lower third. The tighter portrait frame concentrates on a single relief. The desktop frame preserves the stairs and pavilion around it. Camera framing and relief placement were adjusted after the first capture to clear the foreground pier and keep the shallow ornament visible. Both cream cards leave the scene behind the backdrop. The closing captures start from the bottom of the shaft and then seek to the ascent, preserving the 25 m maximum readout.

## Verification

- **AC-07.** Chromium checked the selected shader and hotspot index at all eight sun interval boundaries.
- **AC-08 and AC-09.** Chromium opened all eight cards by keyboard at each viewport, checked visual DOM order and 44 px targets, and verified Escape, focus restoration, and exact scroll restoration after a scripted scroll attempt. The camera held its pose while the card was open. The browser also exercised the Source link, About, and Replay.
- **AC-10 and AC-11.** The caption deck renders through the existing progress windows, including the H3 heading and hint. Reduced motion uses a fade without individual word movement. The published copy test passed. The Sources drawer credits and links UNESCO and Wikipedia with their licence labels. The About byline uses Jeet Prajapati, the repository author.
- Vitest passed all 35 tests. Lint and the production build passed.

## Renderer and build

| Tier | Peak draw calls | Peak triangles |
| --- | ---: | ---: |
| Medium | 25 | 87,754 |
| Lite | 23 | 77,340 |

The full camera sweep used 401 rendered poses. There were zero jumps over 2 m, with a largest step of 0.559 m and a largest turn of 14.49°. Entry JavaScript is 55.87 kB gzipped, the lazy scene is 76.07 kB, Three.js is 178.75 kB, CSS is 5.31 kB, and HTML is 0.79 kB.

Share my depth is present and disabled until Phase 6. Android haptics are guarded by platform detection and remain unverified on hardware.
