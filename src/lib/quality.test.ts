import { expect, it } from 'vitest'
import { createQualityGovernor, initialQuality, qualityForFps, type Quality } from './quality'

it('starts at Lite at either hardware threshold and defaults to Medium', () => {
  expect(initialQuality(4, 8)).toBe('lite')
  expect(initialQuality(8, 2)).toBe('lite')
  expect(initialQuality(5, 3)).toBe('medium')
  expect(initialQuality()).toBe('medium')
})

it('drops one tier below 24 fps and never upgrades', () => {
  expect(qualityForFps('high', 23.99)).toBe('medium')
  expect(qualityForFps('medium', 23.99)).toBe('lite')
  expect(qualityForFps('high', 24)).toBe('high')
  expect(qualityForFps('lite', 60)).toBe('lite')
})

it('checks 90 frames and rechecks at five seconds with a fresh sample', () => {
  const govern = createQualityGovernor()
  let quality: Quality = 'high'
  for (let frame = 0; frame < 89; frame++) quality = govern(quality, 0.05)
  expect(quality).toBe('high')
  quality = govern(quality, 0.05)
  expect(quality).toBe('medium')
  for (let frame = 0; frame < 11; frame++) quality = govern(quality, 0.05)
  expect(quality).toBe('lite')
  for (let frame = 0; frame < 90; frame++) quality = govern(quality, 1 / 60)
  expect(quality).toBe('lite')
})

it('keeps the dropped tier when the follow-up interval recovers', () => {
  const govern = createQualityGovernor()
  let quality: Quality = 'high'
  for (let frame = 0; frame < 90; frame++) quality = govern(quality, 0.05)
  for (let frame = 0; frame < 40; frame++) quality = govern(quality, 1 / 60)
  expect(quality).toBe('medium')
})
