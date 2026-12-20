import { dampScroll } from './damp'

export function wheelDelta(delta: number, mode: number, viewport: number) {
  const pixels = delta * (mode === 1 ? 16 : mode === 2 ? viewport : 1)
  const limit = Math.min(240, viewport * .5)
  return Math.max(-limit, Math.min(limit, pixels))
}

export function createWheelSmooth() {
  let target: number | undefined
  let stepSize = 0

  function cancel() {
    target = undefined
  }

  return {
    get active() { return target !== undefined },
    cancel,
    add(current: number, delta: number, range: number) {
      const pending = (target ?? current) - current
      const origin = Math.sign(pending) === Math.sign(delta) ? target ?? current : current
      target = Math.max(0, Math.min(range, Math.round(origin + delta)))
      stepSize = Math.abs(target - current)
    },
    step(current: number, range: number, dt: number) {
      if (target === undefined) return null
      target = Math.min(target, range)
      const remaining = target - current
      if (remaining === 0 || range === 0) {
        const end = target
        cancel()
        return end
      }
      const position = dampScroll(current / range, target / range, dt, 0, stepSize / range) * range
      const distance = Math.max(1, Math.round(Math.abs(position - current)))
      const next = current + Math.sign(remaining) * Math.min(distance, Math.abs(remaining))
      if (next === target) cancel()
      return next
    },
  }
}

export function wheelInOverlay(event: WheelEvent) {
  return event.composedPath().some(node => {
    if (!(node instanceof HTMLElement) || node === document.body || node === document.documentElement) return false
    if (node.matches('dialog, [role="dialog"], input, textarea, select, [contenteditable]')) return true
    const overflow = getComputedStyle(node).overflowY
    return (overflow === 'auto' || overflow === 'scroll') && node.scrollHeight > node.clientHeight
  })
}
