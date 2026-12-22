import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BoxGeometry, Color, CylinderGeometry, Group, Mesh, Points, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { damp } from '../lib/damp'
import type { FramePlan } from './frame'
import type { SceneLighting } from './lighting'
import { qualityTiers } from '../lib/quality'
import { useStore } from '../state/store'
import { motionPreference } from '../state/useScrollProgress'
import { bracketBlocks } from './Brackets'
import { recessBlocks, stairRenderBlocks, wallRenderBlocks } from './Corridor'
import { createDustGeometry, createDustMaterial } from './Dust'
import { gradeAt } from './grade'
import { beamShape, createShaftMaterial, entranceAnchor, pavilionAnchor, tankBeam, tankLight, wellBeam, wellLight } from './LightShafts'
import { createCarvedColumnMaterial, createStoneMaterial } from './materials/stone'
import { createStoneTextures, type StoneBakeTiers } from './materials/stoneTextures'
import { createNoiseTexture } from './materials/noise'
import { createReliefAtlas } from './materials/reliefAtlas'
import Niches from './Niches'
import { createOrnaments, wallReliefPanels } from './Ornaments'
import { createWallBands } from './WallBands'
import { palette } from './palette'
import { createPillarGeometry } from './PillarGeometry'
import { pavilionMasonry, pavilionShaftBlocks } from './Pavilions'
import { plateauBlocks } from './Plateau'
import { createShaftGeometry } from './Shaft'
import { createSkyMaterial } from './Sky'
import StoneBatch, { partitionMasonry } from './StoneBatch'
import { aimSun } from './Sun'
import { tankBlocks } from './Tank'
import { createTerrain } from './Terrain'
import { timeLightTint } from './timeLight'
import Water from './Water'

const up = new Vector3(0, 1, 0)
const dustCounts = { high: 450, medium: 150, lite: 150 }
const squareBatches = [plateauBlocks, ...partitionMasonry(stairRenderBlocks), ...partitionMasonry(wallRenderBlocks)]
const roundedBatches = [...partitionMasonry(pavilionMasonry), ...partitionMasonry(recessBlocks)]
const pillarBatches = partitionMasonry(pavilionShaftBlocks)

