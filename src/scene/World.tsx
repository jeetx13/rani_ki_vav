import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BoxGeometry, CylinderGeometry, Group, Mesh, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { damp } from '../lib/damp'
import type { Quality } from '../lib/quality'
import { useStore } from '../state/store'
import { motionPreference } from '../state/useScrollProgress'
import { recessBlocks, stairBlocks, wallBlocks } from './Corridor'
import { createDustGeometry, createDustMaterial } from './Dust'
import { gradeAt } from './grade'
import { beamShape, createShaftMaterial, entranceAnchor, pavilionAnchor } from './LightShafts'
import { createStoneMaterial } from './materials/stone'
import { palette } from './palette'
import { pavilionBlocks } from './Pavilions'
import { plateauBlocks } from './Plateau'
import { createSkyMaterial } from './Sky'
import StoneBatch from './StoneBatch'
import { aimSun } from './Sun'

const up = new Vector3(0, 1, 0)
const dustCounts = { high: 450, medium: 150, lite: 0 }

export default function World({ quality, debug }: { quality: Quality; debug: boolean }) {
  const entrance = useRef<Group>(null)
  const pavilion = useRef<Group>(null)
  const dome = useRef<Mesh>(null)
  const sunValue = useRef(useStore.getState().sun)
  const resource = useMemo(() => {
    const zenith = getComputedStyle(document.documentElement).getPropertyValue('--sky-zenith').trim()
    return {
      stone: createStoneMaterial(entranceAnchor, pavilionAnchor), sky: createSkyMaterial(zenith || palette.skyZenith),
      box: new BoxGeometry(), cutStone: new RoundedBoxGeometry(1, 1, 1, 1, .042), sun: new Vector3(),
      cone: new CylinderGeometry(beamShape.topRadius, beamShape.baseRadius, beamShape.length, 32, 1, true),
      entryLight: createShaftMaterial(entranceAnchor, .84),
      bayLight: createShaftMaterial(pavilionAnchor, .72),
      dust: createDustMaterial(),
      entryDust: createDustGeometry(290, 77),
      bayDust: createDustGeometry(160, 783),
    }
  }, [])

  useEffect(() => () => {
    const { box, cutStone, cone, stone, sky, entryLight, bayLight, dust, entryDust, bayDust } = resource
    dust.uniforms.uSprite.value.dispose()
    for (const item of [box, cutStone, cone, stone, sky, entryLight, bayLight, dust, entryDust, bayDust]) item.dispose()
  }, [resource])

  const count = dustCounts[quality]
  useEffect(() => {
    const entry = Math.round(count * 290 / 450)
    resource.entryDust.setDrawRange(0, entry)
    resource.bayDust.setDrawRange(0, count - entry)
  }, [count, resource])

  useFrame(({ camera, clock, gl, size }, dt) => {
    const { smooth, sun } = useStore.getState()
    const reduced = motionPreference.matches
    const time = debug ? smooth * 12 : reduced ? 0 : clock.elapsedTime
    sunValue.current = debug || reduced ? sun : damp(sunValue.current, sun, Math.min(dt, .05), 8)
    const { stone, sky, sun: direction, entryLight, bayLight, dust } = resource
    aimSun(sunValue.current, direction)
    const grade = gradeAt(smooth)
    const uniforms = stone.uniforms

    uniforms.uAmbient.value.setRGB(...grade.ambient)
    uniforms.uFog.value.setRGB(...grade.fog)
    uniforms.uAmbientStrength.value = grade.ambientStrength
    uniforms.uFogNear.value = grade.near
    uniforms.uFogFar.value = grade.far
    uniforms.uSun.value.copy(direction)
    uniforms.uSunIntensity.value = grade.sunIntensity
    uniforms.uProgress.value = smooth

    dome.current?.position.copy(camera.position)
    sky.uniforms.uSun.value.copy(direction)
    sky.uniforms.uTime.value = time
    entrance.current?.quaternion.setFromUnitVectors(up, direction)
    pavilion.current?.quaternion.setFromUnitVectors(up, direction)
    for (const shaft of [entryLight, bayLight]) {
      shaft.uniforms.uAxis.value.copy(direction)
      shaft.uniforms.uTime.value = time
      shaft.uniforms.uProgress.value = smooth
      shaft.uniforms.uOpacity.value = grade.shaftOpacity
    }
    dust.uniforms.uTime.value = time
    dust.uniforms.uPixels.value = size.height * gl.getPixelRatio()
    dust.uniforms.uOpacity.value = grade.shaftOpacity * 1.32
    if (debug) Object.assign(gl.domElement.dataset, { dustCount: count, sun: sunValue.current })
  }, -1)

  return (
    <>
      <mesh ref={dome} frustumCulled={false} renderOrder={-100}>
        <sphereGeometry args={[175, 32, 20]} />
        <primitive object={resource.sky} attach="material" />
      </mesh>
      {[plateauBlocks, stairBlocks, wallBlocks].map((blocks, index) => (
        <StoneBatch key={index} blocks={blocks} cube={resource.box} material={resource.stone} />
      ))}
      <StoneBatch blocks={pavilionBlocks} cube={resource.cutStone} material={resource.stone} />
      <StoneBatch blocks={recessBlocks} cube={resource.cutStone} material={resource.stone} />
      <group ref={entrance} position={[...entranceAnchor]}>
        <mesh args={[resource.cone, resource.entryLight]} position-y={beamShape.length / 2} renderOrder={1} dispose={null} />
        {count > 0 && <points args={[resource.entryDust, resource.dust]} renderOrder={3} dispose={null} />}
      </group>
      <group ref={pavilion} position={[...pavilionAnchor]}>
        <mesh args={[resource.cone, resource.bayLight]} position-y={beamShape.length / 2} renderOrder={1} dispose={null} />
        {count > 0 && <points args={[resource.bayDust, resource.dust]} renderOrder={3} dispose={null} />}
      </group>
    </>
  )
}
