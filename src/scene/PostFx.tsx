import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing'
import { HalfFloatType, NoToneMapping } from 'three'
import { useStore } from '../state/store'
import { gradeAt } from './grade'
import type { FramePlan } from './frame'

export default function PostFx({ plan }: { plan: FramePlan }) {
  const { gl, scene, camera, size } = useThree()
  const pipeline = useRef<{ composer: EffectComposer; bloom: BloomEffect; dpr: number } | null>(null)
  const directToneMapping = useRef(gl.toneMapping)

  useLayoutEffect(() => {
    const previous = gl.toneMapping
    const previousAutoReset = gl.info.autoReset
    const previousAutoClear = gl.autoClear
    const composer = new EffectComposer(gl, { frameBufferType: HalfFloatType, multisampling: 2 })
    const bloom = new BloomEffect({ intensity: .35, luminanceThreshold: 1.07, luminanceSmoothing: .31, mipmapBlur: true })
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(new EffectPass(camera, bloom,
      new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      new VignetteEffect({ offset: .37, darkness: .37 }),
    ))
    pipeline.current = { composer, bloom, dpr: gl.getPixelRatio() }
    plan.compileTarget = composer.inputBuffer

    return () => {
      pipeline.current = null
      plan.compileTarget = null
      composer.dispose()
      gl.toneMapping = previous
      gl.info.autoReset = previousAutoReset
      gl.autoClear = previousAutoClear
    }
  }, [gl, scene, camera, plan])

  useLayoutEffect(() => {
    pipeline.current?.composer.setSize(size.width, size.height)
  }, [size.width, size.height])

  useFrame(({ gl }, delta) => {
    if (!pipeline.current) return
    if (plan.quality !== 'high') {
      gl.toneMapping = directToneMapping.current
      gl.info.autoReset = true
      gl.autoClear = true
      gl.render(scene, camera)
      return
    }
    gl.toneMapping = NoToneMapping
    gl.info.autoReset = false
    gl.autoClear = false
    if (pipeline.current.dpr !== gl.getPixelRatio()) {
      pipeline.current.composer.setSize(size.width, size.height)
      pipeline.current.dpr = gl.getPixelRatio()
    }
    gl.info.reset()
    pipeline.current.bloom.intensity = gradeAt(plan.pose ?? useStore.getState().smooth).bloom
    pipeline.current.composer.render(delta)
  }, 1)
  return null
}
