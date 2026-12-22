import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { bakeStone, packStoneRelief, stoneTextureSize } from './stoneTextures'

it('bakes repeatable, bounded albedo, height and cavity maps', () => {
  const a = bakeStone(64)
  const b = bakeStone(64)
  expect(a.albedo).toEqual(b.albedo)
  expect(a.height).toEqual(b.height)
  expect(a.cavity).toEqual(b.cavity)
  expect(a.albedo.length).toBe(64 * 64 * 4)
  expect(Math.max(...a.height)).toBeLessThanOrEqual(1)
  expect(Math.min(...a.height)).toBeGreaterThanOrEqual(0)
  expect(Math.min(...a.cavity)).toBeGreaterThanOrEqual(0)
  expect(Math.max(...a.cavity) - Math.min(...a.cavity)).toBeGreaterThan(.08)
  expect(Math.max(...a.height) - Math.min(...a.height)).toBeGreaterThan(.15)
  const packed = packStoneRelief(a)
  expect(packed.length).toBe(a.albedo.length)
  expect(packed[2]).toBe(Math.round(a.height[0] * 255))
  expect(packed[3]).toBe(Math.round(a.cavity[0] * 255))
})

it('keeps the tier resolutions and the loop-free stone shader budget', () => {
  expect(stoneTextureSize).toEqual({ high: 1024, medium: 512, lite: 256 })
  const source = readFileSync('src/scene/materials/stone.ts', 'utf8')
  const fragment = source.split('const fragmentShader')[1].split('export function createStoneMaterial')[0]
  expect(fragment).not.toMatch(/\b(?:noise3|fbm|for|while|roofShadow|beamPool)\s*\(/)
  // Six sites for masonry, plus a single atlas fetch in carved-column variants.
  expect(fragment.match(/\b(?:texture|texture2D(?:GradEXT)?)\s*\(/g)).toHaveLength(7)
  expect(fragment).toMatch(/vec2\(\.90,\.45\).*\*1\.45/)
  expect(fragment).toMatch(/float mortar = mix\(\.82,1\.0/)
})
