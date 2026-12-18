import { describe, expect, it } from 'vitest'
import { cosineRays, lightGrid, visibility, voxelize, type LightGrid } from './lightingBake'

describe('baked lighting', () => {
  const grid: LightGrid = { origin: [0, 0, 0], size: [3, 4, 3], step: 1 }
  const index = (x: number, y: number, z: number) => (z * 4 + y) * 3 + x

  it('covers the authored world at each tier resolution', () => {
    expect(lightGrid(.5).size).toEqual([156, 88, 48])
    expect(lightGrid(.75).size).toEqual([104, 59, 32])
    expect(cosineRays()).toHaveLength(24)
  })

  it('occludes the cells beneath a roof and leaves nearby sky visible', () => {
    const occupied = voxelize([[1.5, 2.5, 1.5, 1, 1, 1]], grid, false)
    const light = visibility(occupied, grid, [{ direction: [0, 1, 0], phase: 0 }])
    expect(occupied[index(1, 2, 1)]).toBe(1)
    expect(light[index(1, 1, 1)]).toBe(0)
    expect(light[index(1, 3, 1)]).toBe(255)
    expect(light[index(0, 1, 1)]).toBe(255)
  })

  it('averages visibility across multiple directions', () => {
    const occupied = voxelize([[1.5, 2.5, 1.5, 1, 1, 1]], grid, false)
    const light = visibility(occupied, grid, [
      { direction: [0, 1, 0], phase: 0 },
      { direction: [1, 1, 0], phase: 0 },
    ])
    expect(light[index(1, 1, 1)]).toBe(128)
  })
})
