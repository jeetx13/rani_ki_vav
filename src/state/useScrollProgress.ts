import { useEffect } from 'react'
import { damp } from '../lib/damp'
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

    function tick(time: number) {
      frame = 0
      if (hasDebugScrollPosition() || useStore.getState().interactionPaused) return
      const range = scrollRange()
      const progress = range ? Math.min(1, Math.max(0, window.scrollY / range)) : 0
      const { smooth } = useStore.getState()
      const dt = previousTime ? Math.min(0.05, (time - previousTime) / 1000) : 1 / 60
      const reduced = motionPreference.matches
      const atTarget = reduced || Math.abs(progress - smooth) < 0.0001
      const pose = reduced ? stillAt(progress) : atTarget ? progress : damp(smooth, progress, dt, 6)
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
