import { nicheCards } from '../content/copy'

export default function NicheCard({ index, onSource }: { index: number; onSource: () => void }) {
  const card = nicheCards[index - 1]

  return (
    <>
      <h2 id="info-heading">{card.title}</h2>
      <p>{card.body}</p>
      <a className="info-panel__link" href="#sources" data-niche-source
        onClick={(event) => { event.preventDefault(); onSource() }}>{card.source}</a>
    </>
  )
}
