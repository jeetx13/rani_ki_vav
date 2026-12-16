import { expect, it } from 'vitest'
import { dripsBetween, maxRipples, rippleLifetime } from './dripScheduler'

it('is seed-deterministic and keeps events ordered and inside the surface', () => {
  const events = dripsBetween(0, 100)
  expect(events).toEqual(dripsBetween(0, 100))
  expect(events).not.toEqual(dripsBetween(0, 100, 18))
  for (let i = 0; i < events.length; i++) {
    const { time, x, z, strength } = events[i]
    expect(Math.hypot(x, z)).toBeLessThan(.71)
    expect(strength).toBeGreaterThanOrEqual(.66)
    if (i) {
      expect(time - events[i - 1].time).toBeGreaterThanOrEqual(1.5)
      expect(time - events[i - 1].time).toBeLessThanOrEqual(4)
    }
  }
})

it('gives each timestamp to exactly one polling window, without replay on seek', () => {
  const all = dripsBetween(0, 10)
  expect(all).toEqual([...dripsBetween(0, all[0].time), ...dripsBetween(all[0].time, 10)])
  expect(dripsBetween(10, 9)).toEqual([])
  expect(dripsBetween(-12, -1)).toEqual([])
  expect(dripsBetween(0, NaN)).toEqual([])
  for (const { time } of dripsBetween(0, 100)) {
    expect(dripsBetween(time - rippleLifetime, time).length).toBeLessThanOrEqual(maxRipples)
  }
})
