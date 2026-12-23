import { expect, it } from 'vitest'
import { calibratedPixelRatio, calibratedQuality, createQualityGovernor, initialQuality, qualityPixelCap } from './quality'

it('starts from a neutral tier and does not infer GPU speed from hardware hints', () => {
  expect(initialQuality()).toBe('medium')
})

it('caps pixel density by tier and lowers Medium fill cost on touch screens', () => {
  expect(qualityPixelCap('high', true)).toBe(2)
  expect(qualityPixelCap('medium', false)).toBe(1.5)
  expect(qualityPixelCap('medium', true)).toBe(1.25)
  expect(qualityPixelCap('lite', true)).toBe(1)
})

it('waits for warm-up grace and 20 over-budget EMA samples before scaling', () => {
  const governor = createQualityGovernor(0)
  for (let i = 0; i < 30; i++) expect(governor.sample('high', 1, 2, 24, i * 40)).toBeNull()
  for (let i = 0; i < 19; i++) expect(governor.sample('high', 1, 2, 24, 1500 + i * 35)).toBeNull()
  expect(governor.sample('high', 1, 2, 24, 2200)).toEqual({ quality: 'high', ratio: .9 })
})

it('raises resolution only after 90 fast frames and ignores resumed-tab samples', () => {
  const governor = createQualityGovernor(0)
  governor.reset(2000, 1500)
  for (let i = 0; i < 30; i++) expect(governor.sample('lite', .6, 1, 300, 2000 + i * 40)).toBeNull()
  for (let i = 0; i < 89; i++) expect(governor.sample('lite', .6, 1, 10, 3500 + i * 10)).toBeNull()
  expect(governor.sample('lite', .6, 1, 10, 4400)).toEqual({ quality: 'lite', ratio: .7 })
  for (let i = 0; i < 100; i++) expect(governor.sample('lite', 1, 1, 10, 4500 + i * 10)).toBeNull()
})

it('chooses the highest GPU-measured tier and holds a readable pixel floor', () => {
  expect(calibratedQuality({ high: 12, medium: 10, lite: 9 })).toBe('high')
  expect(calibratedQuality({ high: 24, medium: 21, lite: 18 })).toBe('medium')
  expect(calibratedQuality({ high: 60, medium: 42, lite: 35 })).toBe('lite')
  expect(calibratedQuality({})).toBe('medium')
  expect(calibratedPixelRatio('medium', 1.25, 200)).toBe(.75)
  expect(calibratedPixelRatio('medium', 1.25, 20)).toBe(1.25)
  const governor = createQualityGovernor(0)
  expect(governor.sample('high', 2, 2, 100, 1600)).toBeNull()
  expect(governor.sample('high', 2, 2, 100, 1800)).toBeNull()
  expect(governor.sample('high', 2, 2, 100, 2000)).toEqual({ quality: 'medium', ratio: 1.25 })
})
