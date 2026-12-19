\# AUTOPILOT: R3 -> premium benchmark -> release (resumable)



\## How to run

\- You run unattended. Never ask me questions. Decide, and log decisions in docs/PROGRESS.md.

\- This file is the source of truth. Tick items as you finish them. On "continue", resume at the first unchecked item. Never redo ticked items.

\- Usage limits may interrupt you: keep items small, commit after every sub-step, and keep docs/AUTOPILOT\_LOG.md current.

\- Read the repo before assuming file names; R2 may have renamed things.



\## Preconditions

\- git tag r2 exists and test, lint and build pass. If not, stop and report.

\- Run `git status`; the tree must be clean before each item.



\## Global rules

1\. Follow AGENTS.md including the v2 performance rules. Copy and facts only from PRD sections 10 and 11. New UI strings go in content/copy.ts with the content-lint test; no new factual claims.

2\. Identity: a quiet, reverent film. No mascots, chatbots, popups, banners, e-commerce patterns, confetti, autoplay video, scroll hijacking, or anything copied from reference sites.

3\. No new runtime network requests, analytics or third-party fonts. No new dependencies unless listed in AGENTS.md.

4\. No self-scoring. Use the objective checks in each item.



\## Gates (an item may be ticked and tagged only if all pass)

G1 tests, lint, build clean.

G2 Canvas never remounts; shader program count stable after warm-up.

G3 Medium bench cost <= previous tag x 1.10 (x 1.15 for ornament items).

G4 Gate path <= 300 KB; 3D chunk <= 1.5 MB gzipped; Lighthouse mobile performance >= previous - 3.

G5 keyboard, reduced-motion and content-lint checks pass; no horizontal overflow at 360px; UI clear of the Embarko badge keep-out.

G6 before/after images and numbers saved under docs/review/<item>/.

Failure policy: up to 3 attempts per failing gate. If still failing, revert that item to the previous tag, log the cause in docs/AUTOPILOT_LOG.md, and mark the heading [~] (skipped) instead of [ ]. Continue to the next item. Mark finished items [x].



\## Queue (ordered by impact so the best work lands first)



\### \[x] 1. R3 baked lighting (tag r3)

In a Web Worker at warm-up, voxelize all block lists (stairs, walls, pavilions, recesses, tank, brackets, plateau, shaft) into an occupancy grid, x -8..70, y -32..12, z -12..12, at 0.5 m (High) or 0.75 m (Medium/Lite). Bake: (a) ambient/sky-visibility AO (24 cosine rays per voxel); (b) sun-visibility volumes at five slider keys (0, 25, 50, 75, 100) with jitter for soft penumbra. Upload as R8 3D textures. The stone shader samples AO and interpolates the two nearest sun volumes by slider value; delete roofShadow, beamPool and any loops; add a warm bounce term from sun visibility and a cool sky term from AO. Keep the visible light-shaft meshes. Bake time budget 1.5 s in headless Chromium here; if above 4 s, lower resolution.

Objective: no for-loops in the stone fragment shader; Medium cost down >= 30% vs r2; the hard curved shadow edge in S3 becomes a soft gradient; corner contact darkening visible.



\### \[x] 2. R4a environment, start frame and grade (tag r4a)

Terrain ring (large displaced plane, baked dry-earth albedo and normal, low undulations away from the cut), distant haze band and a procedural silhouette line (instanced cards), a few shrubs for scale, an analytic atmospheric sky (Rayleigh/Mie gradient, sun disc, halo, thin drifting clouds), soft long shadows near the cut. Split-tone grade (warm light, cool teal shadow), subtle filmic curve, 3% grain, cheap vignette.

Objective (scripts/image-metrics.mjs vs R0 baseline): S1 top-third vs bottom-third luminance gap >= 15%; hue std-dev at S1 and S3 >= 1.5x baseline.



\### \[x] 3. R5a live Gate (tag r5a)

Replace the CSS cone with the live S1 canvas behind the title (slow camera breathing, same sun shaft). Keep the static CSS Gate for first paint and no-WebGL; crossfade to live over 700 ms when warm-up finishes. The Gate colours must match S1 so Descend causes no tonal jump.

