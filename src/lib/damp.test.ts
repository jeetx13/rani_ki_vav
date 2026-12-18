import { expect, it } from 'vitest'
import { damp, dampScroll } from './damp'

it('matches the exponential solution and converges without overshoot', () => {
  expect(damp(0, 1, 0, 6)).toBe(0)
  expect(damp(0, 1, 0.05, 6)).toBeCloseTo(1 - Math.exp(-0.3))
  expect(damp(10, 2, 1, 6)).toBeGreaterThan(2)
})

it('settles at least 90% of a step in 250 ms without overshooting in either direction', () => {
  for (const [from, to] of [[0, 1], [1, 0], [.3, .75], [.3, .31]]) {
    let position = from
    for (let frame = 0; frame < 15; frame++) {
      position = dampScroll(position, to, 1 / 60, frame === 0 ? (to - from) * 60 : 0, Math.abs(to - from))
      expect(position).toBeGreaterThanOrEqual(Math.min(from, to))
      expect(position).toBeLessThanOrEqual(Math.max(from, to))
    }
    expect(Math.abs(position - to)).toBeLessThanOrEqual(Math.abs(from - to) * .1)
  }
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
