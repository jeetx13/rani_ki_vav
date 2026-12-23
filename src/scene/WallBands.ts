import {
  BoxGeometry,
  BufferAttribute,
  Vector3,
  type BufferGeometry,
  ExtrudeGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Object3D,
  Shape,
  type ShaderMaterial,
} from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SimplifyModifier } from 'three/examples/jsm/modifiers/SimplifyModifier.js'
import { wallRenderBlocks } from './Corridor'
import { descentSections, niches, tank } from './layout'

type Point = readonly [number, number]
type Placement = {
  x: number
  y: number
  z: number
  side: number
  priority: number
  mirror: number
  scaleX: number
  scaleY: number
  scaleZ: number
  motif: number
  frieze: 'lotus' | 'lattice' | 'animal'
}

export const bayWidth = 0.92
export const registerStep = 1.56
export const wallBandSectionLength = 15
export const wallBandLodDistance = 42

function normalizeGeo(geometry: BufferGeometry): BufferGeometry {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry.clone()
  nonIndexed.deleteAttribute('uv')
  nonIndexed.deleteAttribute('normal')
  const source = nonIndexed.getAttribute('position')
  let minimumZ = Infinity
  for (let i = 0; i < source.count; i++) minimumZ = Math.min(minimumZ, source.getZ(i))
  const positions: number[] = []
  for (let i = 0; i < source.count; i += 3) {
    const hiddenBackFace = source.getZ(i) <= minimumZ + 1e-5 && source.getZ(i + 1) <= minimumZ + 1e-5 && source.getZ(i + 2) <= minimumZ + 1e-5
    if (hiddenBackFace) continue
    for (let vertex = 0; vertex < 3; vertex++) {
      positions.push(source.getX(i + vertex), source.getY(i + vertex), source.getZ(i + vertex))
    }
  }
  nonIndexed.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  nonIndexed.clearGroups()
  nonIndexed.computeVertexNormals()
  const indexed = mergeVertices(nonIndexed, 1e-4)
  nonIndexed.dispose()
  indexed.computeBoundingSphere()
  return indexed
}

function mergeParts(parts: BufferGeometry[]) {
  const normalized = parts.map(normalizeGeo)
  const merged = mergeGeometries(normalized, true)
  normalized.forEach((p) => p.dispose())
  parts.forEach((p) => p.dispose())
  if (!merged) throw new Error('Failed to merge wall band geometry')
  return merged
}

function polygon(points: readonly Point[]) {
  const shape = new Shape()
  shape.moveTo(...points[0])
  for (const pt of points.slice(1)) shape.lineTo(...pt)
  shape.closePath()
  return shape
}

function oval(x: number, y: number, rx: number, ry: number) {
  const shape = new Shape()
  shape.absellipse(x, y, rx, ry, 0, Math.PI * 2, false, 0)
  return shape
}

function ribbon(points: readonly Point[], halfWidth: number) {
  const left: Point[] = []
  const right: Point[] = []
  points.forEach(([x, y], index) => {
    const [ax, ay] = points[Math.max(0, index - 1)]
    const [bx, by] = points[Math.min(points.length - 1, index + 1)]
    const dx = bx - ax
    const dy = by - ay
    const len = Math.hypot(dx, dy) || 1
    const nx = (-dy / len) * halfWidth
    const ny = (dx / len) * halfWidth
    left.push([x + nx, y + ny])
    right.push([x - nx, y - ny])
  })
  return polygon([...left, ...right.reverse()])
}

function extrude(shapes: Shape | Shape[], depth: number, bevel = true, curveSegments = 1) {
  return new ExtrudeGeometry(shapes, {
    depth,
    steps: 1,
    curveSegments,
    bevelEnabled: bevel,
    bevelSegments: 1,
    bevelThickness: bevel ? 0.011 : 0,
    bevelSize: bevel ? 0.009 : 0,
  })
}

