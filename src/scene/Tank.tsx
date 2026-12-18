import { passage, tank } from './layout'
import { span, type Block } from './StoneBatch'

const rim = tank.width / 2
const { start, end, floorY } = tank
export const tankBlocks: Block[] = [
  span(start, end, floorY, floorY - .8, -rim, rim, 2),
  span(start, start + .23, tank.waterY + .055, floorY - .12, -rim, rim),
  span(passage.start, passage.end, floorY, floorY - .85, -passage.halfWidth, passage.halfWidth),
  span(passage.start, 55.34, passage.soffitY + .72, passage.soffitY, -2.05, 2.05),
]

for (const side of [-1, 1]) {
  const bounds = (from: number, to: number): [number, number] => side > 0 ? [from, to] : [-to, -from]
  const farBank = end - .16
  tankBlocks.push(
    span(start, end + 4.4, -.075, floorY - 1.5, ...bounds(9.78, 10.02)),
    span(start, end, floorY + 1.20, floorY - .8, ...bounds(rim, rim + .52)),
    span(start + .18, end, floorY + 2.06, floorY - .8, ...bounds(rim + .52, rim + 1.34)),
    span(start + .46, end, floorY + 2.91, floorY - .8, ...bounds(rim + 1.34, 8.60)),
    span(start, end, floorY + 2.94, floorY + 2.78, ...bounds(rim + 1.34, rim + 1.68)),
    span(farBank, end + .45, floorY + 2.46, floorY - .8, ...bounds(passage.halfWidth, rim)),
    span(passage.start, passage.end, passage.soffitY + .23, floorY - .22,
      ...bounds(passage.halfWidth, passage.halfWidth + .43)),
    span(passage.start - .12, passage.start + .23, passage.soffitY + .38, floorY - .12,
      ...bounds(passage.halfWidth + .055, passage.halfWidth + .63)),
  )
}
