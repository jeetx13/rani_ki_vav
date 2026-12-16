import { captionAt } from '../lib/captions'
import { useStore } from './store'

export function updateProgress(progress: number, smooth: number) {
  const previous = useStore.getState()
  const captionId = captionAt(progress)?.id ?? null
  if (previous.progress !== progress || previous.smooth !== smooth) {
    useStore.setState({ progress, smooth, captionId })
  }
}

export function scrollRange() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
}