function boxAt(w: number, h: number, d: number, x: number, y: number, z: number) {
  const g = new BoxGeometry(w, h, d)
  g.translate(x, y, z)
  return g
}

// One framed architectural bay: flanking pilasters with base + capital,
// stepped sill, recessed backing plinth, and a projecting pointed ogee arch hood.
function createBayFrameGeometry() {
  const arch = new Shape()
  arch.moveTo(-0.46, 0.22)
  arch.lineTo(-0.46, 0.58)
  arch.lineTo(0.46, 0.58)
  arch.lineTo(0.46, 0.22)
  arch.lineTo(0.35, 0.22)
  arch.quadraticCurveTo(0.33, 0.44, 0.0, 0.54)
  arch.quadraticCurveTo(-0.33, 0.44, -0.35, 0.22)
  arch.closePath()

  const hood = extrude(arch, 0.21, false, 2)
  const sill = boxAt(0.94, 0.085, 0.22, 0, -0.575, 0.11)
  const leftPilaster = boxAt(0.115, 0.79, 0.17, -0.405, -0.155, 0.085)
  const rightPilaster = boxAt(0.115, 0.79, 0.17, 0.405, -0.155, 0.085)
  return mergeParts([hood, sill, leftPilaster, rightPilaster])
}

// Standing abstract temple figure builder (8 distinct respectful silhouettes).
function standingFigureParts(
  sway: number,
  arms: readonly (readonly [Point, Point, Point])[],
  legs: readonly (readonly [Point, Point, Point])[],
  extras: Shape[] = [],
) {
  const body = new Shape()
  body.moveTo(-0.075 + sway * 0.4, 0.18)
  body.quadraticCurveTo(-0.14 + sway * 0.3, 0.14, -0.11 + sway * 0.2, 0.02)
  body.quadraticCurveTo(-0.07 - sway * 0.4, -0.06, -0.12 + sway * 0.3, -0.22)
  body.quadraticCurveTo(0, -0.27, 0.12 + sway * 0.3, -0.22)
  body.quadraticCurveTo(0.07 - sway * 0.4, -0.06, 0.11 + sway * 0.2, 0.02)
  body.quadraticCurveTo(0.14 + sway * 0.3, 0.14, 0.075 + sway * 0.4, 0.18)
  body.closePath()

  const head = oval(sway * 0.5, 0.255, 0.072, 0.084)
  const crown = polygon([
    [-0.075 + sway * 0.5, 0.305],
    [-0.032 + sway * 0.5, 0.405],
    [sway * 0.5, 0.435],
    [0.035 + sway * 0.5, 0.402],
    [0.075 + sway * 0.5, 0.305],
  ])
  const pedestal = polygon([[-0.18, -0.495], [0.18, -0.495], [0.14, -0.54], [-0.14, -0.54]])
  const baseGeo = extrude([body, head, crown, pedestal], 0.135, false, 1)
  const limbShapes = [
    ...arms.map((pts) => ribbon(pts, 0.032)),
    ...legs.map((pts) => ribbon(pts, 0.044)),
    ...extras,
  ]
  const limbGeo = extrude(limbShapes, 0.102, false, 1)
  return mergeParts([baseGeo, limbGeo])
}

const calmLegs = [
  [[-0.068, -0.20], [-0.082, -0.35], [-0.095, -0.49]],
  [[0.068, -0.20], [0.082, -0.35], [0.095, -0.49]],
] as const

const swayLegs = [
  [[-0.052, -0.20], [-0.095, -0.35], [-0.055, -0.49]],
  [[0.078, -0.20], [0.125, -0.34], [0.095, -0.49]],
] as const

