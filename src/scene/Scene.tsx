import { addAfterEffect, Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { createQualityGovernor } from '../lib/quality'
import { useStore } from '../state/store'
import CameraRig from './CameraRig'
import PostFx from './PostFx'
import World from './World'

function FrameSupport({ debug, onUnavailable }: { debug: boolean; onUnavailable: () => void }) {
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  const govern = useMemo(createQualityGovernor, [])

  useEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', onUnavailable)
    return () => canvas.removeEventListener('webglcontextlost', onUnavailable)
  }, [gl, onUnavailable])

  useEffect(() => {
    if (!debug) return
    const unsubscribe = useStore.subscribe((state, previous) => {
      if (state.smooth !== previous.smooth || state.sun !== previous.sun || state.quality !== previous.quality) invalidate()
    })
    const after = addAfterEffect(() => {
      const { calls, triangles, points } = gl.info.render
      Object.assign(gl.domElement.dataset, { drawCalls: calls, triangles, points })
    })
    invalidate()
    return () => { unsubscribe(); after() }
  }, [debug, gl, invalidate])

  useFrame((_, dt) => {
    if (debug || dt <= 0) return
    const { quality } = useStore.getState()
    const next = govern(quality, dt)
    if (next !== quality) useStore.setState({ quality: next })
  })
  return null
}

export default function Scene({ debug, onUnavailable }: { debug: boolean; onUnavailable: () => void }) {
  const quality = useStore((state) => state.quality)
  const audioStarted = useStore((state) => state.audioStatus !== 'idle')
  const antialias = quality !== 'lite'

  return (
    <Canvas
      key={String(antialias)}
      aria-hidden="true"
      frameloop={debug && !audioStarted ? 'demand' : 'always'}
      camera={{ near: .1, far: 220 }}
      gl={{ antialias, alpha: false, powerPreference: 'high-performance' }}
      dpr={[1, quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1]}
      style={{ pointerEvents: 'none' }}
    >
      <CameraRig debug={debug} />
      <World quality={quality} debug={debug} />
      {quality === 'high' && <PostFx />}
      <FrameSupport debug={debug} onUnavailable={onUnavailable} />
    </Canvas>
  )
}
