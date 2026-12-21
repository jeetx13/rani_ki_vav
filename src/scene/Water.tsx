import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import type { Data3DTexture, Vector3, Vector4 } from 'three'
import { dripsBetween, rippleLifetime } from '../audio/dripScheduler'
import { dripTime } from '../audio/dripClock'
import { audioSessionStarted } from '../audio/engine'
import type { FramePlan } from './frame'
import { useStore } from '../state/store'
import { motionPreference } from '../state/useScrollProgress'
import { gradeAt } from './grade'
import { shaft, tank } from './layout'
import { tankLight, wellLight } from './LightShafts'
import { createWaterMaterial } from './materials/water'
import { createWaterNormals } from './materials/waterNormals'

const tiers = { lite: 0, medium: 1, high: 2 }

export default function Water({ plan, debug, direction, noise }: { plan: FramePlan; debug: boolean; direction: Vector3; noise: Data3DTexture }) {
  const normals = useMemo(createWaterNormals, [])
  const tankMaterial = useMemo(() => createWaterMaterial(false, noise, normals), [noise, normals])
  const wellMaterial = useMemo(() => createWaterMaterial(true, noise, normals), [noise, normals])
  useEffect(() => () => { tankMaterial.dispose(); wellMaterial.dispose(); normals.dispose() }, [tankMaterial, wellMaterial, normals])

  const x = tank.start + tank.length / 2
  useFrame(({ clock }) => {
    const smooth = plan.pose ?? useStore.getState().smooth
    const quality = plan.quality
    const time = debug || plan.warming ? smooth * 15 + 1.38 : motionPreference.matches ? 1.38 : clock.elapsedTime
    const grade = gradeAt(smooth)
    const rippleTime = (debug && !audioSessionStarted()) || plan.warming ? time : dripTime(smooth)
    const events = rippleTime === undefined || (!debug && motionPreference.matches)
      ? [] : dripsBetween(rippleTime - rippleLifetime, rippleTime)
    for (const material of [tankMaterial, wellMaterial]) {
      const well = material === wellMaterial
      const uniforms = material.uniforms
      const light = well ? wellLight : tankLight
      uniforms.uLight.value.set(light[0], light[2])
      uniforms.uTime.value = time
      uniforms.uRippleTime.value = rippleTime ?? 0
      uniforms.uTier.value = tiers[quality]
      uniforms.uSunIntensity.value = grade.sunIntensity
      uniforms.uFog.value.setRGB(...grade.fog)
      uniforms.uFogNear.value = grade.near
      uniforms.uFogFar.value = grade.far
      uniforms.uSun.value.copy(direction)

      const sources: Vector4[] = uniforms.uRipples.value
      sources.forEach((source, index) => {
        const drip = events[index]
        if (!drip) source.set(0, 0, 0, 0)
        else source.set((well ? shaft.x : x) + drip.x * (well ? 4.6 : tank.length / 2),
          drip.z * (well ? 4.6 : tank.width / 2), drip.time, drip.strength)
      })
    }
  }, -1)

  return (
    <>
      <mesh position={[x, tank.waterY, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[tank.length, tank.width]} />
        <primitive object={tankMaterial} attach="material" />
      </mesh>
      <mesh position={[shaft.x, shaft.floorY + .36, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[shaft.radius - .035, 90]} />
        <primitive object={wellMaterial} attach="material" />
      </mesh>
    </>
  )
}
