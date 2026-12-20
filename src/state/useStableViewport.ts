import { useLayoutEffect, type RefObject } from 'react'

// A mobile toolbar may change the visual viewport without changing its large viewport.
// Keep the fixed WebGL stage at the large height and only commit major geometry changes.
export function useStableViewport(stage: RefObject<HTMLDivElement>, enabled: boolean) {
  useLayoutEffect(() => {
    const node = stage.current
    if (!node || !enabled || !window.matchMedia('(pointer: coarse)').matches) return
    let width = window.innerWidth
    let height = Math.round(node.getBoundingClientRect().height)
    let timer = 0
    node.style.setProperty('--stage-height', `${height}px`)

    function resize() {
      window.clearTimeout(timer)
      if (width !== window.innerWidth || Math.abs(window.innerHeight - height) >= 120) {
        width = window.innerWidth
        node!.style.removeProperty('--stage-height')
        height = Math.round(node!.getBoundingClientRect().height)
        node!.style.setProperty('--stage-height', `${height}px`)
        return
      }
      timer = window.setTimeout(() => {
        if (window.innerHeight <= height) return
        height = window.innerHeight
        node!.style.setProperty('--stage-height', `${height}px`)
      }, 150)
    }

    window.addEventListener('resize', resize, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', resize)
      node.style.removeProperty('--stage-height')
    }
  }, [stage, enabled])
}
