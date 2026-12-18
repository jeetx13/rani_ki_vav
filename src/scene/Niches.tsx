import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Box3, Ray, Vector3, type ShaderMaterial } from 'three'
import { getSun } from '../lib/sun'
import type { Quality } from '../lib/quality'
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

export default function Niches({ stone, quality, debug }: { stone: ShaderMaterial; quality: Quality; debug: boolean }) {
  const parts = useMemo(() => niches.map(({ position }, index) => {
    const material = stone.clone()
    const side = Math.sign(position[2])
    material.uniforms = { ...stone.uniforms, uRelief: { value: 1 }, uPanelSide: { value: side }, uNicheLight: { value: 0 } }
    return { geometry: sculptNiche(index, quality), material, position, side }
  }), [quality, stone])
  const scratch = useMemo(() => new Vector3(), [])
  const sightline = useMemo(() => new Ray(), [])
  const lastProjection = useRef(-Infinity)

  useEffect(() => () => {
    parts.forEach(({ geometry, material }) => { geometry?.dispose(); material.dispose() })
  }, [parts])

  useEffect(() => () => hotspotProjection.publish([]), [])

  useFrame(({ camera, size, clock, gl }) => {
    const { sun } = useStore.getState()
    const selected = getSun(sun).niche - 1
    stone.uniforms.uNicheTarget.value.set(...niches[selected].position)
    parts.forEach(({ material }, index) => { material.uniforms.uNicheLight.value = Number(selected === index) })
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

  return parts.map(({ geometry, material, position: [x, y], side }, index) => (
    geometry && <mesh key={index} args={[geometry, material]} position={[x, y, side * 9.98]}
      rotation-y={side > 0 ? Math.PI : 0} dispose={null} />
  ))
}
