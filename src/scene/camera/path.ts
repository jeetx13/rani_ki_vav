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

const nicheHeadings = [[.37, 0], [.44, -1.47], [.50, 1.45], [.56, -1.43], [.62, .17], [.68, 0]] as const

function nicheYaw(p: number) {
  for (let index = 1; index < nicheHeadings.length; index++) {
    const [end, heading] = nicheHeadings[index]
    if (p <= end) {
      const [start, previous] = nicheHeadings[index - 1]
      return interpolate(previous, heading, ease(p, start, end))
    }
  }
  return 0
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
  const approach = influence(p, .622, .059)
  const bottom = influence(p, .881, .090)
  const height = p <= .88 ? pose.position[1] + clearance : ascentHeight(p) + verticalSway(time, reducedMotion)
  const position: Point = [pose.position[0] - bottom * 3.0 - approach * 1.34,
    height, pose.position[2] + bottom * .40 - approach * .34]
  let authored: Point = [
    interpolate(pose.lookAt[0] - skyWindow * 6.1, 50.5, approach * .88),
    interpolate(pose.lookAt[1] + clearance + entry * 2.35 + nave * 2.2 + skyWindow * 7.05 + lowerFlight * 1.95,
      -19.9, approach * .88),
    interpolate(pose.lookAt[2] - skyWindow * .30 - lowerFlight * .45, .30, approach * .92),
  ]
  const nicheWeight = ease(p, .368, .415) * (1 - ease(p, .623, .681))
  if (nicheWeight > 0) {
    // Interpolate the heading around corners instead of dragging the aim through the camera's near field.
    const x = authored[0] - position[0]
    const y = authored[1] - position[1]
    const z = authored[2] - position[2]
    const yaw = interpolate(Math.atan2(z, x), nicheYaw(p), nicheWeight)
    const pitch = interpolate(Math.atan2(y, Math.hypot(x, z)), -.17, nicheWeight)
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
