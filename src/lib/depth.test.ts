import { expect, it } from 'vitest'
import { depthAt, trackDepth } from './depth'

it('clamps negative camera height to a depth between zero and thirty metres', () => {
  expect([25, 0, -10.4, -30, -40].map(depthAt)).toEqual([0, 0, 10.4, 30, 30])
})

it('retains the deepest point while ascending', () => {
  const max = trackDepth(-25, 12)
  expect(max).toEqual({ depth: 25, maxDepth: 25 })
  expect(trackDepth(-4, max.maxDepth)).toEqual({ depth: 4, maxDepth: 25 })
})
