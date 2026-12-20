import { useEffect } from 'react'
import { dampScroll } from '../lib/damp'
import { stillAt } from '../lib/stills'
import { createWheelSmooth, wheelDelta, wheelInOverlay } from '../lib/wheelSmooth'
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
    const wheel = createWheelSmooth()
    const finePointer = window.matchMedia('(pointer: fine)')
    let lastWheelScroll = window.scrollY

    function tick(time: number) {
      frame = 0
      if ((!wheel.active && hasDebugScrollPosition()) || useStore.getState().interactionPaused) return
      const range = scrollRange()
      const { smooth } = useStore.getState()
      const dt = previousTime ? Math.min(0.1, (time - previousTime) / 1000) : 1 / 60
      if (wheel.active && (motionPreference.matches || !finePointer.matches || Math.abs(window.scrollY - lastWheelScroll) > 1)) wheel.cancel()
      const wheelPosition = wheel.step(window.scrollY, range, dt)
      if (wheelPosition !== null) {
        window.scrollTo(0, wheelPosition)
        lastWheelScroll = window.scrollY
      }
      const progress = range ? Math.min(1, Math.max(0, window.scrollY / range)) : 0
      const velocity = (progress - previousTarget) / Math.max(dt, 1 / 120)
      if (progress !== previousTarget) stepSize = Math.abs(progress - smooth)
      previousTarget = progress
      const reduced = motionPreference.matches
      const atTarget = reduced || Math.abs(progress - smooth) < 0.0001
      // Wheel steps already use the camera's damping curve. A second filter
      // would lag the camera behind the eased native document position.
      const pose = reduced ? stillAt(progress) : wheelPosition !== null || atTarget ? progress : dampScroll(smooth, progress, dt, velocity, stepSize)
      updateProgress(progress, pose, reduced ? pose : progress)
      if (wheel.active || (!atTarget && wheelPosition === null)) {
        previousTime = time
        frame = requestAnimationFrame(tick)
      }
    }

    function requestUpdate() {
      if (frame) return
      previousTime = 0
      frame = requestAnimationFrame(tick)
    }

    function onWheel(event: WheelEvent) {
      if (motionPreference.matches || !finePointer.matches || event.defaultPrevented || !event.cancelable || event.ctrlKey || event.shiftKey ||
          Math.abs(event.deltaX) > Math.abs(event.deltaY) || wheelInOverlay(event)) return
      const range = scrollRange()
      if (!range || useStore.getState().interactionPaused) return
      const current = window.scrollY
      // Finish any in-flight native keyboard or touch damping before taking
      // over a wheel sequence, so the first wheel frame cannot snap the pose.
      if (!wheel.active && Math.abs(useStore.getState().smooth - current / range) > .002) return
      const mode = event.deltaMode
      const delta = wheelDelta(event.deltaY, mode, window.innerHeight)
      if (!delta) return
      event.preventDefault()
      lastWheelScroll = current
      wheel.add(current, delta, range)
      requestUpdate()
    }

    function updateWheelListener() {
      wheel.cancel()
      window.removeEventListener('wheel', onWheel)
      if (finePointer.matches && !motionPreference.matches) window.addEventListener('wheel', onWheel, { passive: false })
      requestUpdate()
    }

    const cancelEvents = ['touchstart', 'keydown', 'pointerdown'] as const
    window.addEventListener('scroll', requestUpdate, { passive: true })
    window.addEventListener('resize', requestUpdate, { passive: true })
    cancelEvents.forEach(event => window.addEventListener(event, wheel.cancel, { passive: true }))
    finePointer.addEventListener('change', updateWheelListener)
    motionPreference.addEventListener('change', updateWheelListener)
    updateWheelListener()
    return () => {
      window.removeEventListener('scroll', requestUpdate)
      window.removeEventListener('resize', requestUpdate)
      window.removeEventListener('wheel', onWheel)
      cancelEvents.forEach(event => window.removeEventListener(event, wheel.cancel))
      finePointer.removeEventListener('change', updateWheelListener)
      motionPreference.removeEventListener('change', updateWheelListener)
      cancelAnimationFrame(frame)
    }
  }, [enabled])
}
