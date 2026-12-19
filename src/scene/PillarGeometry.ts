import { BufferGeometry, Float32BufferAttribute } from 'three'

const segments = 24
// The terminal rings square off into the stepped plinth and bracketed capital.
// The gently fluted middle remains round and uses continuous vertex normals.
const profiles = [
  [-.5, 1], [-.44, 1], [-.38, .62], [-.29, 0], [.25, 0], [.37, .62], [.44, 1], [.5, 1],
] as const

export function createPillarGeometry() {
  const positions: number[] = [], indices: number[] = []
  for (let ring = 0; ring < profiles.length; ring++) {
    const [y, square] = profiles[ring]
    for (let index = 0; index < segments; index++) {
      const angle = index * Math.PI * 2 / segments
      const x = Math.cos(angle), z = Math.sin(angle)
      const corner = .48 / Math.max(Math.abs(x), Math.abs(z))
      const flute = .46 - .026 * (.5 + .5 * Math.cos(angle * 8))
      const radius = corner * square + flute * (1 - square)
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
