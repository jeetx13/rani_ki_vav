import { aboutCopy, closingCopy } from '../content/copy'

export default function About() {
  return (
    <>
      <h2 id="info-heading">{closingCopy.buttons[2]}</h2>
      <p>{aboutCopy}</p>
    </>
  )
}
