import { useEffect } from 'react'
import { hasDebugScrollPosition } from './debug'
import { scrollRange } from './progress'
import { useStore } from './store'

export const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')

export function useScrollProgress(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    function readTarget() {
      if (hasDebugScrollPosition() || useStore.getState().interactionPaused) return
      const range = scrollRange()
      const progress = range ? Math.min(1, Math.max(0, window.scrollY / range)) : 0
      const state = useStore.getState()
      if (state.progress !== progress) useStore.setState({ progress })
    }

    window.addEventListener('scroll', readTarget, { passive: true })
    window.addEventListener('resize', readTarget)
    motionPreference.addEventListener('change', readTarget)
    readTarget()
    return () => {
      window.removeEventListener('scroll', readTarget)
      window.removeEventListener('resize', readTarget)
      motionPreference.removeEventListener('change', readTarget)
    }
  }, [enabled])
}
