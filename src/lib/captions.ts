import { captions } from '../content/copy'

export function captionAt(progress: number) {
  return captions.find(({ start, end }) => progress >= start && progress <= end) ?? null
}
