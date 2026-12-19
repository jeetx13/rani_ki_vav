import { premiumCopy } from '../content/copy'
import { palette } from '../scene/palette'
import { shareDepth } from './shareCard'

export const photoFrameEvent = 'rkv:photo'
type PendingPhoto = { resolve: (blob: Blob) => void; reject: (error: Error) => void; cleanup: () => void }
let pending: PendingPhoto | undefined

export function requestPhotoFrame(signal: AbortSignal) {
  if (pending || signal.aborted) return Promise.reject(new Error('Photo unavailable'))
  return new Promise<Blob>((resolve, reject) => {
    const cancel = () => {
      cleanup()
      pending = undefined
      reject(new Error('Photo frame unavailable'))
    }
    const timer = window.setTimeout(cancel, 10_000)
    const cleanup = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
    }
    pending = { resolve, reject, cleanup }
    signal.addEventListener('abort', cancel, { once: true })
    window.dispatchEvent(new Event(photoFrameEvent))
  })
}

// Called in the renderer's own frame, while its drawing buffer is valid.
export function capturePhotoFrame(source: HTMLCanvasElement, depth: number) {
  if (!pending) return
  const request = pending
  pending = undefined
  request.cleanup()
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1350
    const ctx = canvas.getContext('2d')
    if (!ctx || !source.width || !source.height) throw new Error('Photo frame unavailable')
    const imageHeight = 1160
    const scale = Math.max(canvas.width / source.width, imageHeight / source.height)
    const cropWidth = canvas.width / scale
    const cropHeight = imageHeight / scale
    ctx.drawImage(source, (source.width - cropWidth) / 2, (source.height - cropHeight) / 2,
      cropWidth, cropHeight, 0, 0, canvas.width, imageHeight)
    ctx.fillStyle = palette.umber950
    ctx.fillRect(0, imageHeight, canvas.width, canvas.height - imageHeight)
    ctx.textAlign = 'center'
    ctx.fillStyle = palette.cream100
    ctx.font = '600 64px "Cormorant Garamond", Georgia, serif'
    ctx.fillText(premiumCopy.photoTitle.replace('{depth}', String(shareDepth(depth))), 540, 1240, 980)
    ctx.fillStyle = palette.gold300
    ctx.font = '400 26px "IBM Plex Mono", monospace'
    ctx.fillText(premiumCopy.hashtag, 540, 1300)
    canvas.toBlob(blob => blob ? request.resolve(blob) : request.reject(new Error('Photo encoding failed')), 'image/png')
  } catch (error) {
    request.reject(error instanceof Error ? error : new Error('Photo frame unavailable'))
  }
}
