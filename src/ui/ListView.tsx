import { useLayoutEffect, useRef } from 'react'
import { captions, closingCopy, gateCopy, nicheCards, readingActs, statusCopy } from '../content/copy'
import { factNotes } from '../content/facts'
import Sources from './Sources'
import '../styles/reading.css'

export default function ListView({ fallback, overlay }: { fallback?: keyof typeof statusCopy; overlay: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const illustration = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    let alive = true
    void import('../lib/shareCard').then(({ drawSection, sectionLayout }) => {
      const ctx = alive ? illustration.current?.getContext('2d') : null
      if (ctx) drawSection(ctx, sectionLayout(20, 30, 10, 0), false)
    })
    return () => { alive = false }
  }, [])

  useLayoutEffect(() => {
    if (overlay) return
    const sources = window.location.hash === '#reading-sources' && document.getElementById('reading-sources')
    if (sources) {
      sources.focus()
      sources.scrollIntoView()
    } else {
      heading.current?.focus({ preventScroll: true })
    }
  }, [overlay])

  return (
    <main id="reading" className={overlay ? 'reading reading--overlay' : 'reading'} aria-labelledby="reading-title">
      <header className="reading__hero">
        <div className="reading__hero-inner">
          <div>
            <p className="reading__label">{gateCopy.reading}</p>
            <h1 id="reading-title" tabIndex={-1} ref={heading}>{gateCopy.title}</h1>
            <p className="reading__subtitle">{gateCopy.subtitle}</p>
            {fallback && <p role="status">{statusCopy[fallback]}</p>}
            <p className="reading__note">{gateCopy.note}</p>
            <a className="reading__replay" href="#gate">{closingCopy.buttons[3]}</a>
          </div>
          <canvas ref={illustration} width={790} height={380} aria-hidden="true" />
        </div>
      </header>
      <div className="reading__content">
        {readingActs.map(({ name, lines, facts }, i) => (
          <section className="reading__act" aria-labelledby={`act-${i}`} key={name}>
            <header><h2 id={`act-${i}`}>{name}</h2></header>
            <div>
              {captions.filter(({ id }) => lines.some((line) => line === id)).map((line) => (
                <p className="reading__caption" key={line.id}>{line.text}</p>
              ))}
              {i === 2 && <ul className="reading__niches">{nicheCards.map(({ title, body, source }) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{body}</p>
                  <a href="#reading-sources" aria-label={`${source} – ${title}`}>{source}</a>
                </li>
              ))}</ul>}
              {i === 4 && (
                <>
                  <h3>{closingCopy.heading}</h3>
                  <p>{closingCopy.body}</p>
                  <p>{closingCopy.finePrint}</p>
                </>
              )}
              <div className="reading__notes">
                {facts.map((id) => <p key={id}>{factNotes[id]}</p>)}
              </div>
            </div>
          </section>
        ))}
        <section className="reading__act reading__sources" aria-labelledby="reading-sources">
          <Sources headingId="reading-sources" focusable />
        </section>
      </div>
    </main>
  )
}
