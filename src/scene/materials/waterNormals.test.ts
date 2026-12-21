import { expect, it } from 'vitest'
import { bakeWaterNormals } from './waterNormals'

it('bakes deterministic, varying packed water gradients', () => {
  const data = bakeWaterNormals(32)
  expect(data).toEqual(bakeWaterNormals(32))
  expect(data.length).toBe(32 * 32 * 4)
  expect(new Set(data.filter((_, index) => index % 4 === 0)).size).toBeGreaterThan(20)
  expect(data.every((value, index) => index % 4 !== 3 || value === 255)).toBe(true)
})
