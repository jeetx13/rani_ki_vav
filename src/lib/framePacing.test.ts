import { expect, it } from 'vitest'
import { createFramePacer, frameIntervalReached } from './framePacing'

it('keeps 60 fps for frames that meet the frame budget', () => {
  const pacer = createFramePacer()
  for (let frame = 0; frame < 120; frame++) expect(pacer.sample(16.7)).toBeCloseTo(1000 / 60)
})

it('switches to even 30 fps after a sustained slow trace and resets on a new active run', () => {
  const pacer = createFramePacer()
  for (let frame = 0; frame < 11; frame++) expect(pacer.sample(21)).toBeCloseTo(1000 / 60)
  expect(pacer.sample(21)).toBeCloseTo(1000 / 30)
  expect(frameIntervalReached(32.9, pacer.interval)).toBe(true)
  expect(frameIntervalReached(32, pacer.interval)).toBe(false)
  pacer.reset()
  expect(pacer.interval).toBeCloseTo(1000 / 60)
})

it('clears the slow streak when an isolated frame recovers', () => {
  const pacer = createFramePacer()
  for (let frame = 0; frame < 11; frame++) pacer.sample(22)
  expect(pacer.sample(16)).toBeCloseTo(1000 / 60)
  for (let frame = 0; frame < 11; frame++) expect(pacer.sample(22)).toBeCloseTo(1000 / 60)
})
