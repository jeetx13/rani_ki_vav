import { expect, it } from 'vitest'
import { damp } from './damp'

it('matches the exponential solution and converges without overshoot', () => {
  expect(damp(0, 1, 0, 6)).toBe(0)
  expect(damp(0, 1, 0.05, 6)).toBeCloseTo(1 - Math.exp(-0.3))
  expect(damp(10, 2, 1, 6)).toBeGreaterThan(2)
})

it('gives the same result at 30 and 60 fps', () => {
  function simulate(fps: number) {
    let value = 0
    for (let frame = 0; frame < fps; frame++) value = damp(value, 1, 1 / fps, 6)
    return value
  }
  expect(simulate(30)).toBeCloseTo(simulate(60), 14)
  expect(simulate(60)).toBeCloseTo(1 - Math.exp(-6), 14)
})
