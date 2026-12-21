# Descent performance

## Changes

- Measure completed GPU work behind the Gate and choose an initial render scale before descent.
- React to three consecutive severe frames and retain gradual recovery for sustained fast frames.
- Bake periodic water gradients once. Two filtered samples replace repeated fractal evaluations per water fragment.
- Keep the Medium stone textures, relief bevels and dust on Lite. Medium and Lite share the same stone shader program.
- Limit the GPU to one submitted frame in flight, so old camera poses cannot build up in a rendering queue.
- Adapt resolution while moving and restore the selected tier's resting resolution after 750 ms of inactivity. Keep desktop antialiasing and use an unmultisampled framebuffer on touch devices.
- Advance scroll damping using elapsed time up to 250 ms on slow frames.

## Local verification

The same 8-second native-scroll sweep ran in Chromium with SwiftShader at 390×844 and 1440×900. The mobile viewport used a device scale factor of 2. These are software-renderer measurements and vary with host load.

| Viewport | Before mean | After mean | Before worst | After worst |
| --- | ---: | ---: | ---: | ---: |
| Mobile | 244.9 ms | 70.9 ms | 516.7 ms | 166.8 ms |
| Desktop | 621.8 ms | 267.8 ms | 866.7 ms | 566.6 ms |

The final scene checks captured the carving and shaft views at both sizes without browser or shader errors. The sampled Medium renderer reached 25 draw calls and 64,476 triangles. See the JSON files for frame distributions and individual renderer samples.

The paced, touch-emulated final run is recorded in `final.json`. Actual scene submissions averaged 28.9 ms on mobile and 127.4 ms on desktop. Earlier sweeps used viewport sizing without touch emulation, so their mobile figures are not directly comparable. The experimental vertex-lighting change in `vertex-lit.json` was slower and was removed.

All 59 tests, lint and the production build passed. Software rendering remains slow at desktop size. Physical low-end Android, iOS and GPU-accelerated desktop devices still need testing before claiming consistent frame rates across devices.

## Reproduce

With a production preview running, execute `node scripts/measure-descent.mjs http://127.0.0.1:4173/ after` and `node scripts/review-descent.mjs http://127.0.0.1:4173/`. Install Playwright Chromium first.
