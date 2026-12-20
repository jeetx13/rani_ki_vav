import { gateCopy, hudCopy } from '../content/copy'
import type { CSSProperties } from 'react'

type GateProps = {
  onDescend: (lite?: boolean) => void
  ready: boolean
  leaving: boolean
  progress?: number
  soundOn?: boolean
  onToggleSound?: () => void
}

export default function Gate({ onDescend, ready, leaving, progress = 0, soundOn = true, onToggleSound }: GateProps) {
  return (
    <section className={`gate${ready ? ' gate--live' : ''}${leaving ? ' gate--leaving' : ''}`} aria-labelledby="gate-title">
      <div className="gate__shaft" aria-hidden="true" />
      <div className="gate__threshold" aria-hidden="true" />
      <div className="gate__content">
        <h1 id="gate-title">{gateCopy.title}</h1>
        <p className="gate__subtitle">{gateCopy.subtitle}</p>
        <div className="gate__actions">
          <button
            className="gate__button"
            onClick={() => onDescend()}
            tabIndex={leaving ? -1 : undefined}
            disabled={!ready}
          >
            {!ready && <span className="gate__spinner" aria-hidden="true"
              data-progress={progress > 0} style={{ '--warmup-progress': `${progress * 100}%` } as CSSProperties} />}
            {ready ? gateCopy.descend : gateCopy.preparing}
          </button>
        </div>
        <p className="gate__hint">{gateCopy.hint}</p>
      </div>
      <footer className="gate__footer">
        <div className="gate__alternatives">
          <button type="button" aria-pressed={soundOn} disabled={leaving} onClick={onToggleSound}>{hudCopy.sound}</button>
          <div className="gate__quality">
            <span>{gateCopy.quality}</span>
            <button type="button" onClick={() => onDescend(true)} disabled={!ready || leaving}>{gateCopy.lite}</button>
          </div>
          <a href="#reading" tabIndex={leaving ? -1 : undefined}>{gateCopy.reading}</a>
        </div>
        <p className="gate__note">{gateCopy.note}</p>
      </footer>
    </section>
  )
}
