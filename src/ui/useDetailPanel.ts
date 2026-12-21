import { useEffect, useRef, useState } from 'react'
import { useStore } from '../state/store'

type Panel = 'niche' | 'sources' | 'about' | 'share' | 'photo'

export function useDetailPanel() {
  const [panel, setPanel] = useState<Panel | null>(null)
  const origin = useRef<{ scrollY: number; focus: HTMLElement | null }>()
  const activeNiche = useStore((state) => state.activeNiche)

  function open(next: Panel, index: number | null = null) {
    if (!origin.current) {
      origin.current = { scrollY: window.scrollY, focus: document.activeElement as HTMLElement | null }
      document.documentElement.classList.add('detail-open')
      document.documentElement.classList.add('canvas-idle')
      useStore.setState({ interactionPaused: true, activeNiche: index })
      if (index !== null && /Android/i.test(navigator.userAgent)) navigator.vibrate?.(8)
    }
    setPanel(next)
  }

  function close() {
    const saved = origin.current
    origin.current = undefined
    document.documentElement.classList.remove('detail-open')
    document.documentElement.classList.remove('canvas-idle')
    if (saved) window.scrollTo(0, saved.scrollY)
    useStore.setState({ interactionPaused: false, activeNiche: null })
    setPanel(null)
    if (saved) requestAnimationFrame(() => saved.focus?.focus({ preventScroll: true }))
  }

  useEffect(() => () => {
    if (!origin.current) return
    document.documentElement.classList.remove('detail-open')
    document.documentElement.classList.remove('canvas-idle')
    useStore.setState({ interactionPaused: false, activeNiche: null })
  }, [])

  return { panel, activeNiche, open, close }
}
