# Art direction: Rani ki Vav

## North star
A quiet, reverent film that you control with your thumb. Light is the protagonist. The journey moves from blinding plateau glare, through stone and shadow, to cool silence and water, then back up toward the sky. It must feel designed, with intentional composition, weighted motion, and restraint. It must never feel like a tech demo.

## The five-frame storyboard (the look I want, in words)
1. THRESHOLD: warm pale sand sky and flat ground, a soft sun disc with glare. The headline is in a dark, refined serif. A narrow, almost black rectangular opening in the ground holds a slanted gold shaft of light. One small pill button, "Descend".
2. DESCENT: umber darkness. Stairs shrink toward a vanishing point like stacked steps. A translucent gold light shaft cuts diagonally. A thin ruler runs down the left edge with tick marks (0, 10, 20 m). One quiet serif caption, bottom third.
3. CARVINGS: warm dark stone wall with rows of recessed niches. Each holds an abstract relief figure. One niche is picked out with a gold rim of light. A small cream card slides up with a short title and "Tap a niche".
4. WATER: deep teal. A shaft of gold light falls from above and lands on dark still water as a glowing patch. Concentric aqua ripples. A big readout shows the depth in metres. Almost no UI.
5. ASCENT AND CLOSE: the camera rises. The final view looks straight up the circular shaft at a bright sky disc, with rings of stonework leading the eye. A dark card with a large gold depth number and one madder-red "Share my depth" button.

## Shot list (the build is judged against these frames; see PRD §7.5 for camera values)
S1 p=0.00 Plateau: flat sand-100 ground to a hazy horizon, warm sky gradient, soft sun glare, a dark rectangular cut ahead with a gold column of light dropping in. Camera low and wide. Slight heat shimmer on the horizon. Space left clear for the first caption.
S2 p=0.06 The lip: the cut opens like a mouth. The first flight of steps plunges west into deep shadow. A bright sunlit rim of stone along the edge. Strong vignette.
S3 p=0.12 Entering: stairs fill the lower half, walls converge to a vanishing point, a diagonal light shaft full of dust, pavilion A's pillars in silhouette.
S4 p=0.20 Mid-flight: a rhythm of repeating pillars like a nave. Alternating stripes of warm light and deep shade on the steps. Fog begins. Colour shifts toward umber.
S5 p=0.28 Pavilion B: looking up, lintels and brackets frame a bright rectangle of sky. First real sense of verticality. A god-ray.
S6 p=0.36 Deeper: cooler and darker, with stone texture clearly visible. Teal haze tints the far end. The corridor feels long.
S7 p=0.44-0.50 Carvings: camera side-on to the wall, niches in rows, gold rim light on one, abstract relief figures, hotspots pulsing gently.
S8 p=0.62 Approach: the massive pavilion D at one side, and a rectangle of still dark water ahead holding a faint reflection.
S9 p=0.68 Above the tank: black-teal water, drip ripples, a gold patch where the shaft of light lands, pillars faintly mirrored.
S10 p=0.80 Shaft rim: a circular void, brackets spiralling down in concentric rings, a sky disc far above like a coin, darkness below.
S11 p=0.88 Inside the shaft: rings of brackets above and below, a thin gold thread of light on the pool far below, absolute quiet, depth readout at about 25 m.
S12 p=1.00 Straight up the shaft: a bright sky disc blooming white-gold, rings leading the eye, the closing card fading in.

## Light and colour
- Use only the PRD palette (+ --sky-zenith). Light is gold-300 against umber and teal. Never pure black or pure white; the darkest is umber-950.
- Contrast between acts is deliberate: bright (I) to umber (II-III) to teal (IV) to bright (V).
- Fog does the depth work. Use grading, not extra geometry, to make it feel deep.

## Type and layout
- Large serif captions with generous negative space, left-aligned in the lower third. Mono HUD labels are small and quiet. The HUD must never compete with the scene.
- Words reveal with a soft mask plus rise (staggered 40 ms per word).

## Motion
- Everything is eased and weighted. The camera has a faint handheld breathing. Nothing snaps. Transitions follow PRD §8 exactly.

## Sound mood
- Wind dies away, the room tone deepens, single drips echo, the water hums, silence at the bottom, a slow swell on the way up.

## Signature details (include all)
Heat shimmer at the horizon; dust motes visible only inside light shafts; subtle film grain overlay (about 3%); soft lens vignette; light shafts that react to the sun slider; depth-ruler ticks that light up as you pass; the "TANK 23 M" label that fades in as you reach it; drip ripples on the water; a final bloom on the sky disc; a word-by-word caption reveal.

## Anti-basic rules (a failure on any of these means the work is not done)
1. No default three.js materials, grey boxes, or default lighting.
2. No OrbitControls. The camera is on the authored path only.
3. No centered generic hero with gradient blobs. The Gate uses the shaft of light.
4. No flat even lighting. Every frame has a clear light source and a dark region.
5. No UI clutter. The HUD stays small, quiet and in the places listed in the PRD.
6. No emoji icons, no default browser controls (style the range input), no unstyled buttons.
7. No linear or unsmoothed motion. Every transition uses the easing tokens.
8. No fake detail: if an element has no purpose in the shot, remove it.

## Review rubric (score each shot 0-5; all shots must reach 4 or more)
Light, composition, material and texture, colour grade, depth and fog, typography and UI restraint, motion feel.