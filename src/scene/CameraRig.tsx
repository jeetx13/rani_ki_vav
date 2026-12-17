import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { PerspectiveCamera } from 'three'
import { trackDepth } from '../lib/depth'
import { useStore } from '../state/store'
import { motionPreference } from '../state/useScrollProgress'
import { cameraFov, frameCamera } from './camera/path'

export default function CameraRig({ debug }: { debug: boolean }) {
  const driftTime = useRef(0)
  useFrame(({ camera, size, gl }, dt) => {
    if (!(camera instanceof PerspectiveCamera)) return
    const { smooth, depth, maxDepth, interactionPaused } = useStore.getState()
    if (interactionPaused) return
    driftTime.current += Math.min(dt, .05)
    const pose = frameCamera(smooth, driftTime.current, debug || motionPreference.matches)
    const fov = cameraFov(size.width / size.height)
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    camera.position.set(...pose.position)
    camera.up.set(...pose.up)
    camera.lookAt(...pose.lookAt)

    const next = trackDepth(pose.position[1], maxDepth)
    if (depth !== next.depth || maxDepth !== next.maxDepth) useStore.setState(next)
    if (debug) Object.assign(gl.domElement.dataset, {
      cameraProgress: smooth.toFixed(5),
      cameraPosition: camera.position.toArray().join(','),
      cameraOrientation: camera.quaternion.toArray().join(','),
    })
  }, -2)
  return null
}
