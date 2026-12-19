import { useEffect, useState } from 'react'
import { autoProgress, autoTimeAt } from '../lib/autoDescent'
import { scrollRange, updateProgress } from './progress'
import { useStore } from './store'
import { motionPreference } from './useScrollProgress'

export function useAutoDescent(startAutomatically: boolean, enabled = true, fromStart = false) {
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
    if (!enabled || !active || reduced) return
    const initial = fromStart ? 0 : useStore.getState().progress
    if (fromStart) {
      window.scrollTo(0, 0)
      updateProgress(0, 0)
      useStore.setState({ maxDepth: 0 })
    }
    const start = performance.now() - autoTimeAt(initial) * 75_000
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
  }, [active, enabled, reduced, fromStart])

  return { active, reduced, start: () => setActive(true), stop: () => setActive(false), toggle: () => setActive((current) => !current) }
}
