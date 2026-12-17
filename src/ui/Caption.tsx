import { useState, type CSSProperties } from 'react'
import { captions } from '../content/copy'
import { useStore } from '../state/store'

type Line = (typeof captions)[number]

export default function Caption() {
  const id = useStore((state) => state.captionId)
  const active = captions.find((caption) => caption.id === id)
  const [previous, setPrevious] = useState<Line>()

  // Keep a departing line just long enough to fade out. A new line replaces it immediately.
  if (active && active !== previous) setPrevious(active)
  const line = active ?? previous
  const Text = line && 'hint' in line ? 'h2' : 'p'

  return (
    <div className="caption" aria-live="polite" aria-atomic="true">
      {line && (
        <div
          key={line.id}
          className={`caption__line${active ? '' : ' caption__line--leaving'}`}
          aria-hidden={!active}
          onAnimationEnd={(event) => {
            if (!active && event.target === event.currentTarget) setPrevious(undefined)
          }}
        >
          <Text className="caption__words">
            {line.text.split(' ').map((word, index, words) => (
              <span key={index} style={{ '--word': index } as CSSProperties}>
                {word}{index < words.length - 1 ? ' ' : ''}
              </span>
            ))}
          </Text>
          {'hint' in line && <p className="caption__hint">{line.hint}</p>}
        </div>
      )}
    </div>
  )
}
