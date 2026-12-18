import { bakeLightTiers } from './lightingBake'
import type { Block } from './StoneBatch'

self.onmessage = (event: MessageEvent<readonly Block[]>) => {
  const result = bakeLightTiers(event.data)
  const transfer = [...new Set([result.high, result.medium].flatMap(bake =>
    [bake.ao.buffer, ...bake.sun.map(volume => volume.buffer)]))]
  self.postMessage(result, { transfer })
}
