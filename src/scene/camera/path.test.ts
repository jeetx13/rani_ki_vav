import { expect, it } from 'vitest'
import { stairBlocks, wallBlocks } from '../Corridor'
import { pavilionBlocks } from '../Pavilions'
import { cameraFov, frameCamera, sampleCamera, waypoints } from './path'

const delta = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((value, i) => value - b[i]))

it('passes through all camera and look-at waypoints', () => {
  for (const { p, position, lookAt } of waypoints) {
    expect(delta(sampleCamera(p).position, position)).toBeCloseTo(0, 9)
    expect(delta(sampleCamera(p).lookAt, lookAt)).toBeCloseTo(0, 9)
  }
})

it('is continuous and stays below 1.5 m per 0.001 progress', () => {
  for (const { p } of waypoints.slice(1, -1)) {
    expect(delta(sampleCamera(p - 1e-7).position, sampleCamera(p + 1e-7).position)).toBeLessThan(0.0002)
  }
  for (let i = 1; i <= 1000; i++) {
    const a = sampleCamera((i - 1) / 1000)
    const b = sampleCamera(i / 1000)
    expect(Math.max(delta(a.position, b.position), delta(a.lookAt, b.lookAt))).toBeLessThan(1.5)
  }
})

it('selects FOV by aspect and applies sway only with motion enabled', () => {
  expect(cameraFov(390 / 844)).toBe(62)
  expect(cameraFov(1440 / 900)).toBe(55)
  expect(sampleCamera(0.2, 1, true).position).toEqual(sampleCamera(0.2).position)
  expect(sampleCamera(0.2, 1, false).position[1]).toBeCloseTo(-3.185, 9)
})

it('keeps the framed camera and near plane clear of the descent masonry', () => {
  const masonry = [...stairBlocks, ...wallBlocks, ...pavilionBlocks]
  let clearance = Infinity
  for (let index = 0; index <= 680; index++) {
    const p = index / 1000
    const { position: [x, y, z], lookAt } = frameCamera(p)
    if (index) expect(delta(lookAt, frameCamera(p - .001).lookAt)).toBeLessThan(1.5)
    for (const [cx, cy, cz, length, height, width, roll = 0] of masonry) {
      const c = Math.abs(Math.cos(roll))
      const s = Math.abs(Math.sin(roll))
      const distance = Math.max(
        Math.abs(x-cx) - length / 2,
        Math.abs(y-cy) - (height*c + width*s) / 2,
        Math.abs(z-cz) - (width*c + height*s) / 2,
      )
      clearance = Math.min(clearance, distance)
    }
  }
  expect(clearance).toBeGreaterThan(.115)
})

it('turns continuously through the bore, ascends below the rim and looks straight up', () => {
  const bearing = (p: number) => {
    const { position, lookAt } = frameCamera(p)
    const vector = lookAt.map((coordinate, axis) => coordinate - position[axis])
    const length = Math.hypot(...vector)
    return vector.map((value) => value / length)
  }
  let bottom = 0
  for (let index = 750; index <= 1_000; index++) {
    const progress = index / 1_000
    bottom = Math.min(bottom, frameCamera(progress).position[1])
    expect(delta(bearing(progress), bearing(progress - .001))).toBeLessThan(.08)
  }
  expect(bottom).toBeLessThan(-25)
  expect(bottom).toBeGreaterThan(-26)
  expect(frameCamera(1).position[1]).toBeCloseTo(-18.4, 10)
  expect(bearing(1)).toEqual([0, 1, 0])
})
