# P1 — View-only reference observations

Captured on 19 December 2026 with Playwright Chromium at 390×844 and 1440×900, device scale 1. Each specified address received one navigation at each viewport. No form submissions, account access, checkout, or interaction-target navigation occurred. The raw screenshots, local overview grids and JSON measurements are in the gitignored `refs/` directory. They are review evidence only.

## CampusCrave

[CampusCrave](https://campuscravefood1829.embarko.app/) returned HTTP 200 at both viewports.

| Measurement at the four-second capture | 390×844 | 1440×900 |
| --- | ---: | ---: |
| FCP (ms) | 3,312 | 592 |
| LCP (ms) | 3,788 | 1,092 |
| CLS | 0.00105 | 0.00355 |
| Network requests | 16 | 17 |
| Encoded transfer bytes | 1,434,260 | 1,623,976 |
| Scroll captures at 0.8 viewport increments | 19 | 14 |
| Active animations at first capture / reduced motion | 27 / 0 | 25 / 0 |

The measurements are a single unthrottled navigation per viewport. The four load captures targeted 300, 1,000, 2,000 and 4,000 ms after the load event; screenshot completion times are retained in each report and include capture overhead. They are observations of the capture environment, not a controlled performance ranking.

| Computed typography | Mobile | Desktop |
| --- | --- | --- |
| h1 | Crave Display with serif fallback, 106.47 px, 800, −9.05 px tracking, 1.0 line height | Same display family, 357.12 px, 800, −30.36 px tracking, 1.0 line height |
| body | DM Sans, 16 px, 400, normal tracking, 24 px line height | Same |
| first button | DM Sans, 8 px, 600, 0.2 px tracking, 12 px line height | DM Sans, 9 px, 600, 0.2 px tracking, 13.5 px line height |

Observations from the overview grids and computed styles:

- A large display headline and central visual establish hierarchy at the first paint sequence. No separate preloader appears in the captured opening frames. The early headline/visual composition stays stable across the timed captures while smaller elements move. Extended breathing animations use 8–20-second ease-in-out cycles; orbit and marquee motion includes 65–100-second linear cycles.
- Section-heading reveals and transitions between background treatments are visible in the native-scroll captures. Sticky header controls remain available, and a mobile bottom navigation remains fixed. The header's measured transition durations are 450 and 300 ms. A custom outline cursor ring is visible in desktop interaction crops, although the body computed cursor is `auto`.
- The desktop capture attempted 20 visible interactive elements. One hover timed out, leaving 19 complete hover/focus/CSS-active sets. The 19 focused elements all exposed a computed 3 px solid focus ring. Some hovered controls changed color, background or transform over 200 ms; some had instantaneous states and others used 400 ms visual effects. No separate active-state change was observed in the sampled CSS properties. Press screenshots used the CSS pseudo-state exclusively to prevent action dispatch.
- Changing `prefers-reduced-motion` on the same loaded page reduced the active animation count to zero and left the opening content visible. No HTML audio or video elements were detected in the sampled page; sound output was muted for this view-only capture. Page-to-page transitions, haptics, metadata and the site's missing-route handling were not exercised.
- The food imagery, retail controls, promotional offers, mascot and fixed commerce actions are specific to the reference's product context. They are excluded from the stepwell's experience under the project identity. The relevant principles are clear typography, staged motion, consistent focus feedback, and complete reduced-motion behavior.

## DejaQ

[DejaQ](https://dejaq.embarko.app/) returned HTTP 404 at both requested viewport sizes. Each response was captured once, showing a simple missing-page response. No visual, typography, interaction or successful-load comparison can be measured for the unavailable site. No retry was made.
