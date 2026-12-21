import { describe, expect, it } from 'vitest'
import { niches } from './layout'
import { wallReliefPanels, friezePanels, shaftReliefPanels } from './Ornaments'
import { createPillarGeometry } from './PillarGeometry'
import { bakeReliefAtlas, reliefMotifs } from './materials/reliefAtlas'

describe('procedural architectural ornament', () => {
  it('places 120 or more wall panels without covering the hero niche apertures', () => {
    expect(wallReliefPanels.length).toBeGreaterThanOrEqual(120)
    expect(friezePanels.length).toBeGreaterThan(20)
    expect(shaftReliefPanels.length).toBeGreaterThan(80)
    for (const panel of wallReliefPanels) {
      const [x, y, z] = panel.position
      if (Math.abs(z) < 9.65) continue
      for (const niche of niches) {
        if (Math.sign(z) !== Math.sign(niche.position[2])) continue
        const overlaps = Math.abs(x - niche.position[0]) < panel.width / 2 + .74 &&
          Math.abs(y - niche.position[1]) < panel.height / 2 + .88
        expect(overlaps).toBe(false)
      }
    }
  })

  it('bakes distinct framed normal and height tiles for each motif', () => {
    const atlas = bakeReliefAtlas()
    expect(reliefMotifs).toHaveLength(8)
    expect(reliefMotifs).not.toContain('horse')
    expect(reliefMotifs).not.toContain('elephant')
    expect(reliefMotifs).not.toContain('lion')
    expect(atlas.pixels).toHaveLength(atlas.width * atlas.height * 4)
    const tile = atlas.width / 4
    const signatures = new Set<number>()
    for (let motif = 0; motif < reliefMotifs.length; motif++) {
      let min = 255, max = 0, total = 0
      for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) {
        const i = ((Math.floor(motif / 4) * tile + y) * atlas.width + (motif % 4) * tile + x) * 4
        const height = atlas.pixels[i + 2]
        min = Math.min(min, height); max = Math.max(max, height); total += height
      }
      expect(max - min).toBeGreaterThan(100)
      signatures.add(total)
    }
    expect(signatures.size).toBe(reliefMotifs.length)
  })

  it('uses varied panel widths and open, continuous frieze bands', () => {
    expect(new Set(friezePanels.map(panel => panel.width.toFixed(3))).size).toBeGreaterThan(5)
    expect(friezePanels.filter(panel => panel.band).length).toBeGreaterThan(20)
  })

  it('uses a connected, smooth-normal shaft between square terminals', () => {
    const geometry = createPillarGeometry()
    const positions = geometry.getAttribute('position')
    const normals = geometry.getAttribute('normal')
    expect(positions.count).toBe(normals.count)
    expect(geometry.index!.count / 3).toBeLessThan(600)
    expect(Array.from(normals.array).every(Number.isFinite)).toBe(true)
    geometry.dispose()
  })
})