Objective: FCP not worse than before; no frame > 100 ms during the transition; Playwright test covers it.



\### \[ ] 4. R4b ornament (tag r4b) (skipped: portrait S7 Laplacian 1.732× R0, below 2× after three fixes)

Pillars with stepped bases, square-to-round shafts and carved capitals with brackets; ornamented frieze bands (normal-mapped lotus, scroll, kirtimukha-like rosettes, lattice, horse/elephant/lion motifs); at least 120 relief panels along the walls sampling a procedurally generated relief atlas (abstract, respectful, no copying real panels), keeping the 8 interactive niches as hero panels; finer ornament on shaft bracket rings.

Objective: Laplacian variance at S5-S7 >= 2x R0 baseline; draw calls <= 150; G3 uses x1.15.



\### \[x] 5. P1 capture reference sites (view only)

Visit https://campuscravefood1829.embarko.app/ and https://dejaq.embarko.app/ once per viewport (390x844 and 1440x900) with Playwright. No logins, forms, checkout or repeated hammering. Save everything to docs/review/premium/refs/ (gitignored; never shipped). Capture:

\- screenshots at 0.3, 1, 2 and 4 s after load, then every 0.8 viewport heights down the page;

\- hover, focus and press states of up to 20 interactive elements (desktop);

\- FCP, LCP, CLS, request count, transfer size;

\- fonts (family, size, weight, letter-spacing, line-height on h1, body, button);

\- transition and animation durations and timing functions of interactive elements;

\- whether they use a preloader, custom cursor, scroll-linked effects, page transitions, sound, sticky nav;

\- how they behave with prefers-reduced-motion.

Write neutral factual notes to docs/review/premium/refs.md. If a site is unreachable, log it and continue.



\### \[x] 6. P2 parity matrix and plan

Build docs/review/premium/parity.md: a table of concrete craft signals observed in the references plus these baseline signals: motion in the first 3 s; load choreography; hover, focus and press feedback on every interactive element; one easing and duration system; cursor treatment (desktop fine pointer only); text reveals; transitions between modes; loading, empty and error states; sound or haptic feedback; microcopy consistency; icon consistency; focus ring; safe areas; reduced-motion parity; theme-color, apple-touch-icon, manifest; social preview; 404 page.

Columns: signal | CampusCrave | DejaQ | ours (present/partial/absent) | evidence | relevant to Rani ki Vav? | plan item.

Choose at most 8 improvements. Each must fit the quiet tone, cost <= 5 KB gz or be CSS-only, add no runtime requests, and be measurable. Candidate ideas to choose from by evidence, not obligation: desktop cursor ring; refined press/focus feedback; staggered HUD intro; mode cross-fades; a credits panel; a loading progress tied to real warm-up percent; subtle haptics; tabular numerals and optical alignment in the depth readout; ruler tick animation; 404 page; manifest and touch icon; share toasts.



\### \[x] 7. P3 implement the plan (tag p3)

Implement each plan item with a Playwright test, before/after images, and an updated parity.md. Run the gates after each item.



\### \[x] 8. R5b premium features (tag r5b)

Time-of-day grade (slider also drives sky colour, light temperature and shaft colour, interpolating baked sun volumes; label it illustrative); cross-section SVG panel (seven flights, four pavilions, 23 m tank, 30 m shaft with a live marker; only facts F2 and F3); photo mode (1080x1350 frame with "Rani ki Vav, {depth} m" and the hashtag; share or download; must not break the live canvas); film mode (hide HUD, letterbox, 75 s eased auto-descent, ends on the closing card, any touch cancels).

Objective: each feature has a Playwright test; keyboard and reduced-motion paths work.



\### \[x] 9. P4 release (tag release-2.1)

Run test, lint, build, bench, Lighthouse and check:release. Update the AC table (AC-15 stays "device pending" until real ?perf=1 reports exist). Produce final contact sheets, the CHANGELOG and the upload zip. Print a summary of ticked, skipped and failed items.

