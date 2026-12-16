PRD: "Rani ki Vav", a scroll-driven 3D descent (final v2.0)
1. Product

One line: an 11th-century stepwell you descend into by scrolling, from blinding plateau light, down the stairs and past the carvings, to the tank and the deep well shaft, then back up toward the sky.

What gets built: a single-page static WebGL site, mobile-first, with procedural 3D (no model or texture files), synthesized sound, a sun slider that moves light across the stone, 8 tappable carved niches with sourced mini-stories, a shareable "depth" card, and a text-based reading mode.

Audience: Embarko judges and the public on phones, spending 30 seconds to 3 minutes.

Goals (official scoring: Work 400, Video 300, Reach 300):

Work: original idea, a first screen that wows, and it works on a phone.
Video: the first 3 seconds (light shaft, then the camera plunging with an echo) are the hook.
Reach: a shareable depth card, plus link previews.

Non-goals: accounts, a backend, live data, maps, VR, other languages, visiting information.

2. Rules for the builder
Priorities in order: cinematic quality of the descent, then phone performance, then content accuracy, then extras.
No external image, video, audio or 3D-model files. Everything is procedural or synthesized.
Only use facts from the Fact Bank (section 11). Do not add any other historical or architectural claim.
No placeholder text may ship. Do not add features beyond this document. When something is unspecified, choose the simplest option that fits the tone.
Depict the religious imagery respectfully. Use abstract relief silhouettes only, and never copy a specific carved panel or use photographs.
3. Platform, tech stack and setup

Hosting: static files, deployed to <name>.embarko.app. No server code and no environment variables. Phase 0 must confirm the deploy works and the app is kept. When the Embarko tool asks whether to keep the app, answer yes, because the official page says unkept apps are deleted after 24 hours.

Browsers: iOS Safari 16+, Chrome Android (current), desktop Chrome, Safari, Firefox (current).

Stack: Vite, React 18, TypeScript, three, @react-three/fiber, @react-three/drei, @react-three/postprocessing, Zustand, and the Web Audio API (no audio library). Use a mutually compatible version set (React 18 with R3F v8 is the safe choice).

bash
npm create vite@latest rani-ki-vav -- --template react-ts
cd rani-ki-vav
npm i three @react-three/fiber @react-three/drei @react-three/postprocessing zustand
npm i @fontsource/cormorant-garamond @fontsource/inter @fontsource/ibm-plex-mono
npm i -D @types/three

Vite config: base: './', build.target: 'es2020', a separate vendor chunk for three, and React.lazy for the Scene so the Gate renders first.

Fonts (bundled locally, Latin subset): Cormorant Garamond 500 and 600 for display and captions, Inter 400 and 500 for UI and body, IBM Plex Mono 400 for HUD labels and numbers. Preload only Cormorant 600.

Folder structure:

src/
  main.tsx  App.tsx
  state/store.ts
  scene/ Scene Plateau Corridor Pavilions Tank Shaft Brackets Water Sun LightShafts Dust Niches Sculptures CameraRig PostFx
  scene/materials/ stone.ts water.ts shaft.ts
  audio/ engine.ts layers.ts impulse.ts
  ui/ Gate Hud DepthRuler SunSlider Caption NicheCard Closing ListView Sources About ShareModal
  content/ copy.ts facts.ts sources.ts
  lib/ quality.ts sun.ts shareCard.ts damp.ts
  styles/ tokens.css global.css
public/ favicon.svg og-image.png

Layout rule: one <main id="scroll"> with height 700svh, and a position:fixed stage holding the Canvas with pointer-events:none, so touch always scrolls. Hotspots and all UI are DOM elements overlaid on top.