export default function World({ plan, debug, lighting, stoneBake }: {
  plan: FramePlan; debug: boolean; lighting: SceneLighting; stoneBake: StoneBakeTiers
}) {
  const entrance = useRef<Group>(null)
  const pavilion = useRef<Group>(null)
  const tankColumn = useRef<Group>(null)
  const wellColumn = useRef<Group>(null)
  const dome = useRef<Mesh>(null)
  const sunValue = useRef(useStore.getState().sun)
  const reliefAtlas = useMemo(createReliefAtlas, [])
  const variants = useMemo(() => {
    const textures = createStoneTextures(stoneBake)
    const high = createStoneMaterial('high', textures.high, lighting.high)
    const medium = createStoneMaterial('medium', textures.medium, lighting.medium)
    const lite = createStoneMaterial('lite', textures.lite, lighting.lite)
    // Animated lighting uniforms are shared, texture samplers belong to each tier.
    for (const material of [medium, lite]) {
      const local = material.uniforms
      material.uniforms = { ...high.uniforms, uAlbedo: local.uAlbedo, uReliefMap: local.uReliefMap,
        uAoVolume: local.uAoVolume, uSunVolumeA: local.uSunVolumeA, uSunVolumeB: local.uSunVolumeB,
        uLightInvSize: local.uLightInvSize, uLightStep: local.uLightStep }
    }
    return { high, medium, lite }
  }, [lighting, stoneBake])
  const stone = variants.high
  const columnVariants = useMemo(() => ({
    high: createCarvedColumnMaterial(variants.high, reliefAtlas),
    medium: createCarvedColumnMaterial(variants.medium, reliefAtlas),
    lite: createCarvedColumnMaterial(variants.lite, reliefAtlas),
  }), [variants, reliefAtlas])
  useEffect(() => () => {
    Object.values(columnVariants).forEach(material => material.dispose())
  }, [columnVariants])
  useEffect(() => () => reliefAtlas.dispose(), [reliefAtlas])
  useEffect(() => () => {
    variants.high.uniforms.uMacro.value.dispose()
    const materials = Object.values(variants)
    for (const texture of new Set(materials.flatMap(material => [
      material.uniforms.uAlbedo.value, material.uniforms.uReliefMap.value,
    ]))) texture.dispose()
    materials.forEach(material => material.dispose())
  }, [variants])
  const resource = useMemo(() => {
    const zenith = getComputedStyle(document.documentElement).getPropertyValue('--sky-zenith').trim()
    const noise = createNoiseTexture()
    const sky = createSkyMaterial(zenith || palette.skyZenith, noise)
    return {
      noise, sky,
      skyBase: [sky.uniforms.uZenith.value.clone(), sky.uniforms.uHorizon.value.clone(), sky.uniforms.uAir.value.clone()],
      lightBase: new Color(palette.gold300), tint: new Color(),
      terrain: createTerrain(lighting.medium),
      ornaments: createOrnaments(lighting.medium, variants.medium.uniforms.uAlbedo.value, variants.medium.uniforms.uReliefMap.value, reliefAtlas),
      wallBands: createWallBands(stone),
      pillar: createPillarGeometry(),
      box: new BoxGeometry(), cutStone: new RoundedBoxGeometry(1, 1, 1, 1, .042), sun: new Vector3(),
      cone: new CylinderGeometry(beamShape.topRadius, beamShape.baseRadius, beamShape.length, 32),
      tankCone: new CylinderGeometry(tankBeam.topRadius, tankBeam.baseRadius, tankBeam.length, 28),
      wellCone: new CylinderGeometry(wellBeam.topRadius, wellBeam.baseRadius, wellBeam.length, 38),
      shaft: createShaftGeometry(),
      entryLight: createShaftMaterial(entranceAnchor, .88, noise),
      bayLight: createShaftMaterial(pavilionAnchor, .84, noise),
      tankShaft: createShaftMaterial(tankLight, .88, noise, tankBeam),
      wellShaft: createShaftMaterial(wellLight, .61, noise, wellBeam),
      dust: createDustMaterial(),
      entryDust: createDustGeometry(290, 77),
      bayDust: createDustGeometry(160, 783),
    }
  }, [lighting, variants, reliefAtlas])

  useEffect(() => () => {
    const { dust } = resource
    dust.uniforms.uSprite.value.dispose()
    for (const item of Object.values(resource)) {
      if ('dispose' in item) item.dispose()
    }
  }, [resource])

  const entryPoints = useRef<Points>(null)
  const bayPoints = useRef<Points>(null)
  const previousCount = useRef(-1)

  useFrame(({ camera, clock, gl, size }, dt) => {
    const { smooth: current, sun } = useStore.getState()
    const smooth = plan.pose ?? current
    const count = dustCounts[plan.quality]
    if (previousCount.current !== count) {
      const entry = Math.round(count * 290 / 450)
      resource.entryDust.setDrawRange(0, entry)
      resource.bayDust.setDrawRange(0, count - entry)
      if (entryPoints.current) entryPoints.current.visible = count > 0
      if (bayPoints.current) bayPoints.current.visible = count > 0
      previousCount.current = count
    }
    const reduced = motionPreference.matches
    const time = debug || plan.warming ? smooth * 12 : reduced ? 0 : clock.elapsedTime
    sunValue.current = debug || reduced || plan.warming ? sun : damp(sunValue.current, sun, Math.min(dt, .05), 8)
    const { sky, sun: direction, entryLight, bayLight, dust } = resource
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
    const key = Math.min(3, Math.floor(sunValue.current / 25))
    uniforms.uSunBlend.value = sunValue.current / 25 - key
    const tint = timeLightTint(sunValue.current, resource.tint)
    uniforms.uSunTint.value.copy(tint)
    for (const quality of qualityTiers) {
      variants[quality].uniforms.uSunVolumeA.value = lighting[quality].sun[key]
      variants[quality].uniforms.uSunVolumeB.value = lighting[quality].sun[key + 1]
    }
    resource.terrain.update(direction, key, uniforms.uSunBlend.value, tint)
    resource.ornaments.update(direction, grade, smooth, key, uniforms.uSunBlend.value)
    resource.wallBands.applyQuality(plan.quality)
    if (debug) gl.domElement.dataset.reliefPanelCount = String(wallReliefPanels.length)

    dome.current?.position.copy(camera.position)
    sky.uniforms.uSun.value.copy(direction)
    for (const [index, name] of ['uZenith', 'uHorizon', 'uAir'].entries()) {
      sky.uniforms[name].value.copy(resource.skyBase[index]).multiply(tint)
    }
    sky.uniforms.uGlare.value.copy(resource.lightBase).multiply(tint)
    sky.uniforms.uTime.value = time
    sky.uniforms.uAscent.value = Math.min(1, Math.max(0, (smooth - .78) / .13))
    entrance.current?.quaternion.setFromUnitVectors(up, direction)
    pavilion.current?.quaternion.setFromUnitVectors(up, direction)
    const beamStrength = Math.min(1, direction.y / .55) ** 2
    for (const shaft of [entryLight, bayLight]) {
      shaft.uniforms.uAxis.value.copy(direction)
      shaft.uniforms.uGold.value.copy(resource.lightBase).multiply(tint)
      shaft.uniforms.uTime.value = time
      shaft.uniforms.uProgress.value = smooth
      shaft.uniforms.uOpacity.value = grade.shaftOpacity * beamStrength
    }
    const deepLight = Math.max(0, Math.min(1, (smooth - .51) / .12))
    if (tankColumn.current) tankColumn.current.visible = deepLight > 0
    if (wellColumn.current) wellColumn.current.visible = deepLight > 0
    for (const column of [resource.tankShaft, resource.wellShaft]) {
      column.uniforms.uGold.value.copy(resource.lightBase).multiply(tint)
      column.uniforms.uTime.value = time
      column.uniforms.uProgress.value = smooth
      column.uniforms.uOpacity.value = grade.shaftOpacity * deepLight
    }
    dust.uniforms.uTime.value = time
    dust.uniforms.uPixels.value = size.height * gl.getPixelRatio()
    dust.uniforms.uOpacity.value = grade.shaftOpacity * 1.55
    if (debug) Object.assign(gl.domElement.dataset, { dustCount: count, sun: sunValue.current,
      lightTint: tint.toArray().join(','), skyTint: sky.uniforms.uAir.value.toArray().join(','),
      shaftTint: entryLight.uniforms.uGold.value.toArray().join(',') })
  }, -1.5)

  return (
    <>
      <primitive object={resource.terrain.ground} />
      <primitive object={resource.terrain.cards} />
      <mesh ref={dome} frustumCulled={false} renderOrder={100}>
        <sphereGeometry args={[175, 32, 20]} />
        <primitive object={resource.sky} attach="material" />
      </mesh>
      {squareBatches.map((blocks, index) => (
        <StoneBatch key={index} blocks={blocks} cube={resource.box} material={stone} variants={variants} />
      ))}
      {roundedBatches.map((blocks, index) => (
        <StoneBatch key={index} blocks={blocks} cube={resource.cutStone} material={stone} variants={variants} />
      ))}
      {pillarBatches.map((blocks, index) => (
        <StoneBatch key={index} blocks={blocks} cube={resource.pillar} material={columnVariants.high} variants={columnVariants} />
      ))}
      <primitive object={resource.ornaments.mesh} />
      {resource.wallBands.meshes.map((mesh, index) => (
        <primitive key={`band-${index}`} object={mesh} userData={{ tierMaterials: variants }} />
      ))}
      <Niches variants={variants} plan={plan} debug={debug} />
      <StoneBatch blocks={tankBlocks} cube={resource.box} material={stone} variants={variants} />
      <StoneBatch blocks={bracketBlocks} cube={resource.box} material={stone} variants={variants} />
      <mesh args={[resource.shaft, stone]} userData={{ tierMaterials: variants }} dispose={null} />
      <Water plan={plan} debug={debug} direction={resource.sun} noise={resource.noise} />
      <group ref={tankColumn} position={[...tankLight]}>
        <mesh args={[resource.tankCone, resource.tankShaft]} position-y={tankBeam.length / 2} renderOrder={2} dispose={null} />
      </group>
      <group ref={wellColumn} position={[...wellLight]}>
        <mesh args={[resource.wellCone, resource.wellShaft]} position-y={wellBeam.length / 2} renderOrder={2} dispose={null} />
      </group>
      <group ref={entrance} position={[...entranceAnchor]}>
        <mesh args={[resource.cone, resource.entryLight]} position-y={beamShape.length / 2} renderOrder={1} dispose={null} />
        <points ref={entryPoints} args={[resource.entryDust, resource.dust]} renderOrder={3} dispose={null} />
      </group>
      <group ref={pavilion} position={[...pavilionAnchor]}>
        <mesh args={[resource.cone, resource.bayLight]} position-y={beamShape.length / 2} renderOrder={1} dispose={null} />
        <points ref={bayPoints} args={[resource.bayDust, resource.dust]} renderOrder={3} dispose={null} />
      </group>
    </>
  )
}
