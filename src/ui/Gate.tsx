import { gateCopy } from '../content/copy'

type GateProps = {
  onDescend: (lite?: boolean) => void
  ready: boolean
  leaving: boolean
}

export default function Gate({ onDescend, ready, leaving }: GateProps) {
  return (
    <section className={`gate${leaving ? ' gate--leaving' : ''}`} aria-labelledby="gate-title">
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
            {!ready && <span className="gate__spinner" aria-hidden="true" />}
            {ready ? gateCopy.descend : gateCopy.preparing}
          </button>
          <div className="gate__alternatives">
            <a href="#reading" tabIndex={leaving ? -1 : undefined}>{gateCopy.reading}</a>
            <button type="button" onClick={() => onDescend(true)} disabled={!ready || leaving}>
              {gateCopy.lite}
            </button>
          </div>
        </div>
        <p className="gate__hint">{gateCopy.hint}</p>
      </div>
      <p className="gate__note">{gateCopy.note}</p>
    </section>
  )
}
