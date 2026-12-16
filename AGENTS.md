# AGENTS.md: Rani ki Vav (Embarko Student Challenge entry)

## What this is
A cinematic, scroll-driven 3D web experience of Rani ki Vav (Patan, Gujarat), deployed as a static site on Embarko.
Spec: docs/PRD.md. Art direction: docs/ART_DIRECTION.md. Progress log: docs/PROGRESS.md.

## Read order at the start of every session
1. AGENTS.md  2. docs/PROGRESS.md  3. the PRD sections named in the phase prompt  4. docs/ART_DIRECTION.md

## Non-negotiables
- Static site only: no server, no env vars, no API keys, no runtime third-party requests (fonts are bundled).
- No external image/video/audio/3D-model files. All visuals are procedural; all sound is synthesized with Web Audio.
- Facts only from PRD §11. Copy only from PRD §10. A unit test must fail if banned claims appear.
- Stack: Vite + React 18 + TypeScript (strict), three, @react-three/fiber, drei, @react-three/postprocessing, Zustand. Plain CSS with design tokens. No Tailwind or UI libraries.
- Canvas has pointer-events:none. Scroll is native. No scroll-jacking library.
- Never ask the user questions mid-task. If something is unspecified, choose the simplest option consistent with the PRD and log it under "Decisions" in docs/PROGRESS.md.

## Quality bar
Award-site level. If a screenshot looks like a default three.js scene, it is not done. See "Anti-basic rules" in docs/ART_DIRECTION.md.

## Engineering standards
- Small modules. Pure logic lives in src/lib or src/scene/*.ts with Vitest tests (sun math, damping, camera path sampling, floorHeightAt, depth mapping, quality governor, niche highlight mapping, act grade interpolation, content lint).
- No `any` without a comment. No dead code. No console output in the production build.
- Performance budgets are in PRD §14. After any scene change, report renderer.info (draw calls, triangles).

## Commands
npm run dev | build | preview | test | lint | shots

## Verification loop (every phase)
1. npm run test && npm run lint && npm run build must pass.
2. npm run shots saves screenshots to docs/review/phase-N/ at 390x844 and 1440x900 for the shots named in the phase prompt, using the ?debug=1&p=... harness.
3. Look at every screenshot. Compare it with the ART_DIRECTION shot description. Fix and repeat until it matches. If you cannot view images, still capture them and say so in the review file.
4. Write docs/review/phase-N.md: what was built, decisions, measured numbers (draw calls, triangles, chunk sizes), known gaps.
5. Commit "phase N: <summary>" and tag phase-N. Reply with a summary of at most 12 lines.

## Do not
- Add features that are not in the PRD (approved amendments are at the end of docs/PRD.md).
- Use placeholder text, lorem ipsum, emoji icons, stock images, or default three.js materials.
- Copy code from other repositories. Use official docs only (three.js, R3F, drei, MDN).