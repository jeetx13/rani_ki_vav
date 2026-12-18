import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing'
import { HalfFloatType, NoToneMapping } from 'three'
import { useStore } from '../state/store'
import { gradeAt } from './grade'

export default function PostFx() {
  const { gl, scene, camera, size } = useThree()
  const pipeline = useRef<{ composer: EffectComposer; bloom: BloomEffect } | null>(null)

  useLayoutEffect(() => {
    const previous = gl.toneMapping
    const previousAutoReset = gl.info.autoReset
    gl.toneMapping = NoToneMapping
    gl.info.autoReset = false
    const composer = new EffectComposer(gl, { frameBufferType: HalfFloatType, multisampling: 2 })
    const bloom = new BloomEffect({ intensity: .35, luminanceThreshold: 1.07, luminanceSmoothing: .31, mipmapBlur: true })
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(new EffectPass(camera, bloom,
      new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      new VignetteEffect({ offset: .37, darkness: .37 }),
    ))
    pipeline.current = { composer, bloom }

    return () => {
      pipeline.current = null
      composer.dispose()
      gl.toneMapping = previous
      gl.info.autoReset = previousAutoReset
    }
  }, [gl, scene, camera])

  useLayoutEffect(() => {
    pipeline.current?.composer.setSize(size.width, size.height)
  }, [size.width, size.height])

  useFrame(({ gl }, delta) => {
    if (!pipeline.current) return
    gl.info.reset()
    pipeline.current.bloom.intensity = gradeAt(useStore.getState().smooth).bloom
    pipeline.current.composer.render(delta)
  }, 1)
  return null
}
