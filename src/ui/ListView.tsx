import { useEffect, useRef } from 'react'
import { closingCopy, gateCopy, statusCopy } from '../content/copy'

export default function ListView({ fallback, overlay = false }: { fallback: boolean; overlay?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const Container = overlay ? 'section' : 'main'

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  return (
    <Container id={overlay ? undefined : 'reading'} className={overlay ? 'reading reading--overlay' : 'reading'}>
      <div className="reading__content">
        <p className="reading__label">{gateCopy.reading}</p>
        <h1 tabIndex={-1} ref={heading}>{gateCopy.title}</h1>
        <p>{gateCopy.subtitle}</p>
        {fallback && <p role="status">{statusCopy.readingFallback}</p>}
        <p>{gateCopy.note}</p>
        <a className="gate__button" href="#gate">{closingCopy.buttons[3]}</a>
      </div>
    </Container>
  )
}
