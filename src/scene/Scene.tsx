import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Mesh } from 'three'
import { gateCopy } from '../content/copy'

function RotatingBox({ debug }: { debug: boolean }) {
  const box = useRef<Mesh>(null)
  const preferences = useMemo(
    () => window.matchMedia('(prefers-reduced-motion: reduce)'),
    [],
  )
  const color = getComputedStyle(document.documentElement)
    .getPropertyValue('--sand-300')
    .trim()

  useFrame(({ gl }, delta) => {
    if (box.current && !preferences.matches) {
      box.current.rotation.y += delta * 0.45
      box.current.rotation.x += delta * 0.15
    }

    // R3F calls this before rendering, so the counters describe the preceding frame.
    if (debug && gl.info.render.frame > 0) {
      gl.domElement.dataset.drawCalls = String(gl.info.render.calls)
      gl.domElement.dataset.triangles = String(gl.info.render.triangles)
    }
  })

  return (
    <mesh ref={box} rotation={[0.37, -0.46, 0.04]}>
      <boxGeometry args={[1.65, 1.65, 1.65]} />
      <meshStandardMaterial color={color} roughness={0.88} />
    </mesh>
  )
}

export default function Scene({ debug }: { debug: boolean }) {
  return (
    <main id="scroll" className="descent" aria-label={gateCopy.title}>
      <div className="descent__stage">
        <Canvas
          aria-hidden="true"
          camera={{ position: [0, 0, 5.8], fov: 42 }}
          dpr={[1, 1.5]}
          style={{ pointerEvents: 'none' }}
        >
          <hemisphereLight args={['#F6EBDD', '#3A2A1E', 0.7]} />
          <directionalLight color="#F5D58A" intensity={2.5} position={[-3, 5, 4]} />
          <RotatingBox debug={debug} />
        </Canvas>
      </div>
    </main>
  )
}
