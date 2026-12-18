# Change log and PRD deviations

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
