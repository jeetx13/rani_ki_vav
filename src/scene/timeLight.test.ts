import { Color } from 'three'
import { expect, it } from 'vitest'
import { timeLightTint } from './timeLight'

it('preserves the default grade and interpolates continuous time-of-day keys', () => {
  const tint = new Color()
  expect(timeLightTint(30, tint).toArray()).toEqual([1, 1, 1])
  const dawn = timeLightTint(0, tint).clone()
  const noon = timeLightTint(50, tint).clone()
  const dusk = timeLightTint(100, tint).clone()
  expect(dawn.g / dawn.r).toBeLessThan(noon.g / noon.r)
  expect(dusk.b / dusk.r).toBeLessThan(noon.b / noon.r)
  expect(timeLightTint(25, tint).toArray()).toEqual(timeLightTint(25, new Color()).toArray())
  expect(timeLightTint(25.001, tint).g).toBeCloseTo(timeLightTint(25, new Color()).g, 3)
})
