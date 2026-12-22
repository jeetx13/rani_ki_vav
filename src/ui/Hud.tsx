import { useEffect, useRef, useState } from 'react'
import { setDescentMuted } from '../audio/engine'
import { gateCopy, hudCopy, premiumCopy } from '../content/copy'
import { autoplay, skipGate } from '../state/debug'
import { useStore } from '../state/store'
import { useAutoDescent } from '../state/useAutoDescent'
import { useReplay } from '../state/useReplay'
import About from './About'
import AudioHud from './AudioHud'
import Caption from './Caption'
import Closing from './Closing'
import CrossSection from './CrossSection'
import DepthRuler from './DepthRuler'
import Icon from './Icon'
import Hotspots from './Hotspots'
import InfoPanel from './InfoPanel'
import NicheCard from './NicheCard'
import PhotoModal from './PhotoModal'
import ShareModal from './ShareModal'
import Sources from './Sources'
import SunSlider from './SunSlider'
import { useDetailPanel } from './useDetailPanel'
import '../styles/hud.css'

export default function Hud({ active, focusOnMount }: { active: boolean; focusOnMount: boolean }) {
  const audioOn = useStore((state) => state.audioOn)
  const grade = useStore(({ smooth }) => smooth < .087 ? 'plateau' : 'inside')
  const [film, setFilm] = useState(false)
  const [sectionOpen, setSectionOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const auto = useAutoDescent(autoplay, active, film)
  const filmButton = useRef<HTMLButtonElement>(null)
  const moreButton = useRef<HTMLButtonElement>(null)
  const moreMenu = useRef<HTMLDivElement>(null)
  const toolsRef = useRef<HTMLDivElement>(null)
  const hud = useRef<HTMLDivElement>(null)
  const { replaying, replay } = useReplay()
  const detail = useDetailPanel()
  const heading = useRef<HTMLDivElement>(null)
  const [scrollHint, setScrollHint] = useState(true)

  useEffect(() => {
    if (film && !auto.active) {
      setFilm(false)
      requestAnimationFrame(() => (filmButton.current ?? moreButton.current)?.focus({ preventScroll: true }))
    }
  }, [film, auto.active])

  function startFilm() {
    setMoreOpen(false)
    setSectionOpen(false)
    setFilm(true)
    auto.start()
    hud.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!moreOpen) return
    moreMenu.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setMoreOpen(false)
      moreButton.current?.focus({ preventScroll: true })
    }
    function onPointerDown(event: PointerEvent) {
      if (toolsRef.current?.contains(event.target as Node)) return
      setMoreOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [moreOpen])

  useEffect(() => {
    if (!active) return
    if (focusOnMount) heading.current?.focus({ preventScroll: true })
    let timer: ReturnType<typeof setTimeout> | undefined
    function scrolled() {
      if (!useStore.getState().progress) return
      unsubscribe()
      timer = setTimeout(() => setScrollHint(false), 4000)
    }
    const unsubscribe = useStore.subscribe(scrolled)
    return () => {
      unsubscribe()
      clearTimeout(timer)
    }
  }, [active, focusOnMount])

  function toggleSound() {
    setDescentMuted(audioOn)
    useStore.setState({ audioOn: !audioOn })
  }

  return (
    <div className="hud" data-grade={grade} data-film={film} ref={hud} tabIndex={-1}>
      {film && <div className="film-bars" aria-hidden="true" />}
      <div className="hud__scrim" aria-hidden="true" />
      <div className="hud__wordmark hud__enter motion-stagger" tabIndex={-1} ref={heading}>{hudCopy.wordmark}</div>
      <div className="hud__tools hud__enter motion-stagger" ref={toolsRef}>
        <button className="hud__icon hud__auto" type="button" aria-label={hudCopy.auto} title={hudCopy.auto} data-auto-button
          aria-pressed={auto.active} disabled={auto.reduced} onClick={auto.toggle}>
          <Icon><path d="M8 5.5v13l10-6.5Z" /><path d="M4 8v8" /></Icon>
        </button>
        <button className="hud__icon hud__sound" type="button" aria-label={hudCopy.sound} title={hudCopy.sound}
          aria-pressed={audioOn} onClick={toggleSound}>
          <Icon><path d="M3 9v6h4l5 4V5L7 9H3Z" /><path className="hud__sound-on" d="M15 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10" /><path className="hud__sound-off" d="m16 10 5 5m0-5-5 5" /></Icon>
        </button>
        <a className="hud__icon" href="#reading" aria-label={gateCopy.reading} title={gateCopy.reading} onClick={auto.stop}>
          <Icon><path d="M12 6.5c-2-2-5-2.5-9-2v13c4-.5 7 0 9 2 2-2 5-2.5 9-2v-13c-4-.5-7 0-9 2Zm0 0v13" /></Icon>
        </a>
        <button ref={moreButton} className="hud__more" type="button" aria-expanded={moreOpen}
          aria-controls="hud-more-menu" onClick={() => setMoreOpen(open => !open)}>
          {premiumCopy.more}
        </button>
        {moreOpen && <div className="hud__more-menu" id="hud-more-menu" ref={moreMenu} role="group" aria-label={premiumCopy.more}>
          <button type="button" aria-expanded={sectionOpen}
            aria-controls={sectionOpen ? 'section-panel' : undefined}
            onClick={() => { setSectionOpen(open => !open); setMoreOpen(false) }}>{premiumCopy.section}</button>
          <button type="button" onClick={() => { auto.stop(); detail.open('photo'); setMoreOpen(false) }}>
            {premiumCopy.photo}
          </button>
          <button ref={filmButton} type="button" disabled={auto.reduced} aria-pressed={film} onClick={startFilm}>
            {premiumCopy.film}
          </button>
        </div>}
      </div>
      <div className="hud__depth hud__enter motion-stagger"><DepthRuler /></div>
      <Hotspots onOpen={(index) => detail.open('niche', index)} />
      <Caption />
      <AudioHud />
      <Closing replaying={replaying} onSources={() => detail.open('sources')} onAbout={() => detail.open('about')}
        onShare={() => detail.open('share')}
        onReplay={() => { auto.stop(); heading.current?.focus({ preventScroll: true }); replay() }} />
      <div className="hud__sun hud__enter motion-stagger"><SunSlider showHint={active && !skipGate} /></div>
      <div className="hud__scroll hud__enter motion-stagger" aria-hidden="true">
        <div data-visible={scrollHint}><Icon><path d="M12 4v15m-5-5 5 5 5-5" /></Icon></div>
      </div>
      {sectionOpen && <CrossSection />}
      {detail.panel && (
        <InfoPanel kind={detail.panel} onClose={detail.close}
          onBack={detail.panel === 'sources' && detail.activeNiche !== null ? () => detail.open('niche') : undefined}>
          {detail.panel === 'niche' && detail.activeNiche !== null && (
            <NicheCard index={detail.activeNiche} onSource={() => detail.open('sources')} />
          )}
          {detail.panel === 'sources' && <Sources />}
          {detail.panel === 'about' && <About />}
          {detail.panel === 'share' && <ShareModal />}
          {detail.panel === 'photo' && <PhotoModal />}
        </InfoPanel>
      )}
    </div>
  )
}
