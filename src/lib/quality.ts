export type Quality = 'high' | 'medium' | 'lite'

export function isQuality(value: unknown): value is Quality {
  return value === 'high' || value === 'medium' || value === 'lite'
}

export function initialQuality(): Quality {
  // Start from a neutral tier. Warm-up GPU measurements promote or demote it.
  return 'medium'
}

export function qualityPixelCap(quality: Quality, handheld: boolean) {
  return quality === 'high' ? 2 : quality === 'medium' ? handheld ? 1.25 : 1.5 : 1
}

export const qualityTiers = ['high', 'medium', 'lite'] as const
export const pixelFloor = .75
export const motionPixelFloor = pixelFloor

export function calibratedQuality(worstGpuMs: Partial<Record<Quality, number>>) {
  if (!Number.isFinite(worstGpuMs.high) || !Number.isFinite(worstGpuMs.medium)) return 'medium'
  if (Number.isFinite(worstGpuMs.high) && worstGpuMs.high! <= 16.7) return 'high'
  if (Number.isFinite(worstGpuMs.medium) && worstGpuMs.medium! <= 30) return 'medium'
  return 'lite'
}

export function calibratedPixelRatio(quality: Quality, cap: number, worstGpuMs: number) {
  const budget = quality === 'high' ? 16.7 : quality === 'medium' ? 26 : 30
  const scale = Number.isFinite(worstGpuMs) ? Math.sqrt(budget / Math.max(budget, worstGpuMs)) : 1
  return Math.max(pixelFloor, Math.min(cap, Math.round(cap * scale * 100) / 100))
}

export function createQualityGovernor(start: number) {
  let average: number | undefined
  let slow = 0
  let severe = 0
  let fast = 0
  let ignoreUntil = start + 1500

  function reset(now: number, grace = 0) {
    average = undefined
    slow = severe = fast = 0
    ignoreUntil = Math.max(ignoreUntil, now + grace)
  }

  return {
    reset,
    sample(quality: Quality, ratio: number, cap: number, ms: number, now: number, floor = pixelFloor) {
      if (now < ignoreUntil || ms <= 0) return null
      average = average === undefined ? ms : average + .1 * (ms - average)
      slow = average > 20 ? slow + 1 : 0
      severe = ms > 50 ? severe + 1 : 0
      fast = average < 13 ? fast + 1 : 0
      // A frame can take hundreds of milliseconds on a busy GPU. Waiting
      // twenty frames would leave the whole descent at the initial cost.
      if (severe >= 3) {
        reset(now)
        if (quality === 'high') return { quality: 'medium' as const, ratio: Math.min(ratio, 1.25) }
        if (ratio > floor) {
          return { quality, ratio: Math.max(floor, Math.round(ratio * .8 * 100) / 100) }
        }
        if (quality === 'medium') return { quality: 'lite' as const, ratio }
        return null
      }
      if (slow >= 20) {
        reset(now)
        if (ratio > floor) return { quality, ratio: Math.max(floor, Math.round((ratio - .1) * 100) / 100) }
        if (quality !== 'lite') return { quality: quality === 'high' ? 'medium' as const : 'lite' as const, ratio }
      }
      if (fast >= 90 && ratio < cap) {
        reset(now)
        return { quality, ratio: Math.min(cap, Math.round((ratio + .1) * 100) / 100) }
      }
      return null
    },
  }
}
