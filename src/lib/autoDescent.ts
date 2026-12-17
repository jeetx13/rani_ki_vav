const slowStart = 0.44
const slowEnd = 0.62
const slowSpeed = 0.4
const slowTime = (slowEnd - slowStart) / slowSpeed
const weightedLength = slowStart + slowTime + 1 - slowEnd

export function autoProgress(t: number) {
  // Ease the first and last 6% of the run, keeping the middle at a steady pace.
  const edge = 0.06
  const distance = t < edge
    ? t * t / (2 * edge)
    : t > 1 - edge ? 1 - edge - (1 - t) ** 2 / (2 * edge) : t - edge / 2
  const weighted = distance / (1 - edge) * weightedLength
  if (weighted < slowStart) return weighted
  if (weighted < slowStart + slowTime) return slowStart + (weighted - slowStart) * slowSpeed
  return Math.min(1, slowEnd + weighted - slowStart - slowTime)
}

export function autoTimeAt(progress: number) {
  let from = 0
  let to = 1
  for (let step = 0; step < 20; step++) {
    const mid = (from + to) / 2
    if (autoProgress(mid) < progress) from = mid
    else to = mid
  }
  return (from + to) / 2
}
