import { captionAt } from '../lib/captions'
import { useStore } from './store'

export function updateProgress(progress: number, smooth: number, captionProgress = progress) {
  const previous = useStore.getState()
  const captionId = captionAt(captionProgress)?.id ?? null
  if (previous.progress !== progress || previous.smooth !== smooth || previous.captionId !== captionId) {
    useStore.setState({ progress, smooth, captionId })
  }
}

export function scrollRange() {
  // The layout viewport remains stable while mobile browser chrome expands or
  // collapses. `innerHeight` can track that visual viewport change mid-scroll.
  return Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight)
}
