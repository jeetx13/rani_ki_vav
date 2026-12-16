import { Vector3 } from 'three'
import { getSun } from '../lib/sun'

export function aimSun(s: number, target: Vector3) {
  target.set(...getSun(s).towardSun)
}
