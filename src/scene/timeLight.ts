import { Color } from 'three'
import { palette } from './palette'

// The five keys match the existing baked sun-visibility volumes. At the
// authored default (30), the original neutral multiplier is retained.
const keys = [palette.sand300, palette.gold300, palette.cream100, palette.gold300, palette.sand500]
  .map(color => new Color(color))
const reference = keys[1].clone().lerp(keys[2], .2)

export function timeLightTint(value: number, target: Color) {
  const position = Math.min(100, Math.max(0, value)) / 25
  const index = Math.min(3, Math.floor(position))
  target.copy(keys[index]).lerp(keys[index + 1], position - index)
  return target.setRGB(target.r / reference.r, target.g / reference.g, target.b / reference.b)
}
