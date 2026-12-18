import { useEffect, useRef, useState } from 'react'
import { setDescentMuted } from '../audio/engine'
import { gateCopy, hudCopy } from '../content/copy'
import { autoplay, skipGate } from '../state/debug'
import { useStore } from '../state/store'
import { useAutoDescent } from '../state/useAutoDescent'
import { useReplay } from '../state/useReplay'
import About from './About'
import AudioHud from './AudioHud'
import Caption from './Caption'
import Closing from './Closing'
import DepthRuler from './DepthRuler'
import Icon from './Icon'
import Hotspots from './Hotspots'
import InfoPanel from './InfoPanel'
import NicheCard from './NicheCard'
import ShareModal from './ShareModal'
import Sources from './Sources'
import SunSlider from './SunSlider'
import { useDetailPanel } from './useDetailPanel'
import '../styles/hud.css'

export default function Hud({ active, focusOnMount }: { active: boolean; focusOnMount: boolean }) {
  const audioOn = useStore((state) => state.audioOn)
  const grade = useStore(({ smooth }) => smooth < .087 ? 'plateau' : 'inside')
  const auto = useAutoDescent(autoplay, active)
  const { replaying, replay } = useReplay()
  const detail = useDetailPanel()
  const heading = useRef<HTMLDivElement>(null)
  const [scrollHint, setScrollHint] = useState(true)

  useEffect(() => {
    if (!active) return
    if (focusOnMount) heading.current?.focus({ preventScroll: true })
    let timer: ReturnType<typeof setTimeout> | undefined
    function scrolled() {
      if (!useStore.getState().progress && !window.scrollY) return
      window.removeEventListener('scroll', scrolled)
      timer = setTimeout(() => setScrollHint(false), 4000)
    }
    window.addEventListener('scroll', scrolled, { passive: true })
    return () => {
      window.removeEventListener('scroll', scrolled)
      clearTimeout(timer)
    }
  }, [active, focusOnMount])

  function toggleSound() {
    setDescentMuted(audioOn)
    useStore.setState({ audioOn: !audioOn })
  }

  return (
    <div className="hud" data-grade={grade}>
      <div className="hud__scrim" aria-hidden="true" />
      <div className="hud__wordmark hud__enter" tabIndex={-1} ref={heading}>{hudCopy.wordmark}</div>
      <div className="hud__tools hud__enter">
        <button className="hud__icon hud__auto" type="button" aria-label={hudCopy.auto} data-auto-button
          aria-pressed={auto.active} disabled={auto.reduced} onClick={auto.toggle}>
          <Icon><path d="M8 5.5v13l10-6.5Z" /><path d="M4 8v8" /></Icon>
        </button>
        <button className="hud__icon hud__sound" type="button" aria-label={hudCopy.sound}
          aria-pressed={audioOn} onClick={toggleSound}>
          <Icon><path d="M3 9v6h4l5 4V5L7 9H3Z" /><path className="hud__sound-on" d="M15 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10" /><path className="hud__sound-off" d="m16 10 5 5m0-5-5 5" /></Icon>
        </button>
        <a className="hud__icon" href="#reading" aria-label={gateCopy.reading} onClick={auto.stop}>
          <Icon><path d="M12 6.5c-2-2-5-2.5-9-2v13c4-.5 7 0 9 2 2-2 5-2.5 9-2v-13c-4-.5-7 0-9 2Zm0 0v13" /></Icon>
        </a>
      </div>
      <div className="hud__depth hud__enter"><DepthRuler /></div>
      <Hotspots onOpen={(index) => detail.open('niche', index)} />
      <Caption />
      <AudioHud />
      <Closing replaying={replaying} onSources={() => detail.open('sources')} onAbout={() => detail.open('about')}
        onShare={() => detail.open('share')}
        onReplay={() => { auto.stop(); heading.current?.focus({ preventScroll: true }); replay() }} />
      <div className="hud__sun hud__enter"><SunSlider showHint={active && !skipGate} /></div>
      <div className="hud__scroll hud__enter" aria-hidden="true">
        <div data-visible={scrollHint}><Icon><path d="M12 4v15m-5-5 5 5 5-5" /></Icon></div>
      </div>
      {detail.panel && (
        <InfoPanel kind={detail.panel} onClose={detail.close}
          onBack={detail.panel === 'sources' && detail.activeNiche !== null ? () => detail.open('niche') : undefined}>
          {detail.panel === 'niche' && detail.activeNiche !== null && (
            <NicheCard index={detail.activeNiche} onSource={() => detail.open('sources')} />
          )}
          {detail.panel === 'sources' && <Sources />}
          {detail.panel === 'about' && <About />}
          {detail.panel === 'share' && <ShareModal />}
        </InfoPanel>
      )}
    </div>
  )
}
