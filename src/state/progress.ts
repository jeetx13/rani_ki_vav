import { captionAt } from '../lib/captions'
import { trackDepth, previewHeight } from '../lib/depth'
import { useStore } from './store'

export function updateProgress(progress: number, smooth: number) {
  const previous = useStore.getState()
  const { depth, maxDepth } = trackDepth(previewHeight(smooth), previous.maxDepth)
  const captionId = captionAt(progress)?.id ?? null
  if (previous.progress !== progress || previous.smooth !== smooth) {
    useStore.setState({ progress, smooth, depth, maxDepth, captionId })
  }
}

export function scrollRange() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
}
