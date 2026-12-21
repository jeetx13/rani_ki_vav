import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { nicheCards } from '../content/copy'
import { getSun } from '../lib/sun'
import { hotspotProjection } from '../state/hotspotProjection'
import { useStore } from '../state/store'

export default function Hotspots({ onOpen }: { onOpen: (index: number) => void }) {
  const visible = useSyncExternalStore(hotspotProjection.subscribe, hotspotProjection.indices)
  const buttons = useRef(new Map<number, HTMLButtonElement>())
  const selected = useStore((state) => getSun(state.sun).niche)

  useLayoutEffect(() => {
    function position() {
      for (const { index, x, y } of hotspotProjection.snapshot()) {
        const button = buttons.current.get(index)
        if (button) button.style.transform = `translate3d(${x}px, ${y}px, 0)`
      }
    }
    position()
    return hotspotProjection.subscribe(position)
  }, [])

  return (
    <div className="hotspots">
      {visible.map((index) => (
        <button key={index} type="button" data-niche={index + 1} data-highlighted={index + 1 === selected}
          className="hotspot" ref={(node) => {
            if (!node) { buttons.current.delete(index); return }
            buttons.current.set(index, node)
            const point = hotspotProjection.snapshot().find(item => item.index === index)
            if (point) node.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`
          }} aria-label={nicheCards[index].title}
          onClick={() => onOpen(index + 1)}>
          <span aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
