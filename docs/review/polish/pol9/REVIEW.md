# Pol9 budget review

The 4x CPU-throttled CDP run covers a 20-second scroll and ten-second idle period. The Pol1 composited baseline peaked at 44 layers and settled at 25. The final run peaked at 32 during caption entrances and settled at 17. The starting target of 30 was met in the settled scene and narrowly exceeded during transient animation. Idle script time and React renders were zero, with task time 2.61% of wall time. Scroll layout was 3.58/s and style recalculation 5.32/s. React renders were 50.65/s during scroll versus 51.28/s in Pol1.

Hotspot positions now update directly in the scene frame. React tracks the visible indices. Reading uses intersection observation for the active section, with a passive scroll listener for continuous progress. HUD containment retains room for labels and focus outlines. Only the highlighted hotspot pulses. Caption words retain their stagger.

All G1–G8 checks passed. The 108 captures and 1527 text measurements passed with max CLS .00481. Lighthouse scored 63 against the recorded same-host release archive score of 59. Gate 294304 raw bytes, lazy 262437 gzip. Medium/Lite measured 276.19/129.68 ms. Renderer peaks remained 39/87374 and 37/79808, with one Canvas and 22 stable programs. Reading navigation and nested release checks passed.
Final post-correction benchmark measured 281.77/131.06 ms. The earlier 276.19/129.68 ms run is preserved alongside it.
