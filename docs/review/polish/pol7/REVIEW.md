# Pol7 surface review

The before folder contains Pol6 dialog captures. The attempt-1 folder contains all 108 Pol7 states. The mobile About and desktop HUD captures were inspected. Dialogs have a quiet inset highlight and static local grain. The scene remains visible through the scrim.

The surface probe records zero active element filters, an 8px dialog backdrop while paused, no additional frames during a one-second pause, and no backdrop after dismissal. The photo request renders one frame while paused. The exit animation fades the backdrop before resuming rendering.

G1 and G2 passed with 55 tests and zero token violations. G3, G5, G6 and G7 passed the 108-state audit with 1527 text runs and maximum CLS 0.00481. G4 measured Medium 300.99 ms and Lite 138.65 ms against the current-host release-2.1 archive at 302.34 and 139.98 ms. Lighthouse scored 68. Gate and lazy sizes were 293695 raw and 262397 gzip bytes. Renderer peaks remained 39/87374 and 37/79808, with one Canvas and 22 programs. The stability check passed. The extended feature harness stalled in its accelerated film test on repeated runs, so its complete rerun remains unverified.
