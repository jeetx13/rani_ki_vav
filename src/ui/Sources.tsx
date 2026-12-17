import { closingCopy } from '../content/copy'
import { sourceCredits } from '../content/sources'

export default function Sources() {
  return (
    <>
      <h2 id="info-heading">{closingCopy.buttons[1]}</h2>
      <ul className="source-credits">
        {sourceCredits.map(({ organization, title, url, note, license, licenseUrl }) => (
          <li key={organization}>
            <p>{organization}</p>
            <a href={url} target="_blank" rel="noreferrer">{title}</a>
            <p>{note ? `${note} ` : ''}<a href={licenseUrl} target="_blank" rel="noreferrer">{license}</a></p>
          </li>
        ))}
      </ul>
    </>
  )
}
