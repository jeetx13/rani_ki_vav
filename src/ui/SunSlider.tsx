import { useEffect, useState, type CSSProperties } from 'react'
import { hudCopy } from '../content/copy'
import { useStore } from '../state/store'
import Icon from './Icon'

let hasShownHint = false

export default function SunSlider({ showHint }: { showHint: boolean }) {
  const sun = useStore((state) => state.sun)
  const [hint, setHint] = useState(showHint && !hasShownHint)

  useEffect(() => { setHint(showHint && !hasShownHint) }, [showHint])

  useEffect(() => {
    if (!hint) return
    const hide = window.setTimeout(() => {
      hasShownHint = true
      setHint(false)
    }, 4000)
    return () => clearTimeout(hide)
  }, [hint])

  return (
    <div className="sun-slider">
      {showHint && <p className="sun-slider__hint" hidden={!hint && !hasShownHint}
        data-visible={hint} aria-hidden={!hint}>{hudCopy.sunHint}</p>}
      <label htmlFor="sun">{hudCopy.slider}</label>
      <div className="sun-slider__control">
        <Icon>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </Icon>
        <input
          id="sun"
          type="range"
          min="0"
          max="100"
          step="any"
          value={sun}
          onChange={(event) => useStore.setState({ sun: Number(event.currentTarget.value) })}
          style={{ '--fill': `${sun}%` } as CSSProperties}
        />
      </div>
    </div>
  )
}
