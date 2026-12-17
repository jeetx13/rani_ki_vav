import { closingCopy, hudCopy } from '../content/copy'
import { useStore } from '../state/store'

export default function Closing({ replaying, onSources, onAbout, onReplay, onShare }: {
  replaying: boolean; onSources: () => void; onAbout: () => void; onReplay: () => void; onShare: () => void
}) {
  const atEnd = useStore(({ progress }) => progress >= .93)
  const maxDepth = useStore((state) => Math.round(state.maxDepth))
  if (!atEnd || replaying) return null

  return (
    <section className="closing" aria-labelledby="closing-heading">
      <div className="closing__intro">
        <h2 id="closing-heading">{closingCopy.heading}</h2>
        <div className="closing__depth">
          <output aria-labelledby="closing-depth">{maxDepth} <span>M</span></output>
          <p id="closing-depth">{hudCopy.illustrativeDepth}</p>
        </div>
      </div>
      <p className="closing__body">{closingCopy.body}</p>
      <p className="closing__note">{closingCopy.finePrint}</p>
      <div className="closing__actions">
        <button className="closing__share" type="button" onClick={onShare}>{closingCopy.buttons[0]}</button>
        <button type="button" onClick={onSources}>{closingCopy.buttons[1]}</button>
        <button type="button" onClick={onAbout}>{closingCopy.buttons[2]}</button>
        <button type="button" onClick={onReplay}>{closingCopy.buttons[3]}</button>
      </div>
    </section>
  )
}
