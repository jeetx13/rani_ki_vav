import { useEffect, useState } from 'react'
import { scrollRange } from './progress'
import { useStore } from './store'
import { motionPreference } from './useScrollProgress'

const slowStart = 0.44
const slowEnd = 0.62
const slowSpeed = 0.4
const slowTime = (slowEnd - slowStart) / slowSpeed
const weightedLength = slowStart + slowTime + 1 - slowEnd

function autoProgress(t: number) {
  // Ease the first and last 6% of the run, keeping the middle at a steady pace.
  const edge = 0.06
  const distance = t < edge
    ? t * t / (2 * edge)
    : t > 1 - edge ? 1 - edge - (1 - t) ** 2 / (2 * edge) : t - edge / 2
  const weighted = distance / (1 - edge) * weightedLength
  if (weighted < slowStart) return weighted
  if (weighted < slowStart + slowTime) return slowStart + (weighted - slowStart) * slowSpeed
  return Math.min(1, slowEnd + weighted - slowStart - slowTime)
}

function timeAt(progress: number) {
  let from = 0
  let to = 1
  for (let step = 0; step < 20; step++) {
    const mid = (from + to) / 2
    if (autoProgress(mid) < progress) from = mid
    else to = mid
  }
  return (from + to) / 2
}

export function useAutoDescent(startAutomatically: boolean) {
  const [active, setActive] = useState(startAutomatically && !motionPreference.matches)
  const [reduced, setReduced] = useState(motionPreference.matches)

  useEffect(() => {
    function change() {
      setReduced(motionPreference.matches)
      if (motionPreference.matches) setActive(false)
    }
    motionPreference.addEventListener('change', change)
    return () => motionPreference.removeEventListener('change', change)
  }, [])

  useEffect(() => {
    if (!active || reduced) return
    const initial = useStore.getState().progress
    const start = performance.now() - timeAt(initial) * 75_000
    let frame = 0

    function stop() {
      cancelAnimationFrame(frame)
      setActive(false)
    }

    function cancel(event: Event) {
      if (event instanceof KeyboardEvent && (event.key === 'Enter' || event.key === ' ') &&
        event.target instanceof HTMLElement && event.target.hasAttribute('data-auto-button')) return
      stop()
    }

    function step(now: number) {
      if (useStore.getState().interactionPaused) { stop(); return }
      const t = Math.min(1, (now - start) / 75_000)
      window.scrollTo(0, scrollRange() * Math.max(initial, autoProgress(t)))
      if (t < 1) frame = requestAnimationFrame(step)
      else stop()
    }

    frame = requestAnimationFrame(step)
    const cancelEvents = ['wheel', 'touchstart', 'keydown'] as const
    cancelEvents.forEach((event) => window.addEventListener(event, cancel, { passive: true }))
    const unsubscribe = useStore.subscribe(({ activeNiche }) => {
      if (activeNiche !== null) stop()
    })
    return () => {
      cancelAnimationFrame(frame)
      unsubscribe()
      cancelEvents.forEach((event) => window.removeEventListener(event, cancel))
    }
  }, [active, reduced])

  return { active, reduced, stop: () => setActive(false), toggle: () => setActive((current) => !current) }
}