function createFigureGeometries(): BufferGeometry[] {
  return [
    // 0: Samabhanga (calm upright standing figure with halo disk)
    standingFigureParts(
      0,
      [[[-0.11, 0.14], [-0.19, 0.02], [-0.16, -0.10]], [[0.11, 0.14], [0.19, 0.02], [0.16, -0.10]]],
      calmLegs,
      [oval(0, 0.255, 0.14, 0.155)],
    ),
    // 1: Tribhanga (gentle swaying posture)
    standingFigureParts(
      0.048,
      [[[-0.07, 0.14], [-0.21, 0.22], [-0.12, 0.35]], [[0.13, 0.13], [0.22, 0.0], [0.17, -0.12]]],
      swayLegs,
    ),
    // 2: Anjali (quiet hands joined at chest)
    standingFigureParts(
      0,
      [[[-0.11, 0.14], [-0.16, 0.02], [-0.02, 0.05]], [[0.11, 0.14], [0.16, 0.02], [0.02, 0.05]]],
      calmLegs,
      [oval(0, 0.06, 0.045, 0.065)],
    ),
    // 3: Darpana (raising a small circular mirror)
    standingFigureParts(
      -0.035,
      [[[-0.12, 0.13], [-0.22, 0.22], [-0.18, 0.32]], [[0.10, 0.13], [0.20, 0.02], [0.14, -0.09]]],
      swayLegs,
      [oval(-0.21, 0.33, 0.06, 0.07)],
    ),
    // 4: Chauri (holding a curved fly-whisk arc)
    standingFigureParts(
      0.03,
      [[[-0.10, 0.13], [-0.18, 0.01], [-0.14, -0.10]], [[0.12, 0.14], [0.23, 0.16], [0.20, 0.34]]],
      calmLegs,
      [ribbon([[0.20, 0.26], [0.25, 0.37], [0.20, 0.45]], 0.032)],
    ),
    // 5: Garland bearer (curved festoon looping across knees)
    standingFigureParts(
      0,
      [[[-0.11, 0.14], [-0.21, 0.06], [-0.20, -0.06]], [[0.11, 0.14], [0.21, 0.06], [0.20, -0.06]]],
      calmLegs,
      [ribbon([[-0.20, -0.06], [-0.11, -0.24], [0.0, -0.29], [0.11, -0.24], [0.20, -0.06]], 0.025)],
    ),
    // 6: Guardian with vertical bow arc
    standingFigureParts(
      -0.02,
      [[[-0.11, 0.14], [-0.22, 0.10], [-0.23, -0.04]], [[0.10, 0.14], [0.20, 0.02], [0.15, -0.12]]],
      [[[-0.08, -0.20], [-0.14, -0.35], [-0.15, -0.49]], [[0.08, -0.20], [0.14, -0.35], [0.15, -0.49]]],
      [ribbon([[0.21, 0.36], [0.27, 0.12], [0.24, -0.14], [0.18, -0.36]], 0.021)],
    ),
    // 7: Musician with diagonal lute/flute
    standingFigureParts(
      0.035,
      [[[-0.09, 0.14], [-0.20, 0.09], [-0.08, 0.02]], [[0.12, 0.14], [0.22, 0.05], [0.12, -0.04]]],
      swayLegs,
      [ribbon([[-0.18, 0.16], [0.0, 0.04], [0.19, -0.10]], 0.028)],
    ),
  ]
}

// Continuous 3D lotus petal frieze module spanning 0.92 m.
function createLotusFriezeGeometry() {
  const rail = boxAt(bayWidth, 0.045, 0.09, 0, 0.065, 0.045)
  const parts: BufferGeometry[] = [rail]
  for (let i = 0; i < 6; i++) {
    const cx = -bayWidth / 2 + (i + 0.5) * (bayWidth / 6)
    const petal = polygon([
      [cx - 0.068, 0.045],
      [cx - 0.055, -0.035],
      [cx, -0.088],
      [cx + 0.055, -0.035],
      [cx + 0.068, 0.045],
    ])
    parts.push(extrude(petal, 0.105, false, 1))
  }
  return mergeParts(parts)
}

