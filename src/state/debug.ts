import { isQuality, type Quality } from '../lib/quality'
import { stillAt } from '../lib/stills'
import { scrollRange, updateProgress } from './progress'
import { useStore, type Store } from './store'

type DebugApi = {
  setProgress: (progress: number) => void
  setSun: (sun: number) => void
  setQuality: (quality: Quality) => void
  state: () => Store
}

declare global {
  interface Window {
    __rkv?: DebugApi
  }
}

const params = new URLSearchParams(window.location.search)
export const debug = params.get('debug') === '1'
export const debugAudioMeter = debug && params.get('hud') === '1'
export const skipGate = debug && params.get('skipGate') === '1'
export const autoplay = params.get('autoplay') === '1'

function clamp(value: number, max: number) {
  return Math.min(max, Math.max(0, value))
}

let debugScrollY: number | undefined

export function setDebugProgress(value: number) {
  if (!Number.isFinite(value)) return
  const progress = clamp(value, 1)
  window.scrollTo(0, progress * scrollRange())
  debugScrollY = window.scrollY
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const pose = reduced ? stillAt(progress) : progress
  updateProgress(progress, pose, pose)
}

export function hasDebugScrollPosition() {
  return debug && window.scrollY === debugScrollY
}

function setSun(value: number) {
  if (Number.isFinite(value)) useStore.setState({ sun: clamp(value, 100) })
}

function setQuality(value: Quality) {
  if (isQuality(value)) useStore.setState({ quality: value })
}

export function initDebug() {
  document.documentElement.toggleAttribute('data-grid', params.get('grid') === '1')
  if (!debug) return
  window.__rkv = {
    setProgress: setDebugProgress, setSun, setQuality, state: () => ({ ...useStore.getState() }),
  }
  const p = params.get('p')
  const sun = params.get('sun')
  const quality = params.get('quality')
  if (p !== null) setDebugProgress(Number(p))
  if (sun !== null) setSun(Number(sun))
  if (isQuality(quality)) setQuality(quality)
}

export function syncDebugScroll() {
  if (debugScrollY !== undefined) setDebugProgress(useStore.getState().progress)
}
