export type Hotspot = { index: number; x: number; y: number }
let current: readonly Hotspot[] = []
const subscribers = new Set<() => void>()

export const hotspotProjection = {
  snapshot: () => current,
  subscribe(listener: () => void) {
    subscribers.add(listener)
    return () => { subscribers.delete(listener) }
  },
  publish(next: readonly Hotspot[]) {
    if (next.length === current.length && next.every(({ index, x, y }, i) => (
      index === current[i].index && Math.abs(x - current[i].x) < .3 && Math.abs(y - current[i].y) < .3
    ))) return
    current = next
    subscribers.forEach((listener) => listener())
  },
}