// Continuous 3D diamond lattice (Patola/jali-inspired) frieze module spanning 0.92 m.
function createLatticeFriezeGeometry() {
  const railTop = boxAt(bayWidth, 0.036, 0.115, 0, 0.068, 0.058)
  const railBot = boxAt(bayWidth, 0.036, 0.115, 0, -0.068, 0.058)
  const parts: BufferGeometry[] = [railTop, railBot]
  for (let i = 0; i < 4; i++) {
    const cx = -bayWidth / 2 + (i + 0.5) * (bayWidth / 4)
    const diamond = polygon([[cx, 0.062], [cx + 0.102, 0], [cx, -0.062], [cx - 0.102, 0]])
    parts.push(extrude(diamond, 0.112, false, 1))
  }
  return mergeParts(parts)
}

// Continuous 3D stylised abstract animal procession frieze (repeating gentle arched silhouettes).
function createAnimalFriezeGeometry() {
  const railTop = boxAt(bayWidth, 0.036, 0.112, 0, 0.072, 0.056)
  const railBot = boxAt(bayWidth, 0.036, 0.112, 0, -0.072, 0.056)
  const parts: BufferGeometry[] = [railTop, railBot]
  for (let i = 0; i < 3; i++) {
    const cx = -bayWidth / 2 + (i + 0.5) * (bayWidth / 3)
    const silhouette = polygon([
      [cx - 0.115, -0.056],
      [cx - 0.115, 0.012],
      [cx - 0.075, 0.052],
      [cx + 0.048, 0.052],
      [cx + 0.095, 0.024],
      [cx + 0.118, -0.018],
      [cx + 0.095, -0.056],
      [cx + 0.055, -0.056],
      [cx + 0.055, -0.012],
      [cx - 0.035, -0.012],
      [cx - 0.035, -0.056],
    ])
    parts.push(extrude(silhouette, 0.105, false, 1))
  }
  return mergeParts(parts)
}

function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function floorAtX(x: number) {
  if (x >= tank.start) return tank.floorY + 2.91
  const section = descentSections.find(({ end }) => end >= x) ?? descentSections[descentSections.length - 1]
  return section.top + (section.bottom - section.top) * Math.max(0, Math.min(1, (x - section.start) / (section.end - section.start)))
}

function visibleWallZ(x: number, y: number, side: number): number | null {
  if (x >= tank.start) {
    if (y < tank.floorY + 3.6 || y > -0.9) return null
    return side * 9.78
  }
  // Find the innermost vertical wall block covering (x, y) on this side.
  let best: number | null = null
  let bestTop = -Infinity
  for (const [bx, by, bz, len, h, d] of wallRenderBlocks) {
    if (Math.sign(bz) !== side) continue
    if (x < bx - len / 2 || x > bx + len / 2) continue
    const top = by + h / 2
    const bot = by - h / 2
    if (y - 0.35 < bot || y + 0.35 > top) continue
    const faceAbs = Math.abs(bz) - d / 2
    if (faceAbs < 6.4) continue
    if (best === null || faceAbs < best) {
      best = faceAbs
      bestTop = top
    }
  }
  if (best === null || y + 0.45 > bestTop) return null
  // Reject only if a closer ledge actually covers the middle/upper body of the carved bay.
  for (const [bx, by, bz, len, h, d] of wallRenderBlocks) {
    if (Math.sign(bz) !== side) continue
    if (x < bx - len / 2 || x > bx + len / 2) continue
    if (y + 0.15 < by - h / 2 || y + 0.15 > by + h / 2 - 0.08) continue
    const faceAbs = Math.abs(bz) - d / 2
    if (faceAbs < best - 0.15) return null
  }
  return side * best
}

function wallTopAt(x: number) {
  if (x >= tank.start) return -8.8
  const section = descentSections.find(({ end }) => end >= x) ?? descentSections[descentSections.length - 1]
  return Math.min(-0.6, section.top + 5.1)
}

