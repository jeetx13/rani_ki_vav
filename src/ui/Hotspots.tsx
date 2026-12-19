import { useSyncExternalStore } from 'react'
import { nicheCards } from '../content/copy'
import { getSun } from '../lib/sun'
import { hotspotProjection } from '../state/hotspotProjection'
import { useStore } from '../state/store'

export default function Hotspots({ onOpen }: { onOpen: (index: number) => void }) {
  const visible = useSyncExternalStore(hotspotProjection.subscribe, hotspotProjection.snapshot)
  const selected = useStore((state) => getSun(state.sun).niche)

  return (
    <div className="hotspots">
      {visible.map(({ index, x, y }) => (
        <button key={index} type="button" data-niche={index + 1} data-highlighted={index + 1 === selected}
          className="hotspot" style={{ transform: `translate3d(${x}px, ${y}px, 0)` }} aria-label={nicheCards[index].title}
          onClick={() => onOpen(index + 1)}>
          <span aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
