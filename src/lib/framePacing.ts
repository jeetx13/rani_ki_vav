const sixtyFpsInterval = 1000 / 60
const thirtyFpsInterval = 1000 / 30
const slowFrameThresholdMs = 20
const slowFramesBeforePacing = 12

export function createFramePacer() {
  let interval = sixtyFpsInterval
  let slowFrames = 0

  return {
    get interval() { return interval },
    reset() {
      interval = sixtyFpsInterval
      slowFrames = 0
    },
    sample(frameMs: number) {
      if (interval !== sixtyFpsInterval) return interval
      slowFrames = frameMs > slowFrameThresholdMs ? slowFrames + 1 : 0
      if (slowFrames >= slowFramesBeforePacing) interval = thirtyFpsInterval
      return interval
    },
  }
}

export function frameIntervalReached(elapsedMs: number, targetIntervalMs: number) {
  return elapsedMs >= targetIntervalMs - .5
}
