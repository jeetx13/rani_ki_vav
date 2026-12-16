import { expect, it } from 'vitest'
import { descentSections, flights, flightSteps, floorHeightAt, niches, shaft, tank } from './layout'

it('uses the authored central heights and complete layout', () => {
  expect([0, 6, 11, 46].map(floorHeightAt)).toEqual([0, -2.5, -2.5, -22])
  expect(floorHeightAt(47)).toBe(tank.floorY)
  expect(floorHeightAt(shaft.x)).toBe(shaft.floorY)
  expect(niches).toHaveLength(8)
})

it('keeps the profile continuous across every seam', () => {
  for (const x of [0, ...descentSections.map(({ end }) => end), 47, shaft.start, shaft.x, shaft.end]) {
    expect(floorHeightAt(x - 0.000001)).toBeCloseTo(floorHeightAt(x + 0.000001), 5)
  }
})

it('rounds stair counts using A1 and lands each flight on its exact floor', () => {
  expect(flights.map((flight) => flightSteps(flight).count)).toEqual([13, 16, 16, 16, 16, 16, 24])
  for (const flight of flights) {
    const { count, rise, run } = flightSteps(flight)
    expect(flight.top - count * rise).toBeCloseTo(flight.bottom, 10)
    expect(flight.start + count * run).toBeCloseTo(flight.end, 10)
  }
})
