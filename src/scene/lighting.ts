import { Data3DTexture, LinearFilter, RedFormat, Vector3 } from 'three'
import type { Quality } from '../lib/quality'
import { bracketBlocks } from './Brackets'
import { recessBlocks, stairBlocks, wallBlocks } from './Corridor'
import { pavilionBlocks } from './Pavilions'
import { plateauBlocks } from './Plateau'
import { tankBlocks } from './Tank'
import type { BakedLight, LightBakeResult } from './lightingBake'

export type LightTextures = {
  ao: Data3DTexture
  sun: Data3DTexture[]
  invSize: Vector3
  step: number
}

export type SceneLighting = Record<Quality, LightTextures>

export function requestLightBake() {
  const worker = new Worker(new URL('./lighting.worker.ts', import.meta.url), { type: 'module' })
  const result = new Promise<LightBakeResult>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<LightBakeResult>) => resolve(event.data)
    worker.onerror = () => reject(new Error('Lighting bake failed'))
    worker.postMessage([...stairBlocks, ...wallBlocks, ...pavilionBlocks, ...recessBlocks,
      ...tankBlocks, ...bracketBlocks, ...plateauBlocks])
  })
  return { result, cancel: () => worker.terminate() }
}

function texture(data: Uint8Array<ArrayBuffer>, bake: BakedLight) {
  const [x, y, z] = bake.grid.size
  const result = new Data3DTexture(data, x, y, z)
  result.format = RedFormat
  result.minFilter = result.magFilter = LinearFilter
  result.unpackAlignment = 1
  result.needsUpdate = true
  return result
}

export function lightTextures(bake: LightBakeResult): SceneLighting {
  const create = (field: BakedLight) => ({
    ao: texture(field.ao, field),
    sun: field.sun.map(volume => texture(volume, field)),
    invSize: new Vector3(...field.grid.size.map(size => 1 / (size * field.grid.step)) as [number, number, number]),
    step: field.grid.step,
  })
  const medium = create(bake.medium)
  return { high: bake.high === bake.medium ? medium : create(bake.high), medium, lite: medium }
}

export function disposeLighting(lights: SceneLighting) {
  for (const field of new Set(Object.values(lights))) {
    field.ao.dispose()
    field.sun.forEach(texture => texture.dispose())
  }
}
