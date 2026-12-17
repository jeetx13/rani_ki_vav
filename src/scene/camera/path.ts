import { niches } from '../layout'

type Point = readonly [number, number, number]
type Waypoint = { p: number; position: Point; lookAt: Point }

export const waypoints: readonly Waypoint[] = [
  { p: 0, position: [-16, 6, 0], lookAt: [6, -2, 0] },
  { p: 0.06, position: [-4, 2.4, 0], lookAt: [12, -4, 0] },
  { p: 0.12, position: [3, 0.6, 0], lookAt: [16, -5, 0] },
  { p: 0.20, position: [13, -3.2, 0], lookAt: [24, -8.5, 0] },
  { p: 0.28, position: [21, -6.8, 0], lookAt: [31, -12.5, 0] },
  { p: 0.36, position: [25, -10.4, 0], lookAt: [33, -14.5, 0] },
  { p: 0.44, position: [28, -11.4, 2.5], lookAt: [30, -12.5, -9.8] },
  { p: 0.50, position: [32, -12.8, -2], lookAt: [33, -12.8, 9.8] },
  { p: 0.56, position: [37, -15, 2], lookAt: [39, -15.8, -9.8] },
  { p: 0.62, position: [42, -15.8, -1], lookAt: [44, -18.2, 9.8] },
  { p: 0.68, position: [44, -18, 0], lookAt: [52, -21.5, 0] },
  { p: 0.74, position: [50, -19.6, 0], lookAt: [60.5, -24, 0] },
  { p: 0.80, position: [57, -21, 0], lookAt: [62, -27, 0] },
  { p: 0.88, position: [60.5, -25, 0], lookAt: [60.5, -30, 0] },
  { p: 0.94, position: [60.5, -12, 0], lookAt: [60.5, 6, 0] },
  { p: 1, position: [60.5, 5, 0], lookAt: [60.5, 40, 0] },
]

export const cameraFov = (aspect: number) => aspect < 1 ? 62 : 55

const verticalSway = (time: number, reducedMotion: boolean) =>
  reducedMotion ? 0 : 0.015 * Math.sin(time * 2 * Math.PI * 0.25)

export function sampleCamera(progress: number, time = 0, reducedMotion = true) {
  const p = Math.min(1, Math.max(0, progress))
  const index = waypoints.findIndex((point, index) => index > 0 && point.p >= p)
  const a = waypoints[Math.max(0, index - 2)]
  const b = waypoints[index - 1]
  const c = waypoints[index]
  const d = waypoints[Math.min(waypoints.length - 1, index + 1)]
  const span = c.p - b.p
  const t = (p - b.p) / span
  const t2 = t * t
  const t3 = t2 * t

  // Time-weighted Catmull–Rom tangents preserve velocity across unequal p intervals.
  function interpolate(key: 'position' | 'lookAt', axis: 0 | 1 | 2) {
    const before = (c[key][axis] - a[key][axis]) / (c.p - a.p) * span
    const after = (d[key][axis] - b[key][axis]) / (d.p - b.p) * span
    return (2 * t3 - 3 * t2 + 1) * b[key][axis] + (t3 - 2 * t2 + t) * before
      + (-2 * t3 + 3 * t2) * c[key][axis] + (t3 - t2) * after
  }

  const position = [interpolate('position', 0), interpolate('position', 1), interpolate('position', 2)] as const
  const swayY = verticalSway(time, reducedMotion)
  const swayZ = reducedMotion ? 0 : 0.015 * Math.sin(time * 2 * Math.PI * 0.37)
  return {
    position: [position[0], position[1] + swayY, position[2] + swayZ] as const,
    lookAt: [interpolate('lookAt', 0), interpolate('lookAt', 1), interpolate('lookAt', 2)] as const,
  }
}

function influence(p: number, center: number, radius: number) {
  const t = Math.min(1, Math.abs(p - center) / radius)
  return (1 + Math.cos(t * Math.PI)) / 2
}

