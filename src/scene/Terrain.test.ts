import { describe, expect, it } from 'vitest'
import { earthHeight } from './Terrain'
import { corridor, shaft } from './layout'

describe('terrain excavation perimeter', () => {
  it('holds a level, shallow rim on all four sides of the cut', () => {
    for (const [x, z] of [[0, 0], [shaft.end, 0], [20, corridor.outerHalfWidth], [20, -corridor.outerHalfWidth]]) {
      expect(earthHeight(x, z)).toBeCloseTo(.012)
    }
  })

  it('keeps undulations positive and low outside the excavation', () => {
    for (const [x, z] of [[-24, 0], [100, 20], [16, -40], [130, -130]]) {
      const height = earthHeight(x, z)
      expect(height).toBeGreaterThanOrEqual(.012)
      expect(height).toBeLessThan(.8)
    }
  })
})