function buildPlacements(): Placement[] {
  const placements: Placement[] = []
  for (const side of [-1, 1]) {
    for (let col = 0; ; col++) {
      const x = 3.2 + col * bayWidth
      if (x > tank.end + 0.6) break
      const maxY = wallTopAt(x) - 0.68
      const baseFloor = floorAtX(x)
      const minY = x >= tank.start ? tank.floorY + 3.9 : baseFloor + 0.6
      if (maxY < minY) continue
      let row = 0
      for (let y = maxY; y >= minY; y -= registerStep, row++) {
        // Keep generous clearance around the 8 interactive hero niches.
        const blocksHero = niches.some(({ position: [nx, ny, nz] }) =>
          Math.sign(nz) === side && Math.abs(x - nx) < 1.38 && Math.abs(y - ny) < 1.48)
        if (blocksHero) continue
        const z = visibleWallZ(x, y, side)
        if (z === null) continue
        const h1 = hash(col * 17 + row * 31 + (side > 0 ? 1000 : 0))
        const h2 = hash(col * 53 + row * 11 + (side > 0 ? 2000 : 0))
        const h3 = hash(col * 23 + row * 47 + (side > 0 ? 3000 : 0))
        const motif = Math.floor(h1 * 8)
        // Prioritize the hero corridor and tank framing zone (p = 0.15 to 0.68).
        const priority = x >= 18 && x <= 55.5 ? (row <= 2 ? 0 : 1) : x >= 8 ? 2 : 3
        placements.push({
          x,
          y,
          z,
          side,
          priority,
          mirror: h2 > 0.5 ? -1 : 1,
          scaleX: 0.9 + h3 * 0.16,
          scaleY: 0.9 + h2 * 0.15,
          scaleZ: 0.88 + h1 * 0.24,
          motif,
          frieze: (row + Math.floor(col / 3)) % 3 === 0 ? 'lotus' : (row + col) % 2 === 0 ? 'lattice' : 'animal',
        })
      }
    }
  }
  return placements.sort((a, b) => a.priority - b.priority)
}

export const wallBandPlacements = buildPlacements()

export function partitionWallBandPlacements(items: readonly Placement[]) {
  const sections = new Map<number, Placement[]>()
  for (const item of items) {
    const index = Math.max(0, Math.floor((item.x - 3.2) / wallBandSectionLength))
    const placements = sections.get(index) ?? []
    placements.push(item)
    sections.set(index, placements)
  }
  return [...sections.entries()].sort(([a], [b]) => a - b).map(([index, placements]) => ({ index, placements }))
}

function mirrorGeometry(source: BufferGeometry): BufferGeometry {
  const geo = source.index ? source.toNonIndexed() : source.clone()
  const pos = geo.getAttribute('position')
  for (let i = 0; i < pos.count; i++) pos.setX(i, -pos.getX(i))
  // Reverse triangle winding so front faces and normals remain outward-pointing.
  for (let i = 0; i < pos.count; i += 3) {
    const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1)
    pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2))
    pos.setXYZ(i + 2, x1, y1, z1)
  }
  geo.computeVertexNormals()
  const mirrored = normalizeGeo(geo)
  geo.dispose()
  return mirrored
}

