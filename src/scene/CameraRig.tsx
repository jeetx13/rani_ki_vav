import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { trackDepth } from '../lib/depth'
import { useStore } from '../state/store'
import { motionPreference } from '../state/useScrollProgress'
import { cameraFov, frameCamera } from './camera/path'

export default function CameraRig({ debug }: { debug: boolean }) {
  useFrame(({ camera, size, clock, gl }) => {
    if (!(camera instanceof PerspectiveCamera)) return
    const { smooth, depth, maxDepth } = useStore.getState()
    const pose = frameCamera(smooth, clock.elapsedTime, debug || motionPreference.matches)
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
