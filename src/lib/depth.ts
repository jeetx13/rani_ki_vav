export function depthAt(y: number) {
  return Math.max(0, Math.min(30, -y))
}

export function trackDepth(y: number, maxDepth: number) {
  const depth = depthAt(y)
  return { depth, maxDepth: Math.max(maxDepth, depth) }
}
