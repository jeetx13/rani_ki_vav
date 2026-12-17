import { captions } from '../content/copy'

// Hold an authored framing for each caption, including both ends of the journey.
const stills = [0, ...captions.map(({ start }) => start), .93, 1]

export function stillAt(progress: number) {
  const index = stills.findIndex((start) => start > progress)
  return index === -1 ? 1 : stills[Math.max(0, index - 1)]
}
