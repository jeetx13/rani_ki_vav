import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { createQualityGovernor } from '../lib/quality'
import { useStore } from '../state/store'

function FrameSupport({ debug, onUnavailable }: { debug: boolean; onUnavailable: () => void }) {
  const gl = useThree((state) => state.gl)
  const govern = useMemo(createQualityGovernor, [])

  useEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', onUnavailable)
    return () => canvas.removeEventListener('webglcontextlost', onUnavailable)
  }, [gl, onUnavailable])

  useFrame(({ gl: renderer }, dt) => {
    if (debug) {
      renderer.domElement.dataset.drawCalls = String(renderer.info.render.calls)
      renderer.domElement.dataset.triangles = String(renderer.info.render.triangles)
    } else if (dt > 0) {
      const { quality } = useStore.getState()
      const next = govern(quality, dt)
      if (next !== quality) useStore.setState({ quality: next })
    }
  })
  return null
}

export default function Scene({ debug, onUnavailable }: { debug: boolean; onUnavailable: () => void }) {
  const quality = useStore((state) => state.quality)

  return (
    <Canvas
      aria-hidden="true"
      frameloop={debug ? 'demand' : 'always'}
      dpr={[1, quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1]}
      style={{ pointerEvents: 'none' }}
    >
      <FrameSupport debug={debug} onUnavailable={onUnavailable} />
    </Canvas>
  )
}
