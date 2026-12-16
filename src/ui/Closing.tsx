import { closingCopy, hudCopy } from '../content/copy'
import { useStore } from '../state/store'

export default function Closing() {
  const atEnd = useStore(({ smooth }) => smooth >= .97)
  const maxDepth = useStore((state) => Math.round(state.maxDepth))
  if (!atEnd) return null

  return (
    <section className="closing" aria-labelledby="closing-heading">
      <h2 id="closing-heading">{closingCopy.heading}</h2>
      <output aria-labelledby="closing-depth">{maxDepth} <span>M</span></output>
      <p id="closing-depth">{hudCopy.illustrativeDepth}</p>
    </section>
  )
}
