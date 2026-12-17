import { useEffect, useRef, useState } from 'react'
import { updateProgress } from './progress'
import { useStore } from './store'
import { motionPreference } from './useScrollProgress'

// Match --ease-in-out, cubic-bezier(.65, 0, .35, 1), using time as the x coordinate.
function eased(time: number) {
  let low = 0
  let high = 1
  for (let i = 0; i < 16; i++) {
    const t = (low + high) / 2
    const x = 3 * (1 - t) ** 2 * t * .65 + 3 * (1 - t) * t * t * .35 + t ** 3
    if (x < time) low = t
    else high = t
  }
  const t = (low + high) / 2
  return t * t * (3 - 2 * t)
}

export function useReplay() {
  const [replaying, setReplaying] = useState(false)
  const pending = useRef<() => void>()

  useEffect(() => () => pending.current?.(), [])

  function replay() {
    pending.current?.()
    function finish() {
      window.scrollTo(0, 0)
      updateProgress(0, 0)
      useStore.setState({ maxDepth: 0, depth: 0 })
    }
    if (motionPreference.matches) {
      finish()
      return
    }
    const from = window.scrollY
    const start = performance.now()
    let frame = 0
    const inputs = ['wheel', 'touchstart', 'keydown'] as const

    function cleanup() {
      cancelAnimationFrame(frame)
      inputs.forEach((input) => window.removeEventListener(input, cancel))
      pending.current = undefined
    }

    function cancel() {
      cleanup()
      setReplaying(false)
    }

    function step(now: number) {
      const t = Math.min(1, (now - start) / 1600)
      if (t >= 1) {
        finish()
        cancel()
        return
      }
      window.scrollTo(0, from * (1 - eased(t)))
      frame = requestAnimationFrame(step)
    }

    pending.current = cleanup
    inputs.forEach((input) => window.addEventListener(input, cancel, { passive: true }))
    setReplaying(true)
    frame = requestAnimationFrame(step)
  }
  return { replaying, replay }
}
