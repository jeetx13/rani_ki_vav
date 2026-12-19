# Pol1 review

The release-2.1 baseline contains 108 state captures, nine contact sheets, style inventory, contrast and empty-space reports. The final candidate is `attempt-3/`. All nine sheets were inspected. The landscape Share action-row view scrolls inside the panel; short-height composition is scheduled for Pol6.

| Gate | Result |
| --- | --- |
| G1 | 55 tests, lint, production build pass |
| G2 | 0 token violations |
| G3 | 1,486 measured text runs, 0 failures or unmeasured runs |
| G4 | Medium 342.155 ms vs same-host release-2.1 346.853 ms (−1.35%); Lite 161.831 vs 163.666 ms (−1.12%); Lighthouse 67; Gate 299,213 raw bytes; Scene/Three 262,376 gzip bytes |
| G5 | 108 captures, maximum CLS 0.009243, no horizontal overflow |
| G6 | All targets at least 44 px, WCAG axe zero at both review sizes, keyboard and reduced-motion/forced-colors feature checks pass |
| G7 | No measured backdrop-filter elements |
| G8 | Paired baseline and final PNGs and contact sheets at all nine sizes |

SwiftShader is a relative measurement. The recorded release Medium result was 281.196 ms, while the unchanged archived release now measures 346.853 ms (+23.34%) on this host with identical dimensions, program count, draw calls and triangles. The first candidate measurement (497.134 ms) is preserved separately. The paired second run supplies the G4 relative comparison, without editing the historical release record. The renderer maintained one Canvas and 22 programs; Medium peaks at 39 calls/87,374 triangles and Lite at 37/79,808.

The CDP layer probe worked after enabling GPU compositing and attaching LayerTree after warm-up. The repeated 4× scroll/idle measurements are in `layers-before/` and `layers-after/`. Scroll React renders decreased from 80.01/s to 51.28/s; peak layers remained 44 during scroll, and settled to 25 during idle. Idle React renders remained zero, layout decreased from 2.79/s to 2.54/s, and style recalculations from 7.03/s to 5.32/s. The peak layer target is reserved for Pol9.