function makeInstanced(geometry: BufferGeometry, material: ShaderMaterial, items: Placement[], configure: (t: Object3D, p: Placement) => void) {
  const indexedVertices = geometry.getAttribute('position').count
  const simplifiedGeometry = new SimplifyModifier().modify(geometry, Math.max(1, Math.floor(indexedVertices * 0.2)))
  const meshes = partitionWallBandPlacements(items).map(({ placements }) => {
    const instanceGeometry = geometry.clone()
    instanceGeometry.setAttribute('stoneClass', new InstancedBufferAttribute(new Float32Array(placements.length).fill(2), 1))
    const farGeometry = simplifiedGeometry.clone()
    farGeometry.setAttribute('stoneClass', new InstancedBufferAttribute(new Float32Array(placements.length).fill(2), 1))
    const mesh = new InstancedMesh(instanceGeometry, material, placements.length)
    const dummy = new Object3D()
    const center = new Vector3()
    placements.forEach((item, index) => {
      configure(dummy, item)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
      center.x += item.x
      center.y += item.y
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.count = placements.length
    mesh.computeBoundingSphere()
    mesh.frustumCulled = true
    center.multiplyScalar(1 / placements.length)
    mesh.userData.farGeometry = farGeometry
    mesh.userData.nearGeometry = instanceGeometry
    mesh.userData.lodCenter = center
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      const far = camera.position.distanceToSquared(center) > wallBandLodDistance * wallBandLodDistance
      const targetGeometry = far ? farGeometry : instanceGeometry
      if (mesh.geometry !== targetGeometry) mesh.geometry = targetGeometry
    }
    return mesh
  })
  simplifiedGeometry.dispose()
  return meshes
}

export function createWallBands(material: ShaderMaterial) {
  const bayGeo = createBayFrameGeometry()
  const figureGeos = createFigureGeometries()
  const lotusGeo = createLotusFriezeGeometry()
  const latticeGeo = createLatticeFriezeGeometry()
  const animalGeo = createAnimalFriezeGeometry()
  const meshes: InstancedMesh[] = []
  const append = (geometry: BufferGeometry, items: Placement[], configure: (t: Object3D, p: Placement) => void) => {
    meshes.push(...makeInstanced(geometry, material, items, configure))
  }

  append(bayGeo, wallBandPlacements, (t, p) => {
    t.position.set(p.x, p.y, p.z)
    t.rotation.set(0, p.side > 0 ? Math.PI : 0, 0)
    t.scale.set(1, 1, 1)
  })

  const mirroredFigureGeos = figureGeos.map(mirrorGeometry)
  figureGeos.forEach((geo, motifIndex) => {
    const forward = wallBandPlacements.filter((p) => p.motif === motifIndex && p.mirror > 0)
    const mirrored = wallBandPlacements.filter((p) => p.motif === motifIndex && p.mirror < 0)
    if (forward.length) append(geo, forward, (t, p) => {
      t.position.set(p.x, p.y, p.z - p.side * 0.01)
      t.rotation.set(0, p.side > 0 ? Math.PI : 0, 0)
      t.scale.set(p.scaleX, p.scaleY, p.scaleZ)
    })
    if (mirrored.length) append(mirroredFigureGeos[motifIndex], mirrored, (t, p) => {
      t.position.set(p.x, p.y, p.z - p.side * 0.01)
      t.rotation.set(0, p.side > 0 ? Math.PI : 0, 0)
      t.scale.set(p.scaleX, p.scaleY, p.scaleZ)
    })
  })

  const lotusItems = wallBandPlacements.filter((p) => p.frieze === 'lotus')
  const latticeItems = wallBandPlacements.filter((p) => p.frieze === 'lattice')
  const animalItems = wallBandPlacements.filter((p) => p.frieze === 'animal')

  append(lotusGeo, lotusItems, (t, p) => {
    t.position.set(p.x, p.y + 0.72, p.z)
    t.rotation.set(0, p.side > 0 ? Math.PI : 0, 0)
    t.scale.set(1, 1, 1)
  })

  append(latticeGeo, latticeItems, (t, p) => {
    t.position.set(p.x, p.y - 0.71, p.z)
    t.rotation.set(0, p.side > 0 ? Math.PI : 0, 0)
    t.scale.set(1, 1, 1)
  })

  append(animalGeo, animalItems, (t, p) => {
    t.position.set(p.x, p.y - 0.71, p.z)
    t.rotation.set(0, p.side > 0 ? Math.PI : 0, 0)
    t.scale.set(1, 1, 1)
  })

  const geometries = new Set([...meshes.flatMap((mesh) => [mesh.geometry, mesh.userData.farGeometry]), bayGeo,
    ...figureGeos, ...mirroredFigureGeos, lotusGeo, latticeGeo, animalGeo])

  return {
    meshes,
    dispose() {
      meshes.forEach((mesh) => mesh.dispose())
      geometries.forEach((geometry) => geometry.dispose())
    },
  }
}
