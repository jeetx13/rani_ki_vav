export function depthAt(y: number) {
  return Math.max(0, Math.min(30, -y))
}

export function trackDepth(y: number, maxDepth: number) {
  const depth = depthAt(y)
  return { depth, maxDepth: Math.max(maxDepth, depth) }
}

// PRD §7.5 camera heights. The scene camera will supply y once CameraRig lands.
const heights = [
  [0, 6], [0.06, 2.4], [0.12, 0.6], [0.20, -3.2], [0.28, -6.8],
  [0.36, -10.4], [0.44, -11.4], [0.50, -12.8], [0.56, -15], [0.62, -15.8],
  [0.68, -18], [0.74, -19.6], [0.80, -21], [0.88, -25], [0.94, -12], [1, 5],
] as const

export function previewHeight(progress: number): number {
  if (progress <= 0) return heights[0][1]
  for (let index = 1; index < heights.length; index++) {
    const [end, y] = heights[index]
    if (progress <= end) {
      const [start, previous] = heights[index - 1]
      return previous + (y - previous) * (progress - start) / (end - start)
    }
  }
  return heights[heights.length - 1][1]
}
