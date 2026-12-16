import { BufferGeometry, Float32BufferAttribute } from 'three'
import { bracketLevels } from './Brackets'
import { passage, shaft, tank } from './layout'

type Point = [number, number, number]

export function createShaftGeometry() {
  const positions: number[] = []
  const segments = 120
  const radius = shaft.radius
  const door = Math.asin(passage.halfWidth / radius)
  const angles = [...Array.from({ length: segments + 1 }, (_, index) => index * Math.PI * 2 / segments),
    Math.PI - door, Math.PI + door].sort((a, b) => a - b)

  const point = (angle: number, y: number, r: number): Point =>
    [shaft.x + Math.cos(angle) * r, y, Math.sin(angle) * r]
  function quad(a: Point, b: Point, c: Point, d: Point) {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d)
  }

  function strip(a: number, b: number, low: number, high: number, bottom: number, top: number) {
    quad(point(a, low, bottom), point(b, low, bottom), point(b, high, top), point(a, high, top))
  }

  function shelf(a: number, b: number, y: number, inner: number, outer: number, facesUp: boolean) {
    const corners = [point(a, y, inner), point(b, y, inner), point(b, y, outer), point(a, y, outer)] as const
    if (facesUp) quad(...corners)
    else quad(corners[3], corners[2], corners[1], corners[0])
  }

  for (let index = 1; index < angles.length; index++) {
    const a = angles[index - 1]
    const b = angles[index]
    const throughDoor = Math.abs((a + b) / 2 - Math.PI) < door

    strip(a, b, shaft.floorY, tank.floorY, radius, radius)
    if (!throughDoor) strip(a, b, tank.floorY, passage.soffitY, radius, radius)
    strip(a, b, passage.soffitY, 0, radius, radius)
    const casing = radius + .60
    strip(b, a, shaft.floorY, tank.floorY, casing, casing)
    if (!throughDoor) strip(b, a, tank.floorY, passage.soffitY, casing, casing)
    strip(b, a, passage.soffitY, -.18, casing, casing)
    positions.push(shaft.x, shaft.floorY, 0, ...point(b, shaft.floorY, radius), ...point(a, shaft.floorY, radius))

    for (const y of bracketLevels) {
      if (throughDoor && y > tank.floorY && y < passage.soffitY) continue
      const projection = .14 + (y - shaft.floorY) * .004
      strip(a, b, y - .19, y - .08, radius, radius - projection)
      strip(a, b, y - .08, y + .08, radius - projection, radius - projection)
      strip(a, b, y + .08, y + .16, radius - projection, radius)
    }

    strip(a, b, -.61, -.39, radius, radius - .21)
    strip(a, b, -.39, .27, radius - .21, radius - .21)
    strip(a, b, .27, .38, radius - .21, radius - .14)
    shelf(a, b, .38, radius - .14, radius + .66, true)
    shelf(a, b, -.18, radius, radius + .66, false)
    strip(b, a, -.18, .38, radius + .66, radius + .66)
  }

  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}
