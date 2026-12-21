import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { captions, closingCopy, gateCopy, nicheCards, readingActs, statusCopy } from '../content/copy'
import { factNotes } from '../content/facts'
import Sources from './Sources'
import '../styles/reading.css'

export default function ListView({ fallback, overlay }: { fallback?: keyof typeof statusCopy; overlay: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const illustration = useRef<HTMLCanvasElement>(null)
  const progress = useRef<HTMLProgressElement>(null)
  const navigation = useRef<HTMLElement>(null)
  const activeActRef = useRef(0)
  const [activeAct, setActiveAct] = useState(0)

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
    const target = document.getElementById(window.location.hash.slice(1))
    if (target && target !== document.getElementById('reading')) {
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    } else {
      heading.current?.focus({ preventScroll: true })
    }
  }, [overlay])

  useEffect(() => {
    if (overlay) return
    const acts = [...document.querySelectorAll<HTMLElement>('.reading__act[data-act]')]
    let frame = 0
    let observer: IntersectionObserver | undefined
    function update() {
      frame = 0
      const range = document.documentElement.scrollHeight - window.innerHeight
      if (progress.current) progress.current.value = range > 0 ? Math.min(100, Math.max(0, window.scrollY / range * 100)) : 100
      if (!observer) updateAct()
    }
    function updateAct() {
      const line = (navigation.current?.getBoundingClientRect().height ?? 0) + 1
      let current = 0
      for (const [index, act] of acts.entries()) {
        if (act.getBoundingClientRect().top <= line) current = index
      }
      if (activeActRef.current !== current) {
        activeActRef.current = current
        setActiveAct(current)
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    function observe() {
      observer?.disconnect()
      if ('IntersectionObserver' in window) {
        const top = Math.min(window.innerHeight - 2, Math.ceil(navigation.current?.getBoundingClientRect().height ?? 0))
        observer = new IntersectionObserver(updateAct, {
          rootMargin: `-${top}px 0px -${window.innerHeight - top - 1}px 0px`,
        })
        acts.forEach(act => observer?.observe(act))
      }
      updateAct()
      schedule()
    }
    observe()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', observe)
    return () => {
      observer?.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', observe)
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
      <nav className="reading__navigation" aria-label={gateCopy.reading} ref={navigation}>
        <div className="reading__jump-links">
          {readingActs.map(({ name }, index) => (
            <a key={name} href={`#reading-act-${index}`} aria-current={activeAct === index ? 'location' : undefined}>{name}</a>
          ))}
          <a href="#reading-sources" aria-current={activeAct === readingActs.length ? 'location' : undefined}>{closingCopy.buttons[1]}</a>
        </div>
        <progress className="reading__progress" aria-label={gateCopy.readingProgress} max={100} value={0} ref={progress} />
      </nav>
      <div className="reading__content">
        {readingActs.map(({ name, lines, facts }, i) => (
          <section className="reading__act" aria-labelledby={`reading-act-${i}`} key={name} data-act={i}>
            <header><h2 id={`reading-act-${i}`} tabIndex={-1}>{name}</h2></header>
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
        <section className="reading__act reading__sources" aria-labelledby="reading-sources" data-act={readingActs.length}>
          <Sources headingId="reading-sources" focusable />
        </section>
      </div>
    </main>
  )
}
