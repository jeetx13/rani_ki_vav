# Release 3.0

The static upload archive is `rani-ki-vav-release-3.0.zip`. Its root contains `index.html` and the built assets. The nested-mount check passed.

## Gate results

| Gate | Result | Evidence |
| --- | --- | --- |
| G1 | Passed | 57 tests, lint and production build |
| G2 | Passed | Zero token violations |
| G3 | Passed | 1,527 text runs, zero contrast failures or unmeasured runs |
| G4 | Passed | Medium 293.90 ms, Lite 137.29 ms on SwiftShader. Lighthouse mobile 67. Gate 294,304 raw bytes, lazy 262,437 gzip bytes |
| G5 | Passed | 108 captures, maximum CLS 0.00481, no overflow |
| G6 | Passed | Axe zero violations across the 24 primary viewport states. Keyboard and nested-mount release checks passed |
| G7 | Passed | No active canvas filters in the UI audit. Dialog blur is confined to the paused canvas |
| G8 | Passed | Twelve before/after sheets covering all nine viewports |

The historical release-2.1 benchmark is 281.196/135.582 ms for Medium/Lite. The final measurements are within 5%. SwiftShader results are relative and vary with host load. The renderer retained one Canvas and 22 programs. Peaks were 39 calls / 87,374 triangles on Medium and 37 calls / 79,808 triangles on Lite.

## Skipped and pending

| Item | Status |
| --- | --- |
| Pol2, Pol5, Pol10 | Skipped after their performance gates. Previous passing production code was restored |
| Pol9 layer target | Settled at 17 layers, with a transient peak of 32 against the starting target of 30 |
| Physical devices | Hardware GPU performance, iOS audio and native sharing remain pending |
| Deployment | Live Embarko deployment and link previews remain pending |

## Evidence

- `sheets/` compares the initial baseline with the final Pol9 production state.
- `axe/` contains the final primary-viewport captures and accessibility audits.
- The full nine-viewport audit is in [Pol9 verified](../pol9/verified/).
- `after.json`, `lighthouse-after.json`, `release-check.json` and `token-violations.json` contain the release measurements.