function ease(p: number, start: number, end: number) {
  const t = Math.min(1, Math.max(0, (p - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

const interpolate = (from: number, to: number, weight: number) => from + (to - from) * weight

export const nicheStops = [.385, .423, .461, .499, .537, .575, .613, .651] as const
const carveClearing = (p: number) => 1.28 * influence(p, nicheStops[2], .030)

function angles(from: Point, to: Point) {
  const [x, y, z] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
  return [Math.atan2(z, x), Math.atan2(y, Math.hypot(x, z))] as const
}

const reliefAngles = nicheStops.map((p, index) => {
  const [x, y, z] = sampleCamera(p).position
  const approach = influence(p, .622, .059)
  return angles([x - approach * 1.34 + carveClearing(p), y, z - approach * .34], niches[index].position)
})

function reliefAim(p: number) {
  if (p <= nicheStops[0]) return reliefAngles[0]
  for (let i = 1; i < nicheStops.length; i++) {
    if (p > nicheStops[i]) continue
    const t = (p - nicheStops[i - 1]) / (nicheStops[i] - nicheStops[i - 1])
    // Ease both ends without accelerating sharply in the middle of a full turn.
    const edge = .10
    const distance = t < edge ? t * t / (2 * edge)
      : t > 1 - edge ? 1 - edge - (1 - t) ** 2 / (2 * edge) : t - edge / 2
    const weight = distance / (1 - edge)
    return [interpolate(reliefAngles[i - 1][0], reliefAngles[i][0], weight),
      interpolate(reliefAngles[i - 1][1], reliefAngles[i][1], weight)] as const
  }
  return reliefAngles[reliefAngles.length - 1]
}

function ascentHeight(p: number) {
  const t = (p - .88) / .12
  const before = waypoints[12]
  const after = waypoints[14]
  const tangent = (after.position[1] - before.position[1]) / (after.p - before.p) * .12
  return interpolate(-25, -18.4, t * t * (3 - 2 * t)) + tangent * t * (1 - t) ** 2
}

export function frameCamera(p: number, time = 0, reducedMotion = true) {
  const pose = sampleCamera(p, time, reducedMotion)
  const entry = influence(p, .12, .070)
  const nave = influence(p, .20, .068)
  const skyWindow = influence(p, .28, .065)
  const lowerFlight = influence(p, .36, .064)
  // Clear Pavilion B's entrance lintel and the close tread noses below it.
  const clearance = -.46 * influence(p, .249, .030) + .53 * influence(p, .336, .055)
    - .27 * influence(p, .451, .021)
  const approach = influence(p, .622, .059)
  const bottom = influence(p, .881, .090)
  const height = p <= .88 ? pose.position[1] + clearance : ascentHeight(p) + verticalSway(time, reducedMotion)
  const position: Point = [pose.position[0] - bottom * 3.0 - approach * 1.34 + carveClearing(p),
    height, pose.position[2] + bottom * .40 - approach * .34]
  let authored: Point = [
    interpolate(pose.lookAt[0] - skyWindow * 6.1, 50.5, approach * .88),
    interpolate(pose.lookAt[1] + clearance + entry * 2.35 + nave * 2.2 + skyWindow * 7.05 + lowerFlight * 1.95,
      -19.9, approach * .88),
    interpolate(pose.lookAt[2] - skyWindow * .30 - lowerFlight * .45, .30, approach * .92),
  ]
  const nicheWeight = ease(p, .356, nicheStops[0]) * (1 - ease(p, nicheStops[7], .682))
  if (nicheWeight > 0) {
    const [yawFrom, pitchFrom] = angles(position, authored)
    const [yawTo, pitchTo] = reliefAim(p)
    const yaw = interpolate(yawFrom, yawTo, nicheWeight)
    const pitch = interpolate(pitchFrom, pitchTo, nicheWeight)
    authored = [position[0] + 9 * Math.cos(pitch) * Math.cos(yaw), position[1] + 9 * Math.sin(pitch),
      position[2] + 9 * Math.cos(pitch) * Math.sin(yaw)]
  }

  const well = ease(p, .748, .803)
  let pitch = interpolate(-.24, -.465, ease(p, .80, .88))
  if (p > .88) pitch = interpolate(-.465, Math.PI / 2, ease(p, .883, .981))
  const yaw = -.22 * bottom
  const bore: Point = [position[0] + 9 * Math.cos(pitch) * Math.cos(yaw),
    position[1] + 9 * Math.sin(pitch), position[2] + 9 * Math.cos(pitch) * Math.sin(yaw)]
  const up: Point = p >= .803 ? [-Math.sin(pitch) * Math.cos(yaw), Math.cos(pitch),
    -Math.sin(pitch) * Math.sin(yaw)] : [0, 1, 0]

  return {
    position,
    lookAt: [interpolate(authored[0], bore[0], well), interpolate(authored[1], bore[1], well),
      interpolate(authored[2], bore[2], well)] as const,
    up,
  }
}
