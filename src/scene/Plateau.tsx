import { corridor, plateau, shaft } from './layout'
import { span } from './StoneBatch'

const edge = corridor.outerHalfWidth

export const plateauBlocks = [
  span(plateau.start, 0, 0, -32, -38, 38),
  span(-160, plateau.start, 0, -3, -160, 160),
  span(plateau.start, 0, 0, -3, -160, -38),
  span(plateau.start, 0, 0, -3, 38, 160),
  span(0, 160, 0, -32, -160, -edge),
  span(0, 160, 0, -32, edge, 160),
  span(shaft.end, 160, 0, -32, -edge, edge),
  span(-.14, .03, .035, -.155, -edge, edge),
] as const
