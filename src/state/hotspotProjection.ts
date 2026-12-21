export type Hotspot = { index: number; x: number; y: number }
let current: readonly Hotspot[] = []
let indices: readonly number[] = []
const subscribers = new Set<() => void>()

export const hotspotProjection = {
  snapshot: () => current,
  indices: () => indices,
  subscribe(listener: () => void) {
    subscribers.add(listener)
    return () => { subscribers.delete(listener) }
  },
  publish(next: readonly Hotspot[]) {
    if (next.length === current.length && next.every(({ index, x, y }, i) => (
      index === current[i].index && Math.abs(x - current[i].x) < .3 && Math.abs(y - current[i].y) < .3
    ))) return
    current = next
    if (next.length !== indices.length || next.some(({ index }, i) => index !== indices[i])) {
      indices = next.map(({ index }) => index)
    }
    subscribers.forEach((listener) => listener())
  },
}
