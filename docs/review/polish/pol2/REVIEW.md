# Pol2 review — skipped

The colour candidate introduced semantic surface, text, accent, focus and border tokens, six alpha steps, localized text scrims, a soft Gate gradient, and a matching dark theme. Attempt 2 passed all 108 captures at nine viewports. Before images and audited candidate contact sheets are in `before/` and `attempt-2/`.

| Gate | Result |
| --- | --- |
| G1 | 55 tests, lint and build passed on each completed candidate |
| G2 | 0 violations |
| G3 | 1,477 text runs, 0 failures in attempt 2 |
| G4 | Failed Lighthouse at 61, 62 and 61 against the release-2.1 minimum of 64 |
| G5 | Max CLS 0.009243, no horizontal overflow |
| G6 | Touch targets, keyboard, reduced motion, forced-colors and axe passed on the colour candidate |
| G7 | No glass violations |
| G8 | 108 paired captures, nine reviewed contact sheets |

Attempt 2 measured Medium 283.287 ms and Lite 131.730 ms, within 5% of the historical and the newly measured release-2.1. Its entry budget was 299,973 raw bytes and scene chunk 262,378 gzip. The third performance correction tried asynchronous WebGL2 warm-up fences and a slower cadence after costly Gate frames. Lighthouse remained at 61, and during the third benchmark host timing rose sharply to 1,244.8 ms Medium and 900.748 ms Lite, despite unchanged peak draw calls/triangles, a single Canvas and 22 shader programs. The third Lite transition exceeded 100 ms on that run. Its incomplete feature rerun was stopped following the failed third gate. All measured results are retained in the bench attempt folders. The host slowdown is visible in the timing data, so the third result cannot isolate a causal effect of the correction.

The queue requires a rollback after three failed gate attempts. The production files are restored to `pol1` and the Pol2 heading is marked skipped. No Pol2 tag is created.
