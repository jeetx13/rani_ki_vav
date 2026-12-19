import type { CSSProperties } from 'react'
import { hudCopy } from '../content/copy'
import { useStore } from '../state/store'

const ticks = [0, 5, 10, 15, 20, 25, 30]

export default function DepthRuler() {
  const depth = useStore((state) => state.depth)
  const label = hudCopy.illustrativeDepth

  return (
    <div className="depth-ruler">
      <div className="depth-ruler__readout">
        <span id="depth-label">{label}</span>
        <output aria-labelledby="depth-label" aria-live="off">{Math.round(depth)} <span>M</span></output>
      </div>
      <div className="depth-ruler__line" aria-hidden="true">
        {ticks.map((tick) => (
          <span
            className={`depth-ruler__tick${depth >= tick ? ' depth-ruler__tick--passed' : ''}`}
            key={tick}
            style={{ '--mark': `${tick / 30 * 100}%` } as CSSProperties}
          >
            <span>{tick}</span>
          </span>
        ))}
        <span className="depth-ruler__marker-track" style={{ '--mark': `${depth / 30 * 100}%` } as CSSProperties}>
          <span className="depth-ruler__marker" />
        </span>
      </div>
      <span className="depth-ruler__landmark depth-ruler__landmark--tank"
        data-reached={depth >= 22} aria-hidden={depth < 22}>{hudCopy.tank}</span>
      <span className="depth-ruler__landmark depth-ruler__landmark--shaft">{hudCopy.shaft}</span>
    </div>
  )
}
