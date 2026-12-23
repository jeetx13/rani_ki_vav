import { expect, it } from 'vitest'
import { ShaderMaterial } from 'three'
import { createWallBands, partitionWallBandPlacements, wallBandPlacements, wallBandSectionLength } from './WallBands'

it('partitions every wall placement into bounded 15 metre sections', () => {
  const sections = partitionWallBandPlacements(wallBandPlacements)
  expect(sections.length).toBe(4)
  expect(sections.flatMap((section) => section.placements).length).toBe(wallBandPlacements.length)
  for (const section of sections) {
    const xs = section.placements.map(({ x }) => x)
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(wallBandSectionLength)
  }
  const figureVariants = new Set(wallBandPlacements.map(({ motif, mirror }) => `${motif}:${mirror > 0 ? 'forward' : 'mirrored'}`))
  expect(figureVariants.size).toBe(16)
})

it('keeps all bays, figures and friezes on frustum-culled meshes for every tier', () => {
  const material = new ShaderMaterial()
  const bands = createWallBands(material)
  expect(bands.meshes.length).toBeLessThanOrEqual(4 * 20)
  expect(bands.meshes.every((mesh) => mesh.frustumCulled)).toBe(true)
  expect(bands.meshes.every((mesh) => mesh.geometry.index !== null)).toBe(true)
  expect(bands.meshes.every((mesh) => {
    const farGeometry = mesh.userData.farGeometry as typeof mesh.geometry
    return farGeometry.index !== null && farGeometry.index.count < mesh.geometry.index!.count
  })).toBe(true)
  expect(bands.meshes.reduce((sum, mesh) => sum + mesh.count, 0)).toBe(wallBandPlacements.length * 3)
  const wallTriangles = bands.meshes.reduce((sum, mesh) => sum + ((mesh.geometry.index?.count ?? 0) / 3) * mesh.count, 0)
  expect(wallTriangles).toBeLessThan(120_000)
  bands.dispose()
  material.dispose()
})
