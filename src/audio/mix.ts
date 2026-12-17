const clamp = (value: number) => Math.max(0, Math.min(1, value))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (value: number) => {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}

export const reverbLengths = [.8, 1.7, 2.6, 3.5, 4.5] as const
export const roomFrequencies = [55, 82.4] as const
export const dripStart = .43

export function audioMix(depth: number, progress: number) {
  const d = clamp(depth / 25)
  const water = ease((progress - .64) / .18)
  const bottomQuiet = ease((progress - .82) / .06) * (1 - ease((progress - .88) / .055))
  const ascent = ease((progress - .89) / .105)
  const reverbBucket = Math.round(d * (reverbLengths.length - 1))

  return {
    windFrequency: mix(400, 150, d),
    windGain: mix(.24, .09, d) * (1 - ease((progress - .34) / .30)),
    roomGain: mix(.013, .067, d) * (1 - .79 * bottomQuiet),
    waterFrequency: mix(308, 156, d),
    waterGain: .135 * water * (1 - .69 * bottomQuiet) * (1 - ascent),
    swellGain: .063 * ascent * (1 - .35 * ease((progress - .97) / .03)),
    dripGain: progress < dripStart ? 0 : mix(.083, .047, d) * (1 - .80 * bottomQuiet) * (1 - ascent),
    reverbBucket,
    reverbLength: reverbLengths[reverbBucket],
    reverbSend: mix(.18, .34, d),
  }
}

export function dripFrequency(strength: number, depth: number) {
  return mix(1200, 2500, clamp(.72 * strength + .28 * (1 - depth / 25)))
}
