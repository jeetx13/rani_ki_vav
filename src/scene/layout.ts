export const plateau = { start: -60, end: 0, y: 0 } as const
export const corridor = { halfWidth: 4, outerHalfWidth: 10 } as const
export const stairRise = 0.19

export const flights = [
  { start: 0, end: 6, top: 0, bottom: -2.5 },
  { start: 11, end: 15, top: -2.5, bottom: -5.5 },
  { start: 15, end: 18, top: -5.5, bottom: -8.5 },
  { start: 23, end: 26, top: -8.5, bottom: -11.5 },
  { start: 26, end: 29, top: -11.5, bottom: -14.5 },
  { start: 34, end: 37, top: -14.5, bottom: -17.5 },
  { start: 42, end: 46, top: -17.5, bottom: -22 },
] as const

export const pavilions = [
  { name: 'A', start: 6, end: 11, y: -2.5, storeys: 1 },
  { name: 'B', start: 18, end: 23, y: -8.5, storeys: 2 },
  { name: 'C', start: 29, end: 34, y: -14.5, storeys: 3 },
  { name: 'D', start: 37, end: 42, y: -17.5, storeys: 4 },
] as const

export const pavilionScale = { pillar: 0.6, spacing: 4, storey: 3.2 } as const
export const tank = { start: 46, end: 55.5, length: 9.5, width: 9.4, floorY: -23, waterY: -22 } as const
export const shaft = { start: 55.5, end: 65.5, x: 60.5, radius: 5, floorY: -30, bracketInterval: 5 } as const
export const passage = { start: 54.8, end: 56.5, halfWidth: 1.42, soffitY: -18.35 } as const

export const niches = [
  { position: [23, -7, -9.8], topic: 'Dashavatara' },
  { position: [27, -11, 9.8], topic: 'Sheshashayi Vishnu' },
  { position: [30, -13, -9.8], topic: 'Vishwarupa Vishnu' },
  { position: [33, -13, 9.8], topic: 'Durga' },
  { position: [36, -15, -9.8], topic: 'Apsaras' },
  { position: [39, -16, 9.8], topic: 'Nagakanya and dancers' },
  { position: [42, -16, -9.8], topic: 'Everyday life' },
  { position: [44, -18.2, 9.8], topic: 'Patterns and beasts' },
] as const

export const descentSections = [...flights, ...pavilions.map(({ start, end, y }) =>
  ({ start, end, top: y, bottom: y }))].sort((a, b) => a.start - b.start)

export function flightSteps(flight: typeof flights[number]) {
  const count = Math.round((flight.top - flight.bottom) / stairRise)
  return { count, run: (flight.end - flight.start) / count, rise: (flight.top - flight.bottom) / count }
}

// Continuous central-axis profile. The two basin transitions describe the envelope
// below their lips; the shaft itself is open and has no walkable ramp.
export function floorHeightAt(x: number) {
  if (x <= plateau.end) return plateau.y
  for (const { start, end, top, bottom } of descentSections) {
    if (x <= end) return top + (bottom - top) * ((x - start) / (end - start))
  }
  if (x <= tank.end) return tank.waterY + (tank.floorY - tank.waterY) * Math.min(1, (x - tank.start) / 1)
  const descent = Math.min(1, (x - shaft.start) / shaft.radius)
  return tank.floorY + (shaft.floorY - tank.floorY) * descent
}
