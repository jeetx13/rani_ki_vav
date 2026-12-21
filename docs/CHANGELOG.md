# Change log and PRD deviations

## 3.0 — Polish and release

- Pol1 and Pol3–Pol4 add responsive typography, alignment, reading navigation and clearer Gate and Closing composition.
- Pol6 improves touch layouts, safe-area handling, forced-colour support and the local web manifest.
- Pol7–Pol8 introduce static grain, paused dialog surfaces, shared motion timings and progressive mode transitions.
- Pol9 reduces persistent compositing and updates hotspot positions directly during the scene frame.
- Pol2, Pol5 and Pol10 candidates were skipped after performance checks. Their evidence and the Pol10 principles study remain in the review directory.
- The final verification, contact sheets and remaining device checks are recorded in [release-3.0](review/polish/release-3.0/RELEASE.md).

## 2.1 — Performance, lighting and premium interaction release

- R0 added the `?perf=1` renderer report, startup and scroll benchmarks, two-viewport contact sheets and objective image metrics.
- R1 keeps a single Canvas and precompiles the quality tiers. The Gate waits for warm-up, the resolution adapts to frame-time measurements, idle rendering slows, hidden tabs pause, and native-scroll damping is velocity-aware.
- R2 replaces fragment stone noise with deterministic mipmapped mineral and relief maps. The initial R2 benchmark and portrait S7 image target gaps are recorded in the R2 review.
- R3 bakes ambient and five sun-visibility volumes, softens the shadow transitions and reduces the measured Medium sweep cost relative to R2.
- R4a adds the procedural terrain ring, atmospheric sky, haze, distant silhouettes and split-tone grade. R5a presents the live plateau behind the static first-paint Gate and prepares the silent audio graph before the gesture.
- R4b ornament was skipped and its candidate code reverted after portrait S7 reached 1.732× the R0 Laplacian variance against the required 2×. The candidate evidence remains in the review directory.
- P1–P3 documented the view-only reference observations, restored the HUD's entry stagger, improved press/focus feedback and moved projected markers using transforms. The existing deterministic stone maps now bake in a worker, removing a multi-second main-thread task.
- R5b adds illustrative time-of-day colour, a live cross-section, a current-scene 1080×1350 photo export, and a 75-second letterboxed film descent. The same Canvas and warmed shader programs are retained.
- This remains a self-contained static release with procedural visuals and synthesized sound. The release verification and acceptance table are in [release-2.1.md](review/release-2.1.md).
- AC-15 is device pending until real Android and hardware-accelerated desktop `?perf=1` reports exist. Physical iOS Safari audio, native share UI, authenticated deployment and live link previews also remain pending.

## 1.0 — Phase 8

- The authored Catmull–Rom waypoint table remains the reference. Framing offsets clear close masonry, expose the upper aperture, and retime relief pans around the water approach. The final camera stays below the shaft rim at about 18.4 m illustrative depth and looks upward. The deepest sampled camera position is about 25.37 m. Portrait framing uses wider lenses at selected stops and an upward picture offset beneath the closing card.
- The relief view features the selected abstract sculpture; the surrounding pans show the other seven. The tank approach features a portion of the last pavilion and the water basin. These choices preserve the physical clearance and legibility of a portrait scene.
- The reconstruction is procedural and idealised. The lighting uses analytic shadows and warm bounce, an auxiliary pavilion shaft, procedural fog, and stylized reflected silhouettes in the water. The sky and light are illustrative.
- High uses the `postprocessing` pipeline directly. The declared drei and React postprocessing dependencies remain available for the PRD stack, with no drei runtime import or contribution to the shipped bundle. A CSS edge vignette supplements the procedural grade on Medium and Lite.
- Medium retains the 1.5 pixel-ratio ceiling on desktop, with a 1.25 cap on coarse pointers. High starts on qualifying desktop hardware. Masonry instances are spatially partitioned for frustum culling, and the lower tiers compile separate stone shaders with fewer noise octaves and relief subdivisions. The stone shader skips lighting regions outside their influence and uses a fast path for the open plateau. Lite keeps a simplified, unbevelled relief silhouette and flat water with glints.
- The Gate is prerendered in the static HTML. Its critical stylesheet is inlined with relative bundled font URLs, and the scene and HUD import after first paint. The Gate heading is immediately visible. The small Gate footer and hint use 12 px text.
- Reading mode is hash-routed. Its facts omit editorial caveats in the authoring fact bank, and the reduced-motion experience holds one pose per caption interval.
- The share image uses the current clean page URL. A failed clipboard write selects the link for manual copying; unsupported or failed file sharing downloads the PNG. The social preview is generated offline by the same artwork code.
- The audio design uses five generated impulse lengths across two crossfading convolvers and a bounded limiter output. Drips and animated ripples share the same scheduler.
- The build includes a valid robots.txt and omits source maps. The optional Gujarati-script wordmark was not included because the wording has not been checked by a native reader.
- The implementation followed the nine user-directed phases and the approved amendments.

## Release verification gaps

- Physical iOS Safari audio unlock and Silent Mode, a native OS share sheet, and actual Android and desktop GPU performance require device testing.
- The planned Embarko URL must be deployed and retained under the user's account. Metadata currently points to that planned address.
