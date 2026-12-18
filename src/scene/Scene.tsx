import { addAfterEffect, Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { connectPerf, perfEnabled } from '../lib/perf'
import { createQualityGovernor, qualityPixelCap } from '../lib/quality'
import { useStore } from '../state/store'
import { motionPreference } from '../state/useScrollProgress'
import CameraRig from './CameraRig'
import PostFx from './PostFx'
import World from './World'

function FrameSupport({ debug, still, onContextLost }: { debug: boolean; still: boolean; onContextLost: () => void }) {
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  const govern = useMemo(createQualityGovernor, [])
  const perf = useRef<ReturnType<typeof connectPerf> | null>(null)

  useLayoutEffect(() => {
    if (!perfEnabled) return
    const tracker = connectPerf(gl)
    perf.current = tracker
    const after = addAfterEffect(tracker.end)
    return () => {
      after()
      tracker.dispose()
      perf.current = null
    }
  }, [gl])

  useFrame(() => perf.current?.begin(useStore.getState().quality), -100)

  useEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', onContextLost)
    return () => canvas.removeEventListener('webglcontextlost', onContextLost)
  }, [gl, onContextLost])

  useEffect(() => {
    if (!debug && !still) return
    const unsubscribe = useStore.subscribe((state, previous) => {
      if (state.smooth !== previous.smooth || state.sun !== previous.sun || state.quality !== previous.quality) invalidate()
    })
    const after = debug ? addAfterEffect(() => {
      const { calls, triangles, points } = gl.info.render
      Object.assign(gl.domElement.dataset, { drawCalls: calls, triangles, points })
    }) : undefined
    invalidate()
    return () => { unsubscribe(); after?.() }
  }, [debug, still, gl, invalidate])

  useFrame((_, dt) => {
    if (debug || still || dt <= 0) return
    const { quality } = useStore.getState()
    const next = govern(quality, dt)
    if (next !== quality) useStore.setState({ quality: next })
  })
  return null
}

export default function Scene({ debug, onContextLost }: { debug: boolean; onContextLost: () => void }) {
  const quality = useStore((state) => state.quality)
  const audioStarted = useStore((state) => state.audioStatus !== 'idle')
  const antialias = quality !== 'lite'
  const handheld = window.matchMedia('(pointer: coarse)').matches
  const [still, setStill] = useState(motionPreference.matches)
  useEffect(() => {
    const change = () => setStill(motionPreference.matches)
    motionPreference.addEventListener('change', change)
    return () => motionPreference.removeEventListener('change', change)
  }, [])

  return (
    <Canvas
      key={String(antialias)}
      aria-hidden="true"
      frameloop={still || (debug && !audioStarted) ? 'demand' : 'always'}
      camera={{ near: .1, far: 220 }}
      gl={{ antialias, alpha: false, powerPreference: 'high-performance' }}
      dpr={[1, qualityPixelCap(quality, handheld)]}
      style={{ pointerEvents: 'none' }}
    >
      <CameraRig debug={debug} />
      <World quality={quality} debug={debug || still} />
      {quality === 'high' && <PostFx />}
      <FrameSupport debug={debug} still={still} onContextLost={onContextLost} />
    </Canvas>
  )
}
