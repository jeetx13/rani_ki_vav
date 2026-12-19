import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { PerspectiveCamera } from 'three'
import { trackDepth } from '../lib/depth'
import { useStore } from '../state/store'
import { motionPreference } from '../state/useScrollProgress'
import { frameCamera, frameOptics } from './camera/path'
import type { FramePlan } from './frame'

export default function CameraRig({ debug, plan }: { debug: boolean; plan: FramePlan }) {
  const driftTime = useRef(0)
  useFrame(({ camera, size, gl }, dt) => {
    if (!(camera instanceof PerspectiveCamera)) return
    const { smooth: current, depth, maxDepth, cameraX, interactionPaused } = useStore.getState()
    const smooth = plan.pose ?? current
    if (interactionPaused && !plan.warming) return
    if (!plan.warming) driftTime.current += Math.min(dt, .05)
    const pose = frameCamera(smooth, driftTime.current, debug || motionPreference.matches || plan.warming)
    const { fov, centerY } = frameOptics(smooth, size.width / size.height)
    const offset = size.height * centerY
    if (camera.fov !== fov || camera.view?.offsetY !== offset ||
      camera.view?.fullWidth !== size.width || camera.view?.fullHeight !== size.height) {
      camera.fov = fov
      camera.setViewOffset(size.width, size.height, 0, offset, size.width, size.height)
    }
    camera.position.set(...pose.position)
    camera.up.set(...pose.up)
    camera.lookAt(...pose.lookAt)

    if (plan.warming) return
    const next = trackDepth(pose.position[1], maxDepth)
    const x = Math.round(pose.position[0] * 4) / 4
    if (depth !== next.depth || maxDepth !== next.maxDepth || cameraX !== x) useStore.setState({ ...next, cameraX: x })
    if (debug) Object.assign(gl.domElement.dataset, {
      cameraProgress: smooth.toFixed(5),
      cameraPosition: camera.position.toArray().join(','),
      cameraOrientation: camera.quaternion.toArray().join(','),
    })
  }, -2)
  return null
}
