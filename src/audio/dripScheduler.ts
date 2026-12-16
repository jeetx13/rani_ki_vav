export const rippleLifetime = 3.2
export const maxRipples = 8

export type Drip = { time: number; x: number; z: number; strength: number }

const interval = 2.5
const jitter = .95

function random(seed: number, index: number, channel: number) {
  let value = Math.imul((index + 1) ^ seed, 0x45d9f3b) ^ Math.imul(channel, 0x27d4eb2d)
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b)
  return ((value ^ (value >>> 16)) >>> 0) / 0x100000000
}

// Events in (after, through], in scene-clock seconds. x and z are normalized
// surface coordinates so water and spatial audio can map the same event.
export function dripsBetween(after: number, through: number, seed = 247): Drip[] {
  if (!Number.isFinite(after) || !Number.isFinite(through) || through <= after || through < 0) return []
  const events: Drip[] = []
  const start = Math.max(0, Math.floor((after - jitter) / interval))
  const end = Math.floor(through / interval)
  for (let index = start; index <= end; index++) {
    const time = .36 + index * interval + jitter * random(seed, index, 1)
    if (time <= after || time > through) continue
    const distance = .13 + .57 * Math.sqrt(random(seed, index, 2))
    const angle = Math.PI * 2 * random(seed, index, 3)
    events.push({
      time, x: Math.cos(angle) * distance, z: Math.sin(angle) * distance,
      strength: .66 + .34 * random(seed, index, 4),
    })
  }
  return events
}
