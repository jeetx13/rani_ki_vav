import { useEffect } from 'react'
import { dampScroll } from '../lib/damp'
import { stillAt } from '../lib/stills'
import { hasDebugScrollPosition } from './debug'
import { scrollRange, updateProgress } from './progress'
import { useStore } from './store'

export const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')

export function useScrollProgress(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    let frame = 0
    let previousTime = 0
    let previousTarget = useStore.getState().progress
    let stepSize = Math.abs(previousTarget - useStore.getState().smooth)

    function tick(time: number) {
      frame = 0
      if (hasDebugScrollPosition() || useStore.getState().interactionPaused) return
      const range = scrollRange()
      const progress = range ? Math.min(1, Math.max(0, window.scrollY / range)) : 0
      const { smooth } = useStore.getState()
      // Slow frames still advance the camera by elapsed time, so it can
      // catch the current scroll position without a long trailing motion.
      const dt = previousTime ? Math.min(0.25, (time - previousTime) / 1000) : 1 / 60
      const velocity = (progress - previousTarget) / Math.max(dt, 1 / 120)
      if (progress !== previousTarget) stepSize = Math.abs(progress - smooth)
      previousTarget = progress
      const reduced = motionPreference.matches
      const atTarget = reduced || Math.abs(progress - smooth) < 0.0001
      const pose = reduced ? stillAt(progress) : atTarget ? progress : dampScroll(smooth, progress, dt, velocity, stepSize)
      updateProgress(progress, pose, reduced ? pose : progress)
      if (!atTarget) {
        previousTime = time
        frame = requestAnimationFrame(tick)
      }
    }

    function requestUpdate() {
      if (frame) return
      previousTime = 0
      frame = requestAnimationFrame(tick)
    }

    window.addEventListener('scroll', requestUpdate, { passive: true })
    window.addEventListener('resize', requestUpdate)
    motionPreference.addEventListener('change', requestUpdate)
    requestUpdate()
    return () => {
      window.removeEventListener('scroll', requestUpdate)
      window.removeEventListener('resize', requestUpdate)
      motionPreference.removeEventListener('change', requestUpdate)
      cancelAnimationFrame(frame)
    }
  }, [enabled])
}
