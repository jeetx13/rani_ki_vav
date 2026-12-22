import { palette } from './palette'

type Rgb = readonly [number, number, number]

function linear(hex: string): Rgb {
  const channel = (start: number) => {
    const srgb = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  }
  return [channel(1), channel(3), channel(5)]
}

const { sand100, sand300, umber900, teal900 } = palette
const warm = '#FFF1D6'
const bronze = '#C9A57A'
const cool = '#5FA8A0'

function grade(fog: string, near: number, far: number, ambient: string, ambientStrength: number,
  sunIntensity: number, shaftOpacity: number, bloom: number) {
  return { fog: linear(fog), near, far, ambient: linear(ambient), ambientStrength, sunIntensity, shaftOpacity, bloom }
}

export const acts = [
  { start: 0, end: 0.12, from: grade(sand100, 40, 160, warm, 0.9, 2.2, 0.35, 0.35) },
  { start: 0.12, end: 0.43, from: grade(sand300, 14, 100, warm, 0.9, 1.6, 0.40, 0.35),
    to: grade(umber900, 14, 60, warm, 0.45, 1.6, 0.40, 0.35) },
  { start: 0.43, end: 0.64, from: grade(umber900, 9, 60, bronze, 0.35, 1.2, 0.35, 0.40) },
  { start: 0.64, end: 0.90, from: grade(teal900, 7, 68, cool, 0.50, 1.45, 0.55, 0.50) },
  { start: 0.90, end: 1, from: grade(teal900, 20, 120, warm, 0.9, 2.0, 0.50, 0.40),
    to: grade(sand100, 20, 120, warm, 0.9, 2.0, 0.50, 0.40) },
]

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mixColor = (a: Rgb, b: Rgb, t: number): Rgb =>
  [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

function blend(a: ReturnType<typeof grade>, b: ReturnType<typeof grade>, t: number) {
  return {
    fog: mixColor(a.fog, b.fog, t), near: mix(a.near, b.near, t), far: mix(a.far, b.far, t),
    ambient: mixColor(a.ambient, b.ambient, t), ambientStrength: mix(a.ambientStrength, b.ambientStrength, t),
    sunIntensity: mix(a.sunIntensity, b.sunIntensity, t), shaftOpacity: mix(a.shaftOpacity, b.shaftOpacity, t),
    bloom: mix(a.bloom, b.bloom, t),
  }
}

function actAt(act: typeof acts[number], p: number) {
  if (!act.to) return act.from
  const t = clamp01((p - act.start) / (act.end - act.start))
  return blend(act.from, act.to, t * t * (3 - 2 * t))
}

export function gradeAt(p: number) {
  for (let i = 1; i < acts.length; i++) {
    const cut = acts[i].start
    if (p < cut - 0.03) return actAt(acts[i - 1], p)
    if (p <= cut + 0.03) {
      const t = clamp01((p - cut + 0.03) / 0.06)
      return blend(actAt(acts[i - 1], p), actAt(acts[i], p), t * t * (3 - 2 * t))
    }
  }
  return actAt(acts[acts.length - 1], p)
}
