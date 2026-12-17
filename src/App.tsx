import {
  Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState, type ReactNode,
} from 'react'
import { playDescentTone, setDescentMuted } from './audio/engine'
import { gateCopy } from './content/copy'
import { initialQuality } from './lib/quality'
import { debug, initDebug, skipGate, syncDebugScroll } from './state/debug'
import { useStore } from './state/store'
import { motionPreference, useScrollProgress } from './state/useScrollProgress'
import Gate from './ui/Gate'
import Hud from './ui/Hud'
import ListView from './ui/ListView'

let sceneRequest: Promise<typeof import('./scene/Scene')> | undefined
const loadScene = () => (sceneRequest ??= import('./scene/Scene'))
const Scene = lazy(loadScene)

class SceneBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onUnavailable()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

const initialMode = window.location.hash === '#reading' ? 'reading' : skipGate ? 'experience' : 'gate'
const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
useStore.setState({ mode: initialMode, quality: initialQuality(navigator.hardwareConcurrency, deviceMemory) })

export default function App() {
  const mode = useStore((state) => state.mode)
  const interactionPaused = useStore((state) => state.interactionPaused)
  const [ready, setReady] = useState(false)
  const [showGate, setShowGate] = useState(!skipGate)
  const [canScroll, setCanScroll] = useState(skipGate)
  const [readingFade, setReadingFade] = useState(false)
  const [fallback, setFallback] = useState(false)
  const inExperience = mode === 'experience'

  useScrollProgress(inExperience && canScroll && !readingFade && !interactionPaused)

  const onUnavailable = useCallback(() => {
    setFallback(true)
    setDescentMuted(true)
    useStore.setState({ mode: 'reading', audioOn: false })
  }, [])

  useLayoutEffect(() => {
    initDebug()
  }, [])

  useLayoutEffect(() => {
    const lock = inExperience && (!canScroll || readingFade)
    document.documentElement.classList.toggle('scroll-locked', lock)
    if (inExperience && canScroll && !readingFade) syncDebugScroll()
    return () => document.documentElement.classList.remove('scroll-locked')
  }, [inExperience, canScroll, readingFade])

  useEffect(() => {
    if (mode === 'reading') return
    let alive = true
    let frame = requestAnimationFrame(() => {
      // Allow the HTML Gate a paint before asking for the 3D bundle.
      frame = requestAnimationFrame(() => {
        void loadScene().then(() => {
          if (alive) setReady(true)
        }, () => {
          if (alive) onUnavailable()
        })
      })
    })
    return () => {
      alive = false
      cancelAnimationFrame(frame)
    }
  }, [mode, onUnavailable])

  useEffect(() => {
    if (!inExperience || !showGate) return
    const reduced = motionPreference.matches
    const scrollTimer = window.setTimeout(() => setCanScroll(true), reduced ? 0 : 600)
    const gateTimer = window.setTimeout(() => setShowGate(false), reduced ? 0 : 700)
    return () => {
      window.clearTimeout(scrollTimer)
      window.clearTimeout(gateTimer)
    }
  }, [inExperience, showGate])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    function onHashChange() {
      clearTimeout(timer)
      if (window.location.hash === '#reading') {
        if (inExperience && !motionPreference.matches) {
          setReadingFade(true)
          timer = setTimeout(openReading, 300)
        } else {
          openReading()
        }
      } else if (mode === 'reading') {
        setFallback(false)
        setReadingFade(false)
        setShowGate(true)
        setCanScroll(false)
        window.scrollTo(0, 0)
        useStore.setState({ mode: 'gate', progress: 0, smooth: 0, depth: 0, maxDepth: 0, captionId: null })
      } else {
        setReadingFade(false)
      }
    }

    function openReading() {
      setDescentMuted(true)
      setReadingFade(false)
      useStore.setState({ mode: 'reading', audioOn: false })
      window.scrollTo(0, 0)
    }

    window.addEventListener('hashchange', onHashChange)
    return () => {
      window.removeEventListener('hashchange', onHashChange)
      clearTimeout(timer)
    }
  }, [mode, inExperience])

  function descend(lite = false) {
    if (!ready || inExperience) return
    if (lite) useStore.setState({ quality: 'lite' })
    setDescentMuted(false)
    void playDescentTone()
    useStore.setState({ mode: 'experience', audioOn: true })
  }

  if (mode === 'reading') return <ListView fallback={fallback} />

  return (
    <main id="scroll" className={inExperience ? 'descent' : undefined} aria-label={gateCopy.title}>
      {inExperience && (
        <div className={`descent__experience${readingFade ? ' descent__experience--leaving' : ''}`}>
          <div className="descent__stage" aria-hidden="true">
            {ready && (
              <SceneBoundary onUnavailable={onUnavailable}>
                <Suspense fallback={null}>
                  <Scene debug={debug} onUnavailable={onUnavailable} />
                </Suspense>
              </SceneBoundary>
            )}
          </div>
          {ready && canScroll && <Hud focusOnMount={!skipGate} />}
        </div>
      )}
      {showGate && <Gate onDescend={descend} ready={ready} leaving={inExperience} />}
      {readingFade && <ListView fallback={false} overlay />}
    </main>
  )
}
