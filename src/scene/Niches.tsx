import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Box3, Ray, Vector3, type ShaderMaterial } from 'three'
import { getSun } from '../lib/sun'
import { qualityTiers, type Quality } from '../lib/quality'
import type { FramePlan, TierGeometries } from './frame'
import { hotspotProjection, type Hotspot } from '../state/hotspotProjection'
import { useStore } from '../state/store'
import { niches } from './layout'
import { recessBlocks, wallBlocks } from './Corridor'
import { pavilionBlocks } from './Pavilions'
import { sculptNiche } from './sculptures'

const centers = niches.map(({ position }) => new Vector3(...position))
const anchors = niches.map(({ position: [x, y, z] }) => new Vector3(x, y + .03, z - Math.sign(z) * .19))
const touchViewport = window.matchMedia('(pointer: coarse), (max-width: 767px)')
const obstructions = [...wallBlocks, ...recessBlocks, ...pavilionBlocks].map(([x, y, z, w, h, d]) =>
  new Box3(new Vector3(x - w / 2, y - h / 2, z - d / 2), new Vector3(x + w / 2, y + h / 2, z + d / 2)))

export default function Niches({ variants, plan, debug }: {
  variants: Record<Quality, ShaderMaterial>; plan: FramePlan; debug: boolean
}) {
  const parts = useMemo(() => niches.map(({ position }, index) => {
    const side = Math.sign(position[2])
    const uniforms = { uRelief: { value: 1 }, uPanelSide: { value: side }, uNicheLight: { value: 0 } }
    const materials = {} as Record<Quality, ShaderMaterial>
    const geometries = {} as TierGeometries
    for (const quality of qualityTiers) {
      const material = variants[quality].clone()
      material.uniforms = { ...variants[quality].uniforms, ...uniforms }
      materials[quality] = material
      const geometry = sculptNiche(index, quality)
      if (!geometry) throw new Error('Could not merge niche geometry')
      geometries[quality] = geometry
    }
    return { geometries, materials, uniforms, position, side }
  }), [variants])
  const scratch = useMemo(() => new Vector3(), [])
  const sightline = useMemo(() => new Ray(), [])
  const lastProjection = useRef(-Infinity)

  useEffect(() => () => {
    parts.forEach(({ geometries, materials }) => {
      Object.values(geometries).forEach((geometry) => geometry.dispose())
      Object.values(materials).forEach((material) => material.dispose())
    })
  }, [parts])

  useEffect(() => () => hotspotProjection.publish([]), [])

  useFrame(({ camera, size, clock, gl }) => {
    const { sun } = useStore.getState()
    const selected = getSun(sun).niche - 1
    variants.high.uniforms.uNicheTarget.value.set(...niches[selected].position)
    parts.forEach(({ uniforms }, index) => { uniforms.uNicheLight.value = Number(selected === index) })
    if (plan.warming) return
    if (debug) gl.domElement.dataset.nicheHighlight = String(selected + 1)

    if (!debug && touchViewport.matches && clock.elapsedTime - lastProjection.current < 1 / 30) return
    lastProjection.current = clock.elapsedTime
    camera.updateMatrixWorld()
    const visible: Hotspot[] = []
    for (const [index, anchor] of anchors.entries()) {
      if (camera.position.distanceToSquared(centers[index]) > 144 ||
        scratch.copy(anchor).applyMatrix4(camera.matrixWorldInverse).z >= 0) continue
      scratch.copy(anchor).project(camera)
      if (Math.abs(scratch.z) > 1) continue
      const x = (scratch.x + 1) * size.width / 2
      const y = (1 - scratch.y) * size.height / 2
      if (x < 22 || x > size.width - 22 || y < 22 || y > size.height - 22) continue
      sightline.origin.copy(camera.position)
      sightline.direction.copy(anchor).sub(camera.position).normalize()
      const clearDistance = Math.max(0, camera.position.distanceTo(anchor) - .12) ** 2
      if (!obstructions.some((box) => sightline.intersectBox(box, scratch) &&
        scratch.distanceToSquared(camera.position) < clearDistance)) visible.push({ index, x, y })
    }
    hotspotProjection.publish(visible)
  }, -.5)

  return parts.map(({ geometries, materials, position: [x, y], side }, index) => (
    <mesh key={index} args={[geometries.high, materials.high]} position={[x, y, side * 9.98]}
      scale={1.08} rotation-y={side > 0 ? Math.PI : 0} userData={{ tierMaterials: materials, tierGeometries: geometries }} dispose={null} />
  ))
}
