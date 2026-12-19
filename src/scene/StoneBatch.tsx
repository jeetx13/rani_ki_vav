import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { InstancedBufferAttribute, Object3D, type BufferGeometry, type InstancedMesh, type Material } from 'three'
import type { TierMaterials } from './frame'

export type StoneClass = 0 | 1 | 2

export type Block = readonly [
  x: number, y: number, z: number,
  length: number, height: number, width: number, roll?: number, yaw?: number, stoneClass?: StoneClass,
]

export function span(from: number, to: number, top: number, bottom: number, left: number, right: number, stoneClass: StoneClass = 0): Block {
  return [(from + to) / 2, (top + bottom) / 2, (left + right) / 2, to - from, top - bottom, right - left, 0, 0, stoneClass]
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
  blocks: readonly Block[]; cube: BufferGeometry; material: Material; variants: TierMaterials
}) {
  const mesh = useRef<InstancedMesh>(null)
  const geometry = useMemo(() => {
    const instanceGeometry = cube.clone()
    instanceGeometry.setAttribute('stoneClass', new InstancedBufferAttribute(
      Float32Array.from(blocks, (block) => block[8] ?? 0), 1))
    return instanceGeometry
  }, [blocks, cube])
  useEffect(() => () => geometry.dispose(), [geometry])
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
  }, [blocks, geometry, material])
  return <instancedMesh ref={mesh} args={[geometry, material, blocks.length]} userData={{ tierMaterials: variants }} dispose={null} />
}
