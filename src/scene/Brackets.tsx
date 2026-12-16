import { shaft } from './layout'
import type { Block } from './StoneBatch'

export const bracketLevels = [-25, -20, -15, -10, -5] as const

export const bracketBlocks: Block[] = bracketLevels.flatMap((y, row) => {
  const overhang = .60 + row * .115
  const count = 20
  const result: Block[] = []
  for (let index = 0; index < count; index++) {
    const angle = (index + (row % 2) * .5) * Math.PI * 2 / count
    if (y === -20 && Math.abs(angle - Math.PI) < .54) continue
    const add = (inset: number, dy: number, length: number, height: number, width: number) => {
      const r = shaft.radius - inset
      result.push([shaft.x + Math.cos(angle) * r, y + dy, Math.sin(angle) * r, length, height, width, 0, -angle])
    }

    add(.01, -.60, .33, .74, .67)
    add(overhang * .21, -.43, overhang * .81, .34, .81)
    add(overhang * .37, -.18, overhang * 1.06, .20, .92)
    add(overhang * .48, -.030, overhang * 1.21, .14, 1.04)
    add(overhang * .46, .072, overhang * 1.19, .086, 1.12)
    add(overhang * .75, -.27, .23, .18, .50)
    add(overhang * .84, -.23, .105, .11, .30)
  }
  return result
})
