# Phase 5 review

Descend creates one Web Audio context and fades the 0.6 master in over 1.2 seconds. The wind drops from 400 to 150 Hz and disappears by Act IV. The 55 and 82.4 Hz room tones deepen, modulated water comes in, and the mix recedes near the bottom before the ascent swell. The niche tick is synthesized in the same mixer.

Water and audio use the same Act III drip epoch and deterministic events. The mixer schedules 160 ms ahead, and the ripples read the same timestamps. Muting leaves the transport running. Five stereo noise impulses cover 0.8 to 4.5 seconds. A pair of convolvers crossfades over 480 ms and switches buffers only on its silent side.

The output passes through the compressor and a bounded waveshaper. The debug meter samples the higher peak of the two output channels. It is visible only with both `debug=1` and `hud=1`.

## Verification

- AC-12 was exercised in Chromium using native Web Audio nodes. The browser verified that Gate creates zero contexts before the gesture, Descend creates one, and the blocked-audio chip can resume that same context after a simulated refusal.
- The native filter changed from 400 to 150 Hz. The convolver used 0.8-second stereo and 4.5-second deep impulses. The test observed both room frequencies, a scheduled drip, and the niche tick. It verified mute and unmute and simulated both visibility transitions.
- The measured stereo output peak during the ascent sample was 0.123, or −18.2 dBFS. The output ceiling bounds transients independently of the compressor.
- All 38 tests, lint, and the production build passed. The native audio and renderer checks reported no application errors.

Both debug captures were reviewed. The meter fits under the sound controls and stays clear of the caption and bottom-left badge area. [390 × 844](phase-5/audio-meter-390x844.png) · [1440 × 900](phase-5/audio-meter-1440x900.png)

## Renderer and build

| Tier | Peak draw calls | Peak triangles |
| --- | ---: | ---: |
| Medium | 25 | 87,754 |
| Lite | 23 | 77,340 |

| Output | Gzipped |
| --- | ---: |
| Entry JavaScript | 58.65 kB |
| Lazy Scene | 75.90 kB |
| Three.js vendor | 178.75 kB |
| Entry CSS | 5.47 kB |
| HTML | 0.78 kB |

The iOS hint is implemented as a once-per-session notice. Actual iOS Safari unlock and Silent Mode behavior remain unverified on hardware.
