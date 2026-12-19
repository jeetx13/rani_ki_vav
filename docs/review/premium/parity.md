# P2 — Craft parity and implementation plan

Reference evidence is in [refs.md](refs.md). DejaQ returned 404 in both viewports. Comparison is with the R5a checkpoint (`r5a`).

| Signal | CampusCrave | DejaQ | Ours (present/partial/absent) | Evidence | Relevant to Rani ki Vav? | Plan item |
| --- | --- | --- | --- | --- | --- | --- |
| Motion in the first 3 s | Stable opening composition, slow secondary motion | Unavailable (404) | Present | R5a Gate breath and static first paint, `gate-after.json` | Yes, retain | — |
| Load choreography | Opening visible early, no separate loader observed | Unavailable | Present | Gate real warm-up progress and S1 crossfade, R5a | Yes, retain | — |
| Hover, focus and press feedback | 19/19 captured focus rings; partial hover; active unobserved | Unavailable | Partial | `hud.css`: HUD and close hover unguarded, no shared HUD press feedback | Yes | 1 |
| Easing/duration system | Mixed measured 200–450 ms interactive timings | Unavailable | Partial | `tokens.css`, HUD has literal entry/state durations and color transitions | Yes | 1 |
| Cursor treatment | Desktop outline ring observed | Unavailable | Present | Native cursor and pointer on actionable controls | Native pointer suits the quiet tone | — |
| Text reveals | Headings reveal during scroll | Unavailable | Partial | `Caption.tsx`, `hud__enter` runs while HUD is hidden during warm-up | Yes | 1 |
| Transitions between modes | Native-scroll changes; page transitions untested | Unavailable | Present | `App.tsx`, live Gate fade, Reading replay and info panels | Yes, retain | — |
| Loading, empty and error states | Opening visible; failure states not exercised | 404 response | Present | Gate preparation and renderer fallback, audio notice | Yes, retain | — |
| Sound or haptic feedback | No media elements detected; sound muted | Unavailable | Present | Audio mixer and explicit sound control, `check-audio.mjs` | Yes, existing sound | — |
| Microcopy consistency | Short action labels and visual hierarchy | Unavailable | Present | Central approved `content/copy.ts` and content-lint | Yes, retain | — |
| Icon consistency | Small graphic controls with varied content | Unavailable | Present | `Icon.tsx` shared SVG stroke | Yes, retain | — |
| Focus ring | 19/19 sampled 3 px outlines | Unavailable | Partial | `global.css` shared ring; HUD pressed and forced-colors states incomplete | Yes | 1 |
| Safe areas | Fixed mobile controls visible in captures | Unavailable | Present | `check-art-direction.mjs` 360/390 pass and badge keep-out | Yes, retain | — |
| Reduced-motion parity | Active animations 0 after setting preference | Unavailable | Partial | Motion factor zero; HUD entry should preserve focus and avoid a transform under reduce | Yes | 1 |
| Theme-color, apple-touch-icon, manifest | Not measured | Unavailable | Partial | `index.html` theme color and favicon; no touch icon/manifest | Existing browser metadata covers static journey | — |
| Social preview | Not measured | Unavailable | Present | `index.html` OG/Twitter metadata, `public/og-image.png` | Yes, retain | — |
| 404 page | Not exercised | Plain missing-page response | Absent | No dedicated route; deployment host handles errors | Defer per static-site scope | — |
| Native scroll and persistent tools | Sticky header and mobile nav | Unavailable | Present | Native scroll with compact HUD, camera damping | Yes, retain | — |
| Projected marker motion | No comparable interaction | Unavailable | Partial | `Hotspots.tsx` left/top projections and ruler marker top | Yes, transform-only marker movement | 1 |

## Selected plan

1. **HUD choreography and interaction states.** Start the existing stagger after Descend instead of spending it behind the Gate. Use the shared duration and easing tokens, preserve visual position via transform-only hotspot and depth-marker movement, add consistent quiet press and fine-pointer hover feedback and forced-color focus. CSS plus small React adjustments, with no assets or requests. Budget ≤5 KB gzip. Verify computed entry order, press scale, focus ring, reduced-motion and touch hover, marker positioning, 44 px targets and one unchanged Canvas. Save before/after entry and scene screenshots at both viewports, benchmark, Lighthouse and release/layout checks. The reference observations concern staged motion and consistent focus; the treatment will follow this project's existing palette and iconography.
