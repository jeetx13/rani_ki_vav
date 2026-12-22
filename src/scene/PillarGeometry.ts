import { BufferGeometry, Float32BufferAttribute } from 'three'

const segments = 16
// Classic Maru-Gurjara stepped profile: carved square plinth & torus base,
// multi-banded fluted shaft with collar rings, and flared cushion capital
// meeting the square abacus and pavilion brackets.
const profiles = [
  [-0.50, 1.00, 1.12],
  [-0.45, 1.00, 1.12],
  [-0.43, 0.90, 0.98],
  [-0.39, 0.55, 0.92],
  [-0.35, 0.00, 1.16],
  [-0.31, 0.00, 0.88],
  [-0.27, 0.00, 0.98],
  [-0.14, 0.00, 0.96],
  [-0.10, 0.00, 1.11],
  [-0.06, 0.00, 0.95],
  [0.10, 0.00, 0.95],
  [0.14, 0.00, 1.12],
  [0.18, 0.00, 0.88],
  [0.24, 0.00, 1.04],
  [0.31, 0.00, 1.19],
  [0.36, 0.25, 0.93],
  [0.42, 0.85, 1.09],
  [0.46, 1.00, 1.16],
  [0.50, 1.00, 1.16],
] as const

export function createPillarGeometry() {
  const positions: number[] = [], indices: number[] = []
  for (let ring = 0; ring < profiles.length; ring++) {
    const [y, square, scale] = profiles[ring]
    for (let index = 0; index < segments; index++) {
      const angle = index * Math.PI * 2 / segments
      const x = Math.cos(angle), z = Math.sin(angle)
      const corner = .48 / Math.max(Math.abs(x), Math.abs(z))
      const flute = .46 - .028 * (.5 + .5 * Math.cos(angle * 8))
      const radius = (corner * square + flute * (1 - square)) * scale
      positions.push(x * radius, y, z * radius)
      if (ring === profiles.length - 1) continue
      const a = ring * segments + index, b = ring * segments + (index + 1) % segments
      const c = a + segments, d = b + segments
      indices.push(a, c, b, b, c, d)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
