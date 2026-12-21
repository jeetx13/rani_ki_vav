import { flushSync } from 'react-dom'

export const motionDuration = { quick: 120, fast: 200, panel: 320, reading: 600, gate: 900 } as const

export function transitionMode(update: () => void) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !document.startViewTransition) {
    update()
    return
  }
  document.startViewTransition(() => flushSync(update))
}
