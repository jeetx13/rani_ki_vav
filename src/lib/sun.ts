const radians = Math.PI / 180

export function getSun(value: number) {
  const slider = Math.min(100, Math.max(0, value))
  const t = slider / 100
  const azimuth = 90 + 180 * t
  const elevation = Math.max(6, 72 * Math.sin(Math.PI * t))
  const az = azimuth * radians
  const el = elevation * radians
  const towardSun = [
    -Math.sin(az) * Math.cos(el),
    Math.sin(el),
    -Math.cos(az) * Math.cos(el),
  ] as const

  return {
    azimuth,
    elevation,
    towardSun,
    lightDirection: [-towardSun[0], -towardSun[1], -towardSun[2]] as const,
    niche: Math.min(8, 1 + Math.floor(slider / 12.5)),
  }
}
