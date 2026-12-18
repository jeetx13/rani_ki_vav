import { corridor, descentSections, flights, flightSteps, niches, tank } from './layout'
import { span, type Block } from './StoneBatch'

const inner = corridor.halfWidth
const outer = 9.8
const skirt = -23.25
const panelWidth = 1.55
const panelHeight = 1.83

export const stairBlocks: Block[] = []
for (const flight of flights) {
  const { count, rise, run } = flightSteps(flight)
  for (let i = 0; i < count; i++) {
    const x = flight.start + i * run
    const y = flight.top - (i + 1) * rise
    stairBlocks.push(span(x + .006, x + run, y, skirt, -inner, inner))
    stairBlocks.push(span(x + .008, x + .057, y + .014, y - .033, -inner, inner))
  }
}

// Keep the full prisms for lighting occupancy. At render time only the exposed
// tread and its riser are needed; the buried faces otherwise cause overdraw.
export const stairRenderBlocks: Block[] = stairBlocks.map((block, index) => {
  if (index % 2) return block
  const [x, y, z, length, height, width] = block
  const exposed = .35
  return [x, y + height / 2 - exposed / 2, z, length, exposed, width]
})

export const wallBlocks: Block[] = []
export const wallRenderBlocks: Block[] = []
export const recessBlocks: Block[] = []

for (const { start, end, top, bottom } of descentSections) {
  const cells = Math.ceil(end - start)
  for (let cell = 0; cell < cells; cell++) {
    const a = start + (end - start) * cell / cells
    const b = start + (end - start) * (cell + 1) / cells
    const floor = top + (bottom - top) * cell / cells
    const height = a < 18 ? 1.32 : .72
    for (const side of [-1, 1]) {
      const ledge = (inside: number, outside: number, y: number, low: number) => {
        const [left, right] = side < 0 ? [-outside, -inside] : [inside, outside]
        const ceiling = Math.min(-.075, y)
        wallBlocks.push(span(a, b, ceiling, low, left, right, 1))
        // The ledges remain solid below the walkable profile in the bake;
        // stop their render faces below the adjacent tread instead of the tank floor.
        const visibleBottom = Math.min(ceiling - .2, floor - .8)
        wallRenderBlocks.push(span(a, b, ceiling, Math.max(low, visibleBottom), left, right, 1))
      }
      const reliefBay = niches.some(({ position: [x, , z] }) => (
        Math.sign(z) === side && Math.abs((a + b) / 2 - x) < 2.45
      ))
      if (reliefBay) {
        ledge(inner, 7.7, floor - .32, skirt)
        continue
      }
      ledge(inner, 5.25, floor + height, skirt)
      ledge(5.25, 6.7, floor + height + .76, skirt)
      ledge(6.7, a < 18 ? 8.4 : 7.7, floor + height + 1.6, skirt)
      if (a < 18) ledge(8.4, 9.82, Math.min(0, floor + height + 3.0), skirt)
    }
  }
}

for (const side of [-1, 1]) {
  const [left, right] = side < 0 ? [-10.5, -outer] : [outer, 10.5]
  const openings = niches.filter(({ position }) => Math.sign(position[2]) === side)
  const cuts = new Set([0, tank.start, ...descentSections.map(({ end }) => end)])
  openings.forEach(({ position: [x] }) => { cuts.add(x - panelWidth / 2); cuts.add(x + panelWidth / 2) })
  const edges = [...cuts].sort((a, b) => a - b)

  for (let i = 1; i < edges.length; i++) {
    const a = edges[i - 1], b = edges[i]
    const section = descentSections.find(({ end }) => end >= b) ?? descentSections[descentSections.length - 1]
    const height = Math.min(0, section.top + 5.1)
    const opening = openings.find(({ position: [x] }) => Math.abs((a + b) / 2 - x) < panelWidth / 2)
    if (!opening) {
      const casing = span(a, b, height, skirt, left, right, 1)
      wallBlocks.push(casing)
      wallRenderBlocks.push(casing)
      continue
    }
    const [, y] = opening.position
    const sill = y - panelHeight / 2
    const head = y + panelHeight / 2
    const back = side < 0 ? [-10.5, -10.18] : [10.18, 10.5]
    recessBlocks.push(span(a, b, Math.max(height, head + .6), head, left, right))
    recessBlocks.push(span(a, b, sill, skirt, left, right))
    recessBlocks.push(span(a, b, head, sill, back[0], back[1]))
  }

  for (const { position: [x, y] } of openings) {
    const cap = side < 0 ? [-9.98, -9.63] : [9.63, 9.98]
    const trim = side < 0 ? [-9.93, -9.71] : [9.71, 9.93]
    for (const offset of [-1, 1]) {
      const jamb = x + offset * (panelWidth / 2 + .085)
      recessBlocks.push(span(jamb - .085, jamb + .085, y + panelHeight / 2, y - panelHeight / 2, trim[0], trim[1]))
      const level = y + offset * (panelHeight / 2 + .11)
      recessBlocks.push(span(x - 1.03, x + 1.03, level + .085, level - .085, cap[0], cap[1]))
    }
  }
}
