import { expect, it } from 'vitest'
import { calibratedQuality, createQualityGovernor, initialQuality, qualityPixelCap } from './quality'

it('starts at Lite at either hardware threshold and defaults to Medium', () => {
  expect(initialQuality(4, 8)).toBe('lite')
  expect(initialQuality(8, 2)).toBe('lite')
  expect(initialQuality(5, 3)).toBe('medium')
  expect(initialQuality()).toBe('medium')
  expect(initialQuality(8, 4, true)).toBe('high')
  expect(initialQuality(4, 8, true)).toBe('lite')
})

it('caps pixel density by tier and lowers Medium fill cost on touch screens', () => {
  expect(qualityPixelCap('high', true)).toBe(2)
  expect(qualityPixelCap('medium', false)).toBe(1.5)
  expect(qualityPixelCap('medium', true)).toBe(1.25)
  expect(qualityPixelCap('lite', true)).toBe(1)
})

it('waits for warm-up grace and 20 slow EMA samples before scaling', () => {
  const governor = createQualityGovernor(0)
  for (let i = 0; i < 30; i++) expect(governor.sample('high', 1, 2, 30, i * 40)).toBeNull()
  for (let i = 0; i < 19; i++) expect(governor.sample('high', 1, 2, 25, 1500 + i * 25)).toBeNull()
  expect(governor.sample('high', 1, 2, 25, 2000)).toEqual({ quality: 'high', ratio: .9 })
  for (let i = 0; i < 19; i++) governor.sample('high', .7, 2, 25, 2100 + i * 25)
  expect(governor.sample('high', .7, 2, 25, 2600)).toEqual({ quality: 'high', ratio: .6 })
  for (let i = 0; i < 19; i++) governor.sample('high', .6, 2, 25, 2700 + i * 25)
  expect(governor.sample('high', .6, 2, 25, 3200)).toEqual({ quality: 'medium', ratio: .6 })
})

it('raises resolution only after 90 fast frames and ignores resumed-tab samples', () => {
  const governor = createQualityGovernor(0)
  governor.reset(2000, 1500)
  for (let i = 0; i < 30; i++) expect(governor.sample('lite', .6, 1, 300, 2000 + i * 40)).toBeNull()
  for (let i = 0; i < 89; i++) expect(governor.sample('lite', .6, 1, 10, 3500 + i * 10)).toBeNull()
  expect(governor.sample('lite', .6, 1, 10, 4400)).toEqual({ quality: 'lite', ratio: .7 })
  for (let i = 0; i < 100; i++) expect(governor.sample('lite', 1, 1, 10, 4500 + i * 10)).toBeNull()
})

it('calibrates slow startup and reacts to sustained severe frames promptly', () => {
  expect(calibratedQuality('high', 2, 16)).toEqual({ quality: 'high', ratio: 2 })
  expect(calibratedQuality('high', 2, 200)).toEqual({ quality: 'medium', ratio: .8 })
  expect(calibratedQuality('lite', 1, 500)).toEqual({ quality: 'lite', ratio: .35 })
  const governor = createQualityGovernor(0)
  expect(governor.sample('high', 2, 2, 200, 1600)).toBeNull()
  expect(governor.sample('high', 2, 2, 200, 1800)).toBeNull()
  expect(governor.sample('high', 2, 2, 200, 2000)).toEqual({ quality: 'medium', ratio: 1.25 })
  for (let i = 0; i < 2; i++) expect(governor.sample('medium', 1.25, 1.25, 200, 2200 + i * 200)).toBeNull()
  expect(governor.sample('medium', 1.25, 1.25, 200, 2600)).toEqual({ quality: 'medium', ratio: 1 })
})