4. Design system
4.1 Palette (and why it's authentic)

The palette is built from the monument's own scene as an artistic interpretation: warm lit stone against a plain plateau, deep shade in the stairs, cool water at the bottom, and gold for shafts of light. Two small accents come from the Patola-style lattice designs found on the real northern entrance wall (see F8): madder red and indigo. It makes no claim about the actual stone colour or material.

css
:root{
  --sand-100:#F3E3C3; --sand-300:#D9B98A; --sand-500:#A8845A; --sand-700:#8F6D48;
  --umber-800:#3A2A1E; --umber-900:#2B1D14; --umber-950:#1B120C;
  --teal-900:#0B2A2E; --teal-700:#12464C; --aqua-300:#9FE1CB;
  --gold-300:#F5D58A; --cream-100:#F6EBDD;
  --madder-600:#A5342B; --indigo-700:#1F2A5C;
}
Role	Token
Plateau glare / sky	sand-100
Lit stone	sand-300, sand-500
Shaded stone	sand-700, umber-800
Deepest shadow	umber-900, umber-950
Water	teal-700, teal-900, aqua-300 highlights
Light shafts, hotspot rings, slider thumb	gold-300
Text on dark	cream-100
Primary button, share button	madder-600 with cream text
Pattern accent (share card lattice only)	indigo-700 with gold lines

Contrast: cream-100 on umber-900 is above 12:1, gold-300 on umber-900 above 9:1, cream-100 on madder-600 about 6.4:1, and umber-900 on sand-300 about 8:1. All pass WCAG AA.

4.2 Per-act colour grade (blend with smoothstep over ±0.03 in p, ACES tone mapping)
Act	Fog colour	Fog near / far	Ambient	Sun intensity	Shaft opacity	Bloom
I	sand-100	40 / 160	#FFF1D6, 0.9	2.2	0.35	0.35
II	sand-300 → umber-900	14 / 100 → 60	0.9 → 0.45	1.6	0.40	0.35
III	umber-900	9 / 60	#C9A57A, 0.35	1.2	0.35	0.40
IV	teal-900	7 / 55	#5FA8A0, 0.25	1.0	0.55	0.50
V	teal-900 → sand-100	20 / 120	0.9	2.0	0.50	0.40
4.3 Type
Use	Mobile	Desktop	Font
Gate title	44px / 1.05	88px	Cormorant 600
Captions	30px / 1.15	52px	Cormorant 500
Card heading	24px	28px	Cormorant 600
Body	16px / 1.5	17px	Inter 400
HUD labels	11px, tracked 0.14em, uppercase	12px	Plex Mono 400

Captions and the depth readout sit over a soft scrim: linear-gradient(to top, rgba(27,18,12,.55), transparent 60%) plus text-shadow: 0 2px 24px rgba(0,0,0,.55).

4.4 Shape, spacing and motion tokens
8px spacing grid. Buttons are pills (44px high, radius 22px). Cards have radius 12px. No drop-shadow boxes. Use a 1px rgba(246,235,221,.18) border for separation.
--ease-out: cubic-bezier(0.22,1,0.36,1) and --ease-in-out: cubic-bezier(0.65,0,0.35,1).
Icons are inline SVG, 24px, stroke 1.5, cream: sound on/off, book (reading mode), close, share, replay.
Primary button: madder-600, cream text, hover (desktop) lightens about 6% and rises 1px over 200 ms, active scales to 0.98.
5. Experience script (700svh total)
Act	p range	Scroll height	Content
Gate	before scroll	none	title, Descend button
I Threshold	0.00-0.12	84svh	flat bright plateau and the sudden opening
II Descent	0.12-0.43	217svh	seven flights, four pavilions
III Carvings	0.43-0.64	147svh	slow drift past 8 niches
IV Tank and shaft	0.64-0.90	182svh	the tank (23 m), the shaft, the dark water
V Ascent	0.90-1.00	70svh	rise up the shaft toward the sky, closing card
6. Screens and UI
6.1 Gate
Background: radial-gradient(120% 80% at 50% 110%, #3A2A1E 0%, #2B1D14 55%, #1B120C 100%) plus a faint inline-SVG noise overlay at 6% opacity.
A centered light shaft (CSS): a trapezoid via clip-path, about 18vw wide, filled with linear-gradient(to bottom, rgba(245,213,138,.55), rgba(245,213,138,0)), pulsing opacity 0.55 to 0.75 over 6 s, ease-in-out, infinite.
Title "Rani ki Vav" (display). Subtitle "A descent into the Queen's Stepwell." Hint "Best with sound. Scroll to descend."
Primary button Descend (disabled with a small spinning ring until the 3D chunk is ready, label "Preparing the descent…"). Secondary link Reading mode. Tertiary link Lite.
Footer note: "A stylized 3D reconstruction. Depths are illustrative."
The Gate must paint as plain HTML and CSS in under 2 seconds, before any 3D code loads.
6.2 HUD (all position:fixed, respecting env(safe-area-inset-*))
Element	Placement
Wordmark "RANI KI VAV" (mono 12px)	top 16px, left 16px
Sound toggle, Reading mode icon	top 12px, right 12px, 44px targets, 8px gap
Depth ruler	left 12px, top 88px, bottom 112px, 28px wide, hairline with ticks every 5 m (0 to 30), gold marker, readout in mono, label "ILLUSTRATIVE DEPTH"
Landmark labels on the ruler	"TANK 23 M" and "SHAFT 30 M" (both published figures, F3)
Sun slider ("Chase the light")	bottom calc(env(safe-area-inset-bottom) + 72px), centered, min(80vw, 320px) wide
Scroll hint arrow	bottom center, fades after 4 s of movement
Captions	left 56px, right 24px, bottom 24svh (desktop: left 8vw, max-width 720px)

Embarko keep-out: every screenshot of an Embarko app shows an "Embarko" pill in the bottom-left, about 100×32px and 16px from the edges. Keep all UI out of the bottom-left 140×64px.

Sun slider: 2px cream track (40% opacity) with a gold fill, a 20px gold thumb with a 3px cream ring that scales to 1.15 while dragging, plus a small sun icon at the left end. Label in mono 11px: "CHASE THE LIGHT". A one-time hint (4 s): "Move the sun. Watch the light travel the stairs."

6.3 Niche card
Cream card, radius 12px, heading in Cormorant 600, 2-3 lines of body, a "Source" link (opens the Sources drawer), and a close button.
Mobile: bottom sheet, max height 55svh. Desktop: 360px card anchored right with 24px margin.
The camera pauses its drift while a card is open. Closing restores the exact scroll position.
6.4 Closing card (Act V, p ≥ 0.93)

Heading, body, four buttons: Share my depth, Sources, About, Replay. Full copy in section 10.

6.5 Reading mode

A plain, scrolling page in the same palette, with one section per act, every caption, all 8 niche texts, the fact notes and the sources. It is the fallback for no WebGL, reduced motion, screen readers and slow phones.

6.6 Sources drawer, About card, Share modal

See sections 10, 11 and 12.

7. 3D world specification

Units and axes: 1 unit = 1 metre. +X points west (the entrance is at x = 0 on the east, the well at the west end, F2). Y is up with ground at 0. Z is across the width (±10). The numbers are the model's illustrative layout, built on UNESCO's published landmarks (F2, F3). They are not survey data.

7.1 Layout (floor height along the central axis)
Element	x range	Floor y
Plateau (flat, wide)	-60 to 0	0
Flight 1	0-6	0 → -2.5
Pavilion A (1 storey)	6-11	-2.5
Flight 2	11-15	-2.5 → -5.5
Flight 3	15-18	-5.5 → -8.5
Pavilion B (2 storeys)	18-23	-8.5
Flight 4	23-26	-8.5 → -11.5
Flight 5	26-29	-11.5 → -14.5
Pavilion C (3 storeys)	29-34	-14.5
Flight 6	34-37	-14.5 → -17.5
Pavilion D (4 storeys)	37-42	-17.5
Flight 7	42-46	-17.5 → -22
Tank, 9.5 × 9.4 m, floor -23, water surface -22	46-55.5	z ±4.7
Well shaft, circular, centre x = 60.5, radius 5, bottom -30	55.5-65.5
Seven flights, four pavilions with storeys increasing westward (1 to 4, illustrative), and the shaft opening to the sky.
Corridor is 8 m wide (z ±4). Outer walls at z = ±10, stepped to follow the descent. Total about 65 m long and 20 m wide.
Stairs: rise 0.20 m, run 0.40 m. Each flight is made of instanced steps.
Pavilions: 0.6 m square pillars every 4 m on both sides, 3.2 m per storey, with lintels, simple brackets and flat roofs. Cut the upper storeys short on the outside edge (no full roofs) to reflect that some storeys are missing in reality (F7).
The tank is a rectangular basin with stepped sides, still water, and a passage into the shaft.
Shaft: a cylinder with a dark void down to -30, a pool at the bottom, and cantilevered brackets every 5 m whose projection grows with height, ornamented (F8).
The plateau is a plain flat plane with a sudden rectangular cut at x = 0, the "drop from a plain plateau" image (F2). Add faint distant haze at the horizon.
7.2 Materials (procedural shaders, one shared stone material with uniforms)

Stone (fragment logic):

Coursing: 0.30 m high courses, 0.60 m blocks, alternate courses offset 0.30 m. Joints are 1.5 cm dark lines with a 0.5 cm soft edge.
Per-block tint variation ±6% lightness from a hash of the block id.
Base colour ramp sand-300 → sand-500 → sand-700 by fbm(p*1.8) (large mottling) plus fbm(p*9)*0.15 (grain).
Weathering: darken near the bottom of walls and in joints, and add a faint warm bounce on upward-facing faces.
Depth grade: mix(lit, umber, smoothstep(0.0, 22.0, -worldPos.y)) so deeper stone turns umber.
Lighting: Lambert from the sun direction plus a hemisphere ambient and the act's fog colour.

Water: a plane with two scrolling fbm normal layers (different speeds and scales), fresnel tint (teal-900 → teal-700 → aqua-300 at grazing angles), sun glints, and an added gold additive patch where a light shaft meets the surface (instead of true reflections).

Light shafts: open-ended cone or cylinder meshes with an additive shader. alpha = pow(1 - radial, 2) * (0.6 + 0.4*noise(scroll)) * uOpacity, fading near the camera (soft-particle fade within 2 m). Two main shafts: the entrance shaft (follows the sun vector) and the shaft opening above the well (a bright column going up).

Dust: Points with a canvas-generated radial sprite, drifting slowly; brighter inside shafts via the shader. Counts: High 450, Medium 150, Lite 0.

7.3 Sun system
Slider s (0-100) maps t = s/100. Compass azimuth az = 90° + 180°·t (east to west). Elevation el = max(6°, 72°·sin(π·t)).
With +X = west and +Z = south, the vector toward the sun is S = (−sin(az)·cos(el), sin(el), −cos(az)·cos(el)), and the directional light points along −S.
Default s = 30. Damp slider changes with 1 − exp(−dt·8).
This is artistic only. The UI must not claim a real solar alignment at the monument.
7.4 Niches and sculptures
8 niche relief panels, each a stone recess with an abstract silhouette, made from THREE.Shape extruded about 0.15 m. Build one figure generator (head circle, torso, limbs) with 8 pose presets: standing multi-armed, reclining on coils (Vishnu on Shesha), cosmic figure, battling figure, dancing pose, serpent maiden with swan, everyday scene (two figures), pattern panel (lattice, lion/elephant motifs).
Niche positions (wall surface z = ∓9.8), all facing the corridor:
#	x	y	Side	Topic
N1	23	-7.0	left	Dashavatara
N2	27	-11.0	right	Sheshashayi Vishnu
N3	30	-13.0	left	Vishwarupa Vishnu
N4	33	-13.0	right	Durga
N5	36	-15.0	left	Apsaras
N6	39	-16.0	right	Nagakanya and dancers
N7	42	-16.0	left	Everyday life
N8	44	-18.2	right	Patterns and beasts
Sun highlight rule: slider value s highlights niche k = min(8, 1 + floor(s/12.5)) with a gold rim light, and the others dim to 60%.
Hotspots are DOM buttons. Each frame, project the niche's 3D position to screen coordinates and position a 44px button with a pulsing ring. Only show hotspots within 12 m of the camera and in front of it. They are keyboard-focusable in order.
7.5 Camera path

Catmull-Rom spline through these waypoints (starting values, tune visually). FOV 55° landscape, 62° portrait. Near 0.1, far 220.

p	Camera (x, y, z)	Look-at
0.00	(-16, 6, 0)	(6, -2, 0)
0.06	(-4, 2.4, 0)	(12, -4, 0)
0.12	(3, 0.6, 0)	(16, -5, 0)
0.20	(13, -3.2, 0)	(24, -8.5, 0)
0.28	(21, -6.8, 0)	(31, -12.5, 0)
0.36	(25, -10.4, 0)	(33, -14.5, 0)
0.44	(28, -11.4, 2.5)	(30, -12.5, -9.8)
0.50	(32, -12.8, -2)	(33, -12.8, 9.8)
0.56	(37, -15.0, 2)	(39, -15.8, -9.8)
0.62	(42, -15.8, -1)	(44, -18.2, 9.8)
0.68	(44, -18.0, 0)	(52, -21.5, 0)
0.74	(50, -19.6, 0)	(60.5, -24, 0)
0.80	(57, -21.0, 0)	(62, -27, 0)
0.88	(60.5, -25.0, 0)	(60.5, -30, 0)
0.94	(60.5, -12, 0)	(60.5, 6, 0)
1.00	(60.5, 5, 0)	(60.5, 40, 0)
Depth readout: depth = clamp(-camera.y, 0, 30), rounded to the nearest metre. The share card uses the maximum depth reached (about 25 m).
Smoothing (frame-rate independent): smoothed += (target − smoothed) * (1 − exp(−dt·6)), with dt clamped to 0.05 s.
Handheld sway: 0.015 m amplitude at 0.25 Hz and 0.37 Hz on two axes, disabled under reduced motion.
Camera speed drops near the niche zone (p 0.44 to 0.62) so cards can be read.
Act V ends looking up the shaft through its opening at the sky disc.
7.6 Post-processing and tone

High tier only: a subtle vignette and a light bloom on shafts (intensity per act in 4.2). ACES tone mapping on all tiers. No real-time shadow maps.

8. Animation and transition spec
Event	Spec
Descend pressed	button fades 200 ms, gate fades 700 ms (--ease-out), canvas fades in over 900 ms, audio fades in over 1200 ms, scrolling enabled at 600 ms
HUD entrance	staggered 120 ms apart, 400 ms each, opacity plus 8px rise
Captions	in 600 ms (opacity plus 12px rise), out 400 ms (8px up). One caption at a time. Fast scrolling jumps to the caption whose window contains p
Act changes	colour grade blends with smoothstep over ±0.03 p, never a hard cut
Hotspot ring	scale 1 to 1.6, opacity 0.8 to 0, 1800 ms loop
Niche card	open 320 ms (24px rise plus fade), close 240 ms, backdrop dim 0.35 over 240 ms
Sound toggle icon	crossfade 150 ms
Sun hint	shows once for 4 s, fades 400 ms
Reading-mode switch	300 ms crossfade, then unmount the canvas
Replay	smooth-scroll to top over 1.6 s with --ease-in-out (instant under reduced motion)
Share modal	sheet rises 320 ms, backdrop 240 ms

Microinteractions: Android phones vibrate 8 ms on niche open (navigator.vibrate?.(8)), buttons use the hover/active states from 4.4, and no motion runs faster than 150 ms.

9. Audio (all synthesized, Web Audio API)

Start only after the Descend tap. Master gain 0.6 into a compressor. Pause when the tab is hidden. If audio is blocked, show a small "Tap to enable sound" chip. On iOS, the silent switch can mute web audio, so show a one-time hint: "Turn off silent mode for sound."

Layer	Source	Depth behaviour
Wind	white noise → band-pass	centre 400 Hz at the surface to 150 Hz at the bottom, gain fades out by Act IV
Room tone	sines at 55 Hz and 82.4 Hz, slow LFO	gain rises with depth
Drips	sine blips 1.2-2.5 kHz, fast decay, random every 1.5-4 s	start in Act III
Reverb	ConvolverNode with a generated impulse (decaying noise)	0.8 s at the surface up to 4.5 s at the bottom
Water	low-passed noise with slow amplitude modulation	fades in during Act IV
UI tick	very short soft click	on niche open

Toggling mute fades the master gain over 400 ms.

10. Content deck (final copy)

Gate: Title Rani ki Vav. Subtitle: A descent into the Queen's Stepwell. Hint: Best with sound. Scroll to descend. Note: A stylized 3D reconstruction. Depths are illustrative.

Captions (windows in p):

C1 (0.01-0.04): Patan, Gujarat. The eleventh century.
C2 (0.045-0.08): Built as a memorial to a king, and attributed to his queen, Udayamati.
C3 (0.085-0.12): It doesn't rise from the ground. It drops into it.
C4 (0.15-0.20): Seven levels of stairs.
C5 (0.22-0.28): Designed as an inverted temple, honouring the sanctity of water.
C6 (0.30-0.36): Four pillared pavilions, each with more storeys than the last as you go west.
H3 (0.44-0.48): Every wall is a story. Then the hint: Tap the glowing niches.
C7 (0.66-0.70): The corridor ends at a tank, twenty-three metres down.
C8 (0.72-0.78): Beyond it, the well: a shaft ten metres across and thirty metres deep.
C9 (0.80-0.85): Then the river moved. Flood silt buried the stepwell for over seven centuries.
C10 (0.86-0.90): Excavated in the 1940s. Restored in the 1980s.

Niche cards:

The ten avatars. The Dashavatara, the ten incarnations of Vishnu, is carved along the walls. Panels include Varaha, Vamana, Parashurama and Kalki.
On the cosmic serpent. Vishnu reclines on the thousand-hooded snake Shesha, afloat on the celestial ocean.
The cosmic form. Vishwarupa, the cosmic form of Vishnu, appears here too. Vishnu's sculptures outnumber those of any other deity.
The goddess. Durga is shown killing the demon Mahishasura.
Celestial beings. One apsara applies lip paint or chews an aromatic twig. Another wards off a monkey clinging to her leg.
Serpent princess and dancers. A nagakanya stands with long hair and a swan. Celestial dancers hold classical poses.
Everyday life. A woman combs her hair and looks in a mirror. Another writes a letter. A mother points at the moon to distract her child.
Patterns and beasts. Lattice designs resembling Patola textiles appear on the northern entrance wall. Kirtimukhas and makaras decorate the pillars, with horses, elephants and lions along the mouldings.

Every card has a "Source" link opening the Sources drawer.

Closing card:

Heading: Rani ki Vav today.
Body: More than 500 principal sculptures and over a thousand minor ones. A UNESCO World Heritage Site since 2014, and on the back of India's ₹100 note since 2018.
Fine print: Our model shows a complete, idealised structure. The real monument is missing some pavilion storeys, and its reconstructed parts are smooth and undecorated.
Buttons: Share my depth, Sources, About, Replay.

About: "Built by [your name] for the Embarko Student Challenge. Everything you see and hear is generated in your browser, with no stock images or audio files. Facts come from the sources listed. This is an educational reconstruction, not an official representation, and is not affiliated with UNESCO or the Archaeological Survey of India."

Meta: Title "Rani ki Vav: a descent into an 11th-century stepwell". Description "Scroll down into Rani ki Vav, the Queen's Stepwell of Patan, Gujarat, in a cinematic 3D experience."

Share text: "I just descended {N} m into Rani ki Vav, a stepwell from the 11th century. Try it: {url} #DeployWithEmbarko"

11. Fact Bank (only these facts may appear on the site)
F1 Identity: Rani-ki-Vav stands on the Saraswati River's banks at Patan and was first built as a memorial to a king in the 11th century. It is designed as an inverted temple honouring the sanctity of water, in the Maru-Gurjara style. whc.unesco.org
F2 Layout: It is oriented east to west, with a stepped corridor starting at ground level, four pavilions whose storeys increase toward the west, a tank, and the well as a shaft. The well drops suddenly from a plain plateau. whc.unesco.org
F3 Published measurements: The tank measures 9.5 m by 9.4 m at 23 m depth, and the well at the western end is a shaft 10 m wide and 30 m deep. The whole monument measures roughly 65 m by 20 m by 28 m. Always write "about". whc.unesco.org Wikipedia
F4 Levels and sculptures: There are seven levels of stairs with sculptural panels, holding more than 500 principal sculptures and over a thousand minor ones. They combine religious, mythological and secular imagery, often referencing literature. whc.unesco.org
F5 Who and when: Construction is attributed to Queen Udayamati, spouse of the 11th-century Chaulukya king Bhima I, and it is generally assumed to be in his memory. Whether she was a widow when she commissioned it is disputed, and sources give different dates. Wikipedia
F6 Burial and restoration: Changes in the Saraswati's bed in the 13th century led to flood silt that preserved the monument for more than seven centuries. It no longer works as a water well. Excavations in the 1940s under Baroda State revealed it, and the ASI restored it from 1981 to 1987. whc.unesco.org Wikipedia
F7 Condition: Some pavilion storeys are missing, but the original design remains recognisable. Reconstructed elements are smooth and undecorated, so they can be told apart from the originals. whc.unesco.org
F8 Carvings: Vishnu's sculptures outnumber all others, including Sheshashayi Vishnu, Vishwarupa Vishnu and the Dashavatara. Durga is shown killing Mahishasura. Apsara carvings include one applying lip paint or chewing an aromatic twig and one warding off a monkey. A nagakanya appears with long hair and a swan, alongside celestial dancers in classical poses. Everyday scenes include a woman combing her hair at a mirror, writing a letter, and a mother pointing at the moon to distract her child. Patola-like lattice designs appear on the northern entrance wall, kirtimukhas and makaras decorate pillar bases and capitals, and horses, elephants and lions adorn pillars and mouldings. The well shaft has ornamented cantilevered brackets. Wikipedia
F9 Recognition: It was inscribed on the World Heritage List in 2014. Since July 2018 it has appeared on the reverse of the ₹100 note. whc.unesco.org Wikipedia

Do not claim:

An exact year of construction (sources give dates such as 1063 and 1032), or that the queen was a widow. Wikipedia
A building material, or any measurement not in F3.
Any claim that the real sun aligns with the structure, any temperature difference, or any ritual use.
Visiting hours, ticket prices, or distances.
How many levels or storeys survive, beyond "some pavilion storeys are missing."

Sources drawer (credit both):

UNESCO World Heritage Centre, "Rani-ki-Vav (the Queen's Stepwell) at Patan, Gujarat" (whc.unesco.org/en/list/922). Its description is licensed CC-BY-SA IGO 3.0, so credit it.
Wikipedia, "Rani ki Vav" (en.wikipedia.org/wiki/Rani_ki_Vav), CC BY-SA.
12. Share card, SEO and previews

Share card: 1080×1350 PNG drawn on a <canvas>, with no network calls.

Background teal-900. A stylized cross-section silhouette of the stepwell in sand-300, with a gold marker at the depth reached.
A thin lattice border (diamond pattern, indigo-700 with gold lines).
Text: "I descended {N} m" (Cormorant 600), "into Rani ki Vav (illustrative depth)", the URL, and a small "Built on Embarko".
Actions: Share (Web Share API with image and text), Save image, Copy link.

Meta: title, description, canonical URL, Open Graph and Twitter tags. og-image.png is 1200×630, generated by script from the same drawing code. Theme colour #2B1D14. A simple arch favicon.

13. Accessibility and fallbacks
Reading mode is reachable from the Gate and the HUD.
prefers-reduced-motion: no sway, and the experience plays as stepped stills with captions. The sun slider still works.
No WebGL2, a lost WebGL context, or a React error all route to reading mode with a short explanation.
Contrast passes AA, focus rings are visible (2px gold), every control has an accessible name, caption changes use aria-live="polite", and hotspots are keyboard-reachable.
No cookies, no analytics, and no third-party requests.
14. Performance and quality tiers
	High	Medium (default mobile)	Lite
Pixel ratio cap	2	1.5	1
Dust	450	150	0
Bloom and vignette	on	off	off
Antialias	on	on	off
Water	full	simplified	flat colour plus glints
Sculpture detail	full	reduced	silhouette only
Budgets: under 150 draw calls, under 250k triangles on Medium and 120k on Lite. Use InstancedMesh for steps, pillars and niches. Only a 256×256 canvas noise texture and a sprite are allowed as textures.
Auto-select tier: start at Lite if hardwareConcurrency ≤ 4 or deviceMemory ≤ 2. Average fps over the first 90 frames after Descend and drop one tier if under 24, then re-check at 5 seconds. Never upgrade automatically.
Targets: 60 fps desktop and at least 30 fps on a mid-range Android. The Gate paints in under 2 s and the 3D chunk is under 1.5 MB gzipped, on throttled Fast 4G.
15. State model
ts
type Store = {
  mode: 'gate'|'experience'|'reading';
  quality: 'high'|'medium'|'lite';
  progress: number;      // raw scroll 0..1
  smooth: number;        // damped
  depth: number;         // clamp(-camera.y, 0, 30)
  maxDepth: number;      // furthest depth reached
  sun: number;           // 0..100, default 30
  audioOn: boolean;
  activeNiche: number|null;
  captionId: string|null;
}
16. Acceptance criteria
Gate: AC-01 renders as HTML/CSS before 3D loads. AC-02 Descend starts audio on iOS Safari.
Scene: AC-03 scrolling 0→1 follows the waypoint path with no jumps. AC-04 the ruler marker tracks depth and the "TANK 23 M" and "SHAFT 30 M" labels sit at the right ticks. AC-05 seven flights, four pavilions (1-4 storeys), tank, shaft, brackets and plateau are all visible in order. AC-06 Lite mode removes dust and bloom and still looks complete.
Interaction: AC-07 the sun slider changes light direction and shaft position in real time and highlights niches per 7.4. AC-08 all 8 cards open, close, and restore scroll position. AC-09 Tab and Enter operate every hotspot, button and the slider.
Content: AC-10 every caption and card matches section 10, and nothing appears outside the Fact Bank. AC-11 the Sources drawer credits UNESCO and Wikipedia.
Audio: AC-12 layers change with depth per section 9, and mute fades within 400 ms.
Share: AC-13 the card shows the correct maximum depth at 1080×1350. AC-14 Web Share works where supported, with Save image as fallback.
Quality: AC-15 at least 30 fps on a mid-range Android and 60 fps on desktop. AC-16 Gate first paint under 2 s on throttled Fast 4G. AC-17 no horizontal overflow at 360px, and no console errors during a full run. AC-18 UI avoids the Embarko badge area.
Fallbacks: AC-19 reduced motion plays as stepped stills. AC-20 with WebGL off, reading mode shows. AC-21 reading mode contains every caption, card and source.
Deploy: AC-22 live at the Embarko URL and kept (not deleted after 24 hours). AC-23 link previews show the Open Graph image and title.
17. Build phases and deliverables
Phase	Dates	Output
0	15-16 Dec	Hello-world on Embarko, kept, with a 3D cube, audio unlock and the silent-switch test
1	16-20 Dec	Gate, tokens, plateau, stairs, pavilions, camera, ruler. Checkpoint 20 Dec: if it doesn't look cinematic, simplify geometry and lean on light and fog
2	21-23 Dec	Tank, shaft, water, sun slider, shafts, dust, audio
3	24-26 Dec	Niches, cards, captions, reading mode, Sources, About
4	27-28 Dec	Mobile polish, Lite mode, share card, performance, accessibility
5	29 Dec	Final deploy and submission
Buffer	30-31 Dec	Fixes only

Deliverables: the live site, the source repo with a README, the built static output, og-image.png and favicon, and a short change log of anything that differs from this PRD.

18. Risks, out of scope and open items
Risks: stone and stairs not looking cinematic (mitigate with light, fog and bold shapes), phone performance (test early on a mid-range Android), Embarko hosting limits (Phase 0 test), and audio blocked on iOS (tap-to-enable chip and the silent-mode hint).
Out of scope: accounts, backend, analytics, photos, other languages, maps, VR, visiting information.
Open items before the build: put your name in the About card; optional Gujarati-script wordmark only if a native reader checks the spelling.
## AMENDMENTS (these override earlier text)
A1 Stairs: do not use "rise 0.20 / run 0.40". Use rise ≈ 0.19 m. Steps per flight = round(drop / 0.19). Run = flight length / steps. Some flights are steep; that is an intended illustrative compression. Do not change the layout table.
A2 Debug harness (dev tool): when the URL has ?debug=1 the app accepts &p=0..1 &sun=0..100 &quality=high|medium|lite &skipGate=1, and exposes window.__rkv = { setProgress(p), setSun(s), setQuality(q), state() } so Playwright can capture exact frames. No visible debug UI unless &hud=1.
A3 Auto-descend (for recording the Embarko video): HUD button "Auto" plus ?autoplay=1 (starts right after Descend). It smooth-scrolls the whole experience in about 75 s with eased speed, slowing to 40% through p 0.44–0.62. Any wheel, touch, key or open niche card cancels it. Reduced motion disables it.
A4 New token: --sky-zenith:#E8CF9F (sky dome top colour).
A5 HUD top-right row becomes three 44px buttons: Auto, Sound, Reading mode (8px gaps).