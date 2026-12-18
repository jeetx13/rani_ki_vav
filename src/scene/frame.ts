import { Mesh, type BufferGeometry, type Material, type Scene, type WebGLRenderTarget } from 'three'
import type { Quality } from '../lib/quality'

export type FramePlan = {
  quality: Quality
  pose: number | null
  warming: boolean
  compileTarget: WebGLRenderTarget | null
}

export type TierMaterials = Record<Quality, Material>
export type TierGeometries = Record<Quality, BufferGeometry>

export function applyTier(scene: Scene, quality: Quality) {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return
    const { tierMaterials, tierGeometries } = object.userData as {
      tierMaterials?: TierMaterials; tierGeometries?: TierGeometries
    }
    if (tierMaterials) object.material = tierMaterials[quality]
    if (tierGeometries) object.geometry = tierGeometries[quality]
  })
}
