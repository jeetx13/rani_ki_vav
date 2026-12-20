# Pol4 review

The final candidate is `attempt-3/`. Nine before and after contact sheets cover 108 UI states. The Gate has a functioning Sound preference, Lite entry and Reading link. Reading has native sticky act links, a scroll-progress indicator, one column on mobile and two at 900px or greater, and a 1100px content measure. Closing has a primary share action and aligned secondary controls.

| Gate | Result |
| --- | --- |
| G1 | 55 tests, lint, build pass |
| G2 | Zero token violations |
| G3 | 1,519 measured text runs, zero failures |
| G4 | Medium 284.110 ms and Lite 134.005 ms within historical release budgets. Lighthouse 62 vs contemporaneous tagged release 62, Gate 293,866 raw bytes, lazy 262,379 gzip |
| G5 | 108 captures, max CLS .018921, no horizontal overflow |
| G6 | Keyboard, reduced motion, forced colours, axe and 44px touch targets pass |
| G7 | Zero glass violations |
| G8 | 108 paired captures and nine contact sheets reviewed |

The original release-2.1 Lighthouse score was 66. Today's exact archived release build scored 62 under the same mobile throttling configuration as Pol4, which also scored 62. Both reports are preserved. The SwiftShader benchmark is relative only. Draw-call/triangle peaks remain 39/87,374 Medium and 37/79,808 Lite, with one Canvas and 22 unchanged shader programs. The benchmark's transition reached 100 ms on Medium and 66.7 ms on Lite; the ordinary stability run retained approximately 16.7 ms transition cadence. The nested static deployment check and FCP 1772 ms pass.

The empty-space review records the groups in each screenshot and their disposition. Reading keyboard jump, direct anchor, sticky navigation and progress checks passed at both primary sizes. A muted Gate entry maintained one Canvas. Short-height Share and Closing scroll composition remains scheduled for Pol6.
