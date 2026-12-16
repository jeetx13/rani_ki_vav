import { expect, it } from 'vitest'
import { getSun } from './sun'

it('moves east to west and peaks at 72 degrees at the midpoint', () => {
  expect(getSun(0)).toMatchObject({ azimuth: 90, elevation: 6 })
  expect(getSun(50)).toMatchObject({ azimuth: 180, elevation: 72 })
  expect(getSun(100)).toMatchObject({ azimuth: 270, elevation: 6 })
  expect(getSun(0).towardSun[0]).toBeLessThan(0)
  expect(getSun(100).towardSun[0]).toBeGreaterThan(0)
  expect(getSun(50).towardSun[2]).toBeGreaterThan(0)
  expect(Math.hypot(...getSun(30).towardSun)).toBeCloseTo(1, 12)
  expect(getSun(30).lightDirection).toEqual(getSun(30).towardSun.map((axis) => -axis))
})

it('assigns each highlight at its exact slider boundary', () => {
  expect(getSun(-1).niche).toBe(1)
  for (let niche = 1; niche <= 7; niche++) {
    expect(getSun(niche * 12.5 - 0.001).niche).toBe(niche)
    expect(getSun(niche * 12.5).niche).toBe(niche + 1)
  }
  expect(getSun(100).niche).toBe(8)
  expect(getSun(150).niche).toBe(8)
})
