import { expect, it } from 'vitest'
import { createWheelSmooth, wheelDelta } from './wheelSmooth'

it('normalizes pixel, line and page units and clamps individual events', () => {
  expect(wheelDelta(3, 1, 800)).toBe(48)
  expect(wheelDelta(1, 2, 800)).toBe(240)
  expect(wheelDelta(-1000, 0, 390)).toBe(-195)
  expect(wheelDelta(50, 0, 800)).toBe(50)
})

it('eases repeated wheel deltas monotonically and reaches the exact target', () => {
  for (const direction of [1, -1]) {
    const wheel = createWheelSmooth()
    let position = 500
    for (let input = 0; input < 3; input++) wheel.add(position, 80 * direction, 1000)
    for (let frame = 0; frame < 180 && wheel.active; frame++) {
      const next = wheel.step(position, 1000, 1 / 60)!
      expect((next - position) * direction).toBeGreaterThanOrEqual(0)
      expect(next).toBeGreaterThanOrEqual(260)
      expect(next).toBeLessThanOrEqual(740)
      position = next
    }
    expect(position).toBe(500 + 240 * direction)
    expect(wheel.active).toBe(false)
  }
})

it('reverses immediately, clamps endpoints and stops on cancellation', () => {
  const wheel = createWheelSmooth()
  wheel.add(90, 80, 100)
  expect(wheel.step(90, 100, .1)).toBeLessThanOrEqual(100)
  wheel.add(95, -80, 100)
  expect(wheel.step(95, 100, .1)).toBeLessThan(95)
  wheel.cancel()
  expect(wheel.step(90, 100, .1)).toBeNull()
})
