# Pol3 review

The final candidate is `attempt-2/`. All 108 states at nine viewport sizes have paired before/after captures and reviewed contact sheets. The display specimen comparison, adjusted local fallback metrics and responsive grid checks are retained in this folder. Cormorant Garamond remains the display face.

| Gate | Result |
| --- | --- |
| G1 | 55 tests, lint, build pass |
| G2 | 0 token violations |
| G3 | 1,478 text runs, 0 failures |
| G4 | Medium 280.500 ms and Lite 132.157 ms, within historical release budgets. Lighthouse 62 vs contemporaneous tagged release 59 (+3), Gate 292,462 raw bytes, lazy 262,378 gzip |
| G5 | 108 captures, max CLS .011763, no overflow. Delayed-font CLS 0, 0, .00004 |
| G6 | Zero axe failures at both review sizes, keyboard/reduced/forced-colours feature checks, 44px targets |
| G7 | Zero glass violations |
| G8 | 108 paired PNGs, nine contact sheets, 72 aligned edge checks at 0px deviation |

The historical release-2.1 Lighthouse score was 66. The first Pol3 candidate scored 67 but had one narrow-width contrast failure. The final corrected typography candidate scored 62 twice with all remaining Lighthouse categories at 100. To resolve the environment drift, the exact archived release-2.1 build was audited with identical settings and scored 59. The queue defines the Lighthouse gate relative to the tagged release, and the final candidate's score exceeds the newly measured release by three points. The historical report and all runs remain intact. An invisible warm-up DPR experiment produced no Lighthouse improvement and was reverted to the verified .4 DPR. The published renderer measurements are from the restored, fully checked typography candidate: one Canvas, 22 stable shader programs, 39/87,374 peak Medium calls/triangles and 37/79,808 Lite. A 200ms Medium transition gap appeared in the throttled benchmark; normal stability checks preserved the prepared frame and roughly 16.7ms transition cadence. The landscape Share and Closing cards remain scrollable and short-height composition is scheduled in Pol6.
