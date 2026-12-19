import type { StoneBakeTiers } from './stoneTextures'

export function requestStoneBake() {
  const worker = new Worker(new URL('./stoneTextures.worker.ts', import.meta.url), { type: 'module' })
  const result = new Promise<StoneBakeTiers>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<StoneBakeTiers>) => resolve(event.data)
    worker.onerror = () => reject(new Error('Stone bake failed'))
    worker.postMessage(null)
  })
  return { result, cancel: () => worker.terminate() }
}
