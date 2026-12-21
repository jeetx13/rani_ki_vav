import { corridor, pavilions, pavilionScale } from './layout'
import { span, type Block } from './StoneBatch'

export const pavilionBlocks: Block[] = []
export const pavilionShaftBlocks: Block[] = []
const { pillar, spacing, storey } = pavilionScale

for (const { start, end, y, storeys } of pavilions) {
  const from = start + .50
  const to = from + spacing
  pavilionBlocks.push(span(start, end, y, -23.25, -4.02, 4.02, 2))

  for (let index = 0; index < storeys; index++) {
    const base = y + index * storey
    const ceiling = base + storey
    const z = corridor.halfWidth - .13 + index * .22
    for (const x of [from, to]) {
      for (const sign of [-1, 1]) {
        // Leave the upper outer bay open at the far end instead of capping the pavilion.
        if (index >= 2 && x === to && sign > 0) continue
        const side = sign * z
        pavilionBlocks.push([x, base+.12, side, 1.02,.24,1.02,0,0,2])
        pavilionBlocks.push([x, base+.29, side, .82,.14,.82,0,0,2])
        const column: Block = [x, base+1.5, side, pillar,2.38,pillar,0,0,1]
        pavilionBlocks.push(column)
        pavilionShaftBlocks.push(column)
        pavilionBlocks.push([x, ceiling-.49, side, .73,.24,.74])
        pavilionBlocks.push([x, ceiling-.31, side, .89,.14,.91])
        pavilionBlocks.push([x, ceiling-.37, side-sign*.40, .49,.70,.37, sign*.74])
        pavilionBlocks.push([x, ceiling-.31, side-sign*.76, .59,.21,.46])
      }
      if (index < 2 || x === from) pavilionBlocks.push([x, ceiling-.125, 0, .72,.31,z*2+.88])
    }
    for (const sign of [-1, 1]) {
      if (index >= 2 && sign > 0) continue
      const side = sign * z
      pavilionBlocks.push([(from+to)/2, ceiling-.11, side, spacing+.79,.40,.85,0,0,1])
      pavilionBlocks.push([(from+to)/2, ceiling+.12, side, spacing+1.08,.18,1.07])
    }
    if (index === 0) {
      const cover = end - start
      for (const sign of [-1, 1]) {
        pavilionBlocks.push([(start+end)/2, ceiling+.08, sign*3.12, cover,.25,2.45,0,0,2])
        pavilionBlocks.push([(start+end)/2, ceiling+.24, sign*4.14, cover+.18,.11,.70])
      }
      pavilionBlocks.push([from-.02, ceiling+.10, 0, 1.13,.26,6.9])
      pavilionBlocks.push([to-.02, ceiling+.10, 0, 1.18,.26,6.9])
    } else {
      pavilionBlocks.push([from, ceiling+.095, -.55, 1.0,.23,6.6])
      pavilionBlocks.push([(from+to)/2, ceiling+.14, -z, spacing+.72,.22,1.60])
    }
  }
}

export const pavilionMasonry = pavilionBlocks.filter(block => !pavilionShaftBlocks.includes(block))
