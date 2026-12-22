# Lag-fix baseline

The production build at `6052690` was served with `vite preview`. The hardware renderer identified by `WEBGL_debug_renderer_info` was Intel Graphics over Direct3D11. Each viewport completed a 20-second linear top-to-bottom scroll sweep. `baseline.json` records the 120-render rolling FPS and 120-frame rAF timing window nearest each requested progress position.

The 390×844 run is a workstation viewport emulation and does not represent a physical phone. Canvas CSS width is 1424px at the 1440px viewport and 375px at the 390px viewport because the browser reserves a vertical scrollbar. At p=0, the experience is demand-paused, so frame-rate fields are unavailable until the first scroll input. The worst desktop frame observed was 55.4ms at p=0.34; the lowest desktop 1%-low was 21.0 FPS at that position. The emulated phone viewport was paced by the workstation's ~144Hz display and must not be interpreted as a phone result.

Screenshots: `baseline/desktop-p*.png` and `baseline/phone-p*.png`. They use the production preview and `?debug=1&skipGate=1&p=...` harness. The central tank image at p=.55 was inspected at both dimensions; no route transition or missing scene was observed.

The suspect-toggle cost table is not populated yet. The existing app has no independent runtime toggles for wall bands, stone shading, post effects, MSAA, shafts or the GPU fence. Those variants need a controlled per-suspect run added before their costs can be attributed; no guessed figures are included here.
