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
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
}
