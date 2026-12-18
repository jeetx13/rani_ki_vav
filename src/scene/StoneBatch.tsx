import { useLayoutEffect, useRef } from 'react'
import { Object3D, type BoxGeometry, type InstancedMesh, type Material } from 'three'
import type { TierMaterials } from './frame'

export type Block = readonly [
  x: number, y: number, z: number,
  length: number, height: number, width: number, roll?: number, yaw?: number,
]

export function span(from: number, to: number, top: number, bottom: number, left: number, right: number): Block {
  return [(from + to) / 2, (top + bottom) / 2, (left + right) / 2, to - from, top - bottom, right - left]
}

// Keep the instances batched while giving Three independently cullable bounds along the corridor.
export function partitionMasonry(blocks: readonly Block[], cellLength = 10) {
  const cells = new Map<number, Block[]>()
  for (const block of blocks) {
    const cell = Math.floor(block[0] / cellLength)
    const members = cells.get(cell) ?? []
    members.push(block)
    cells.set(cell, members)
  }
  return [...cells.values()]
}

export default function StoneBatch({ blocks, cube, material, variants }: {
  blocks: readonly Block[]; cube: BoxGeometry; material: Material; variants: TierMaterials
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
  }, [blocks, cube, material])
  return <instancedMesh ref={mesh} args={[cube, material, blocks.length]} userData={{ tierMaterials: variants }} dispose={null} />
}
