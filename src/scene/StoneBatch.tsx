import { useLayoutEffect, useRef } from 'react'
import { Object3D, type BoxGeometry, type InstancedMesh, type Material } from 'three'

export type Block = readonly [
  x: number, y: number, z: number,
  length: number, height: number, width: number, roll?: number, yaw?: number,
]

export function span(from: number, to: number, top: number, bottom: number, left: number, right: number): Block {
  return [(from + to) / 2, (top + bottom) / 2, (left + right) / 2, to - from, top - bottom, right - left]
}

export default function StoneBatch({ blocks, cube, material }: {
  blocks: readonly Block[]; cube: BoxGeometry; material: Material
}) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const batch = mesh.current!
    const transform = new Object3D()
    blocks.forEach(([x, y, z, length, height, width, roll = 0, yaw = 0], index) => {
      transform.position.set(x, y, z)
      transform.scale.set(length, height, width)
      transform.rotation.set(roll, yaw, 0)
      transform.updateMatrix()
      batch.setMatrixAt(index, transform.matrix)
    })
    batch.instanceMatrix.needsUpdate = true
    batch.computeBoundingSphere()
  }, [blocks])
  return <instancedMesh ref={mesh} args={[cube, material, blocks.length]} dispose={null} />
}
