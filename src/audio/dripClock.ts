import { dripStart } from './mix'

let epoch: number | undefined

// Both consumers use this epoch, including when the mixer is muted or blocked.
export function dripTime(progress: number, now = performance.now() / 1000) {
  if (progress < dripStart) {
    epoch = undefined
    return undefined
  }
  epoch ??= now
  return Math.max(0, now - epoch)
}
