import { gateCopy } from '../content/copy'

type GateProps = {
  onDescend: () => void
  preparing?: boolean
  failed?: boolean
}

export default function Gate({ onDescend, preparing, failed }: GateProps) {
  return (
    <main id="scroll" className="gate">
      <div className="gate__shaft" aria-hidden="true" />
      <div className="gate__threshold" aria-hidden="true" />
      <div className="gate__content">
        <h1>{gateCopy.title}</h1>
        <p className="gate__subtitle">{gateCopy.subtitle}</p>
        <button className="gate__button" onClick={onDescend} disabled={preparing}>
          {preparing && <span className="gate__spinner" aria-hidden="true" />}
          {preparing ? gateCopy.preparing : gateCopy.descend}
        </button>
        <p className="gate__hint" role="status">
          {failed ? 'The descent could not load. Try again.' : gateCopy.hint}
        </p>
      </div>
      <p className="gate__note">{gateCopy.note}</p>
    </main>
  )
}
