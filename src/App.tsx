import {
  Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode,
} from 'react'
import { startDescentAudio, setDescentMuted } from './audio/engine'
import { gateCopy, statusCopy } from './content/copy'
import { initialQuality } from './lib/quality'
import { motionDuration, transitionMode } from './lib/motion'
import { debug, initDebug, skipGate, syncDebugScroll } from './state/debug'
import { useStore } from './state/store'
import { motionPreference, useScrollProgress } from './state/useScrollProgress'
import Gate from './ui/Gate'

const ListView = lazy(() => import('./ui/ListView'))

let sceneRequest: Promise<typeof import('./scene/Scene')> | undefined
const loadScene = () => (sceneRequest ??= import('./scene/Scene'))
const Scene = lazy(loadScene)
let hudRequest: Promise<typeof import('./ui/Hud')> | undefined
const loadHud = () => (hudRequest ??= import('./ui/Hud'))
const Hud = lazy(loadHud)
let perfRuntime: typeof import('./lib/perf') | undefined

class SceneBoundary extends Component<{ children: ReactNode; onUnavailable: (error: Error) => void }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error) {
    this.props.onUnavailable(error)
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

const readingHash = () => /^#reading(?:-sources|-act-[0-4])?$/.test(window.location.hash)
const initialMode = readingHash() ? 'reading' : skipGate ? 'experience' : 'gate'
const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
const desktop = window.matchMedia('(min-width: 768px) and (pointer: fine)').matches
useStore.setState({ mode: initialMode, quality: initialQuality(navigator.hardwareConcurrency, deviceMemory, desktop) })

export default function App() {
  const mode = useStore((state) => state.mode)
  const interactionPaused = useStore((state) => state.interactionPaused)
  const [sceneLoaded, setSceneLoaded] = useState(false)
  const [ready, setReady] = useState(false)
  const [warmProgress, setWarmProgress] = useState(0)
  const [showGate, setShowGate] = useState(!skipGate)
  const [canScroll, setCanScroll] = useState(skipGate)
  const [readingFade, setReadingFade] = useState(false)
  const [gateSound, setGateSound] = useState(true)
  const [fallback, setFallback] = useState<keyof typeof statusCopy>()
  const restoreGateFocus = useRef(false)
  const inExperience = mode === 'experience'
  const liveGate = mode === 'gate' && ready
  const hudActive = inExperience && canScroll

  useScrollProgress(inExperience && canScroll && !readingFade && !interactionPaused)
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('perf') !== '1') return
    let alive = true
    let dispose: (() => void) | undefined
    void import('./lib/perf').then((runtime) => {
      if (!alive) return
      perfRuntime = runtime
      dispose = runtime.mountPerfOverlay()
    })
    return () => { alive = false; dispose?.() }
  }, [])

  const onUnavailable = useCallback((reason: keyof typeof statusCopy = 'readingFallback') => {
    setFallback(reason)
    setReadingFade(false)
    setDescentMuted(true)
    window.history.replaceState(null, '', '#reading')
    useStore.setState({ mode: 'reading', audioOn: false })
  }, [])
  const onContextLost = useCallback(() => onUnavailable('contextLost'), [onUnavailable])
  const onSceneFailure = useCallback((error?: Error) => onUnavailable(
    error?.message.includes('Error creating WebGL context') ? 'noWebgl' : 'readingFallback',
  ), [onUnavailable])
  const onReady = useCallback(() => setReady(true), [])

  useEffect(() => {
    if (mode !== 'gate' || !ready || !restoreGateFocus.current) return
    restoreGateFocus.current = false
    document.querySelector<HTMLButtonElement>('.gate__button')?.focus({ preventScroll: true })
  }, [mode, ready])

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
    if (mode === 'reading' || sceneLoaded) return
    let alive = true
    let frame = 0
    let paintObserver: PerformanceObserver | undefined
    function afterPaint() {
      if (!alive) return
      frame = requestAnimationFrame(() => {
        // Give the static Gate, including the loaded title font, a paint before
        // the lazy 3D modules occupy the main thread.
        frame = requestAnimationFrame(() => {
          void Promise.all([loadScene(), loadHud()]).then(() => {
            if (alive) setSceneLoaded(true)
          }, () => {
            if (alive) onUnavailable()
          })
        })
      })
    }
    function afterContentfulPaint() {
      if (!alive) return
      if (performance.getEntriesByName('first-contentful-paint').length ||
          typeof PerformanceObserver === 'undefined' || !PerformanceObserver.supportedEntryTypes.includes('paint')) {
        afterPaint()
        return
      }
      paintObserver = new PerformanceObserver((entries) => {
        if (!entries.getEntriesByName('first-contentful-paint').length) return
        paintObserver?.disconnect()
        afterPaint()
      })
      paintObserver.observe({ type: 'paint', buffered: true })
    }
    if (mode === 'gate') void document.fonts.ready.then(afterContentfulPaint)
    else afterPaint()
    return () => {
      alive = false
      paintObserver?.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [mode, onUnavailable, sceneLoaded])

  useEffect(() => {
    if (!inExperience || !showGate) return
    const reduced = motionPreference.matches
    const scrollTimer = window.setTimeout(() => setCanScroll(true), reduced ? 0 : motionDuration.reading)
    const gateTimer = window.setTimeout(() => setShowGate(false), reduced ? 0 : motionDuration.gate)
    return () => {
      window.clearTimeout(scrollTimer)
      window.clearTimeout(gateTimer)
    }
  }, [inExperience, showGate])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    function onHashChange() {
      clearTimeout(timer)
      if (readingHash()) {
        if (mode === 'reading') return
        if (!motionPreference.matches) {
          setReadingFade(true)
          timer = setTimeout(openReading, motionDuration.panel)
        } else {
          openReading()
        }
      } else if (mode === 'reading') {
        transitionMode(() => {
          restoreGateFocus.current = true
          setFallback(undefined)
          setReadingFade(false)
          setReady(false)
          setShowGate(true)
          setCanScroll(false)
          window.scrollTo(0, 0)
          useStore.setState({ mode: 'gate', progress: 0, smooth: 0, depth: 0, maxDepth: 0, captionId: null })
        })
      } else {
        setReadingFade(false)
      }
    }

    function openReading() {
      transitionMode(() => {
        setDescentMuted(true)
        setReadingFade(false)
        useStore.setState({ mode: 'reading', audioOn: false })
        window.scrollTo(0, 0)
      })
    }

    window.addEventListener('hashchange', onHashChange)
    return () => {
      window.removeEventListener('hashchange', onHashChange)
      clearTimeout(timer)
    }
  }, [mode])

  useLayoutEffect(() => {
    if (mode === 'reading' && window.location.hash === '#reading') window.scrollTo(0, 0)
  }, [mode])

  function descend(lite = false) {
    if (!ready || inExperience) return
    perfRuntime?.markDescend()
    if (lite) useStore.setState({ quality: 'lite' })
    useStore.setState({ mode: 'experience', audioOn: gateSound })
    startDescentAudio()
  }

  return (
    <>
      {(mode !== 'reading' || sceneLoaded) && (
        <SceneBoundary onUnavailable={onSceneFailure}>
          <main id="scroll" className={inExperience ? 'descent' : undefined} aria-label={gateCopy.title}
            aria-hidden={mode === 'reading' || undefined}
            ref={(node) => { node?.toggleAttribute('inert', readingFade || mode === 'reading') }}>
            {(sceneLoaded || inExperience) && (
              <div className={`descent__experience${readingFade ? ' descent__experience--leaving' : ''}${(!inExperience && !liveGate) || !ready ? ' descent__experience--hidden' : ''}`}>
                <div className="descent__stage" aria-hidden="true">
                  {sceneLoaded && (
                    <Suspense fallback={null}>
                      <Scene debug={debug} onContextLost={onContextLost} onReady={onReady}
                        onProgress={setWarmProgress} onFailure={onSceneFailure} />
                    </Suspense>
                  )}
                </div>
                {ready && (inExperience || liveGate) && (
                  <div className={hudActive ? 'descent__hud' : 'descent__hud descent__hud--waiting'}
                    aria-hidden={!hudActive || undefined}
                    ref={node => node?.toggleAttribute('inert', !hudActive)}>
                    <Suspense fallback={null}><Hud active={hudActive} focusOnMount={!skipGate} /></Suspense>
                  </div>
                )}
              </div>
            )}
            {mode !== 'reading' && showGate && <Gate onDescend={descend} ready={ready} leaving={inExperience} progress={warmProgress}
              soundOn={gateSound} onToggleSound={() => setGateSound(current => !current)} />}
          </main>
        </SceneBoundary>
      )}
      {(mode === 'reading' || readingFade) && (
        <Suspense fallback={null}><ListView fallback={fallback} overlay={readingFade} /></Suspense>
      )}
    </>
  )
}
