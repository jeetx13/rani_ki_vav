export type Quality = 'high' | 'medium' | 'lite'

export function isQuality(value: unknown): value is Quality {
  return value === 'high' || value === 'medium' || value === 'lite'
}

export function initialQuality(hardwareConcurrency?: number, deviceMemory?: number, desktop = false): Quality {
  if ((hardwareConcurrency ?? Infinity) <= 4 || (deviceMemory ?? Infinity) <= 2) return 'lite'
  return desktop && (hardwareConcurrency ?? 0) >= 8 && (deviceMemory ?? 4) >= 4 ? 'high' : 'medium'
}

export function qualityPixelCap(quality: Quality, handheld: boolean) {
  return quality === 'high' ? 2 : quality === 'medium' ? handheld ? 1.25 : 1.5 : 1
}

export function qualityForFps(quality: Quality, fps: number): Quality {
  if (fps >= 24 || quality === 'lite') return quality
  return quality === 'high' ? 'medium' : 'lite'
}

export function createQualityGovernor() {
  let elapsed = 0
  let sampledSeconds = 0
  let frames = 0
  let firstCheckDone = false
  let followUpDone = false

  return (quality: Quality, seconds: number): Quality => {
    if (followUpDone || quality === 'lite') return quality
    elapsed += seconds
    frames++
    sampledSeconds += seconds

    // Use the first 90 frames, then measure a fresh sample at five seconds.
    if (!firstCheckDone && frames === 90) {
      firstCheckDone = true
      const next = qualityForFps(quality, frames / sampledSeconds)
      frames = 0
      sampledSeconds = 0
      return next
    }
    if (firstCheckDone && elapsed >= 5 && sampledSeconds >= 0.5) {
      followUpDone = true
      return qualityForFps(quality, frames / sampledSeconds)
    }
    return quality
  }
}
