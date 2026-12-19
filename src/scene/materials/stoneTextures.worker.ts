import { bakeStoneTiers } from './stoneTextures'

self.onmessage = () => {
  const result = bakeStoneTiers()
  const transfer = Object.values(result).flatMap(tier => [tier.albedo.buffer, tier.relief.buffer])
  self.postMessage(result, { transfer })
}
