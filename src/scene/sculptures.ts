import { ExtrudeGeometry, Path, Shape } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Quality } from '../lib/quality'

type Point = readonly [number, number]
type Piece = { shape: Shape; depth: number }
type Pose = { at?: Point; scale?: number; arms: readonly (readonly [Point, Point, Point])[]; legs: readonly (readonly [Point, Point, Point])[] }

function polygon(points: readonly Point[]) {
  const shape = new Shape()
  shape.moveTo(...points[0])
  for (const vertex of points.slice(1)) shape.lineTo(...vertex)
  shape.closePath()
  return shape
}

function oval(x: number, y: number, w: number, h: number, opening = 0) {
  const shape = new Shape()
  shape.absellipse(x, y, w, h, 0, Math.PI * 2, false, 0)
  if (opening) {
    const hole = new Path()
    hole.absellipse(x, y, w * opening, h * opening, 0, Math.PI * 2, true, 0)
    shape.holes.push(hole)
  }
  return shape
}

function ribbon(points: readonly Point[], width: number, taper = .68) {
  const edges: Point[][] = [[], []]
  points.forEach(([x, y], index) => {
    const [ax, ay] = points[Math.max(0, index - 1)]
    const [bx, by] = points[Math.min(points.length - 1, index + 1)]
    const extent = width * (1 - (1 - taper) * index / (points.length - 1)) / (Math.hypot(by - ay, bx - ax) || 1)
    edges[0].push([x - (by - ay) * extent, y + (bx - ax) * extent])
    edges[1].push([x + (by - ay) * extent, y - (bx - ax) * extent])
  })
  return polygon([...edges[0], ...edges[1].reverse()])
}

const stance = [[[-.09, -.12], [-.12, -.33], [-.15, -.61]], [[.09, -.12], [.12, -.34], [.16, -.61]]] as const
const arms = [[[-.13, .26], [-.28, .06], [-.33, -.12]], [[.13, .26], [.30, .07], [.32, -.12]]] as const

function figure({ at = [0, 0], scale = 1, arms: gesture, legs }: Pose): Piece[] {
  const [x, y] = at
  const map = ([a, b]: Point): Point => [x + a * scale, y + b * scale]
  const contour = (outline: readonly Point[]) => polygon(outline.map(map))
  const band = (outline: readonly Point[], width: number) => ribbon(outline.map(map), width * scale)
  const body = new Shape()
  body.moveTo(...map([-.082, .344]))
  body.quadraticCurveTo(...map([-.19, .33]), ...map([-.158, .21]))
  body.quadraticCurveTo(...map([-.105, .10]), ...map([-.104, .04]))
  body.quadraticCurveTo(...map([-.15, -.075]), ...map([-.19, -.25]))
  body.quadraticCurveTo(...map([0, -.33]), ...map([.19, -.25]))
  body.quadraticCurveTo(...map([.15, -.08]), ...map([.104, .04]))
  body.quadraticCurveTo(...map([.107, .14]), ...map([.158, .21]))
  body.quadraticCurveTo(...map([.19, .33]), ...map([.082, .344]))
  body.closePath()
  return [
    ...gesture.map((arm, index) => ({ shape: band(arm, .052), depth: .09 + index * .008 })),
    ...legs.map((leg, index) => ({ shape: band(leg, .071), depth: .112 + index * .008 })),
    { shape: body, depth: .146 },
    { shape: oval(x, y + .43 * scale, .109 * scale, .129 * scale), depth: .163 },
    { shape: contour([[-.116, .52], [-.075, .62], [.006, .669], [.085, .605], [.119, .52]]), depth: .126 },
    { shape: band([[-.108, .025], [0, -.01], [.108, .025]], .027), depth: .161 },
    { shape: band([[-.045, -.06], [-.025, -.16], [-.019, -.263]], .014), depth: .153 },
  ]
}

function cartouche(radius: number, end: number) {
  const shape = new Shape()
  shape.moveTo(-radius, -.68)
  shape.lineTo(-radius, .27)
  shape.quadraticCurveTo(-radius, .61, 0, end)
  shape.quadraticCurveTo(radius, .61, radius, .27)
  shape.lineTo(radius, -.68)
  shape.lineTo(radius - .033, -.68)
  shape.lineTo(radius - .033, .27)
  shape.quadraticCurveTo(radius - .033, .57, 0, end - .041)
  shape.quadraticCurveTo(-radius + .033, .57, -radius + .033, .27)
  shape.lineTo(-radius + .033, -.68)
  shape.closePath()
  return shape
}

const halo = (x = 0, y = .44, size = .23): Piece =>
  ({ shape: oval(x, y, size, size * 1.06, .83), depth: .071 })

function standing() {
  return [halo(), ...figure({ legs: stance, arms: [
    [[-.13,.25],[-.32,.43],[-.41,.55]], [[.13,.25],[.32,.43],[.41,.55]],
    [[-.13,.26],[-.37,.30],[-.52,.28]], [[.13,.26],[.37,.30],[.52,.28]], ...arms,
  ] })]
}

function reclining(): Piece[] {
  const coils = [-.35, -.13, .09, .31].map((x, i) => ({
    shape: oval(x, -.38 + Math.sin(i) * .024, .25, .16, .57), depth: .095 + i * .007,
  }))
  const canopy = [-.40, -.26, -.12, .02, .16].map((x, i) => ({
    shape: ribbon([[x * .52 - .15, -.22], [x - .09, .36], [x, .48 - Math.abs(i - 2) * .045]], .064),
    depth: .080 + i * .006,
  }))
  const torso = polygon([[-.38,.14],[-.17,.16],[-.01,.02],[.23,.002],[.52,-.18],
    [.52,-.29],[.23,-.22],[-.08,-.13],[-.25,-.07],[-.46,.01]])
  return [...coils, ...canopy, halo(-.33,.13,.19),
    { shape: torso, depth: .146 },
    { shape: oval(-.405,.128,.107,.113), depth: .16 },
    { shape: ribbon([[-.29,.055],[-.12,-.13],[.102,-.099]], .051), depth: .169 },
  ]
}

function cosmic() {
  const rays = Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 5
    return { shape: oval(Math.sin(a) * .45, .08 + Math.cos(a) * .59, .034, .045), depth: .078 }
  })
  return [halo(0, .09, .402), ...rays, ...figure({ legs: stance, scale: .94, arms: [
    [[-.13,.27],[-.29,.38],[-.24,.57]], [[.13,.27],[.29,.38],[.24,.57]],
    [[-.13,.25],[-.32,.21],[-.42,.03]], [[.13,.25],[.32,.21],[.42,.03]],
  ] })]
}

function battle() {
  return [halo(-.066,.435), ...figure({ at: [-.07,.065], scale: .92,
    arms: [[[-.13,.24],[-.29,.40],[-.13,.56]], [[.13,.26],[.35,.18],[.44,.39]]],
    legs: [[[-.09,-.11],[-.20,-.32],[-.39,-.51]], [[.10,-.12],[.24,-.28],[.40,-.50]]],
  }), { shape: ribbon([[.52,.59],[.36,.17],[.17,-.36]], .021, 1), depth: .127 },
  { shape: oval(.31,-.49,.22,.106), depth: .087 }]
}

function dancer() {
  return [halo(-.07,.40,.213), ...figure({ at: [-.08, -.018],
    arms: [[[-.13,.28],[-.32,.49],[-.09,.66]], [[.13,.26],[.35,.33],[.50,.17]]],
    legs: [[[-.09,-.13],[-.28,-.36],[-.16,-.61]], [[.09,-.13],[.29,-.34],[.12,-.52]]],
  }), { shape: ribbon([[.27,.18],[.33,-.13],[.50,-.40],[.29,-.59]], .022), depth: .084 }]
}

function serpent() {
  const pieces = figure({ at: [-.17,.09], scale: .91, arms: [
    [[-.13,.24],[-.36,.24],[-.42,.41]], [[.13,.27],[.31,.19],[.47,.10]],
  ], legs: [] })
  const tail = new Shape()
  tail.moveTo(-.27,-.12)
  tail.bezierCurveTo(-.45,-.34,.25,-.37,.10,-.57)
  tail.bezierCurveTo(.06,-.62,-.32,-.63,-.38,-.53)
  tail.bezierCurveTo(-.10,-.58,.08,-.51,-.05,-.46)
  tail.bezierCurveTo(-.33,-.39,-.38,-.35,-.08,-.15)
  tail.closePath()
  const swan = new Shape()
  swan.moveTo(.21,-.44)
  swan.quadraticCurveTo(.32,-.62,.54,-.43)
  swan.quadraticCurveTo(.43,-.46,.42,-.32)
  swan.quadraticCurveTo(.43,-.14,.57,-.21)
  swan.lineTo(.51,-.175)
  swan.quadraticCurveTo(.36,-.11,.34,-.32)
  swan.quadraticCurveTo(.38,-.42,.21,-.44)
  return [...pieces, { shape: tail, depth: .134 }, { shape: swan, depth: .128 }]
}

function everyday() {
  return [
    ...figure({ at: [-.27,-.13], scale: .76, legs: stance,
      arms: [[[-.13,.23],[-.30,.35],[-.22,.52]], [[.13,.24],[.31,.18],[.43,.24]]] }),
    ...figure({ at: [.28,-.25], scale: .59, legs: stance,
      arms: [[[-.13,.25],[-.30,.32],[-.43,.32]], arms[1]] }),
    { shape: oval(-.45,.37,.075,.11,.67), depth: .124 },
  ]
}

function pattern(): Piece[] {
  const lattice: Piece[] = []
  for (const y of [-.16, .07, .30, .53]) {
    for (const x of [-.33, -.11, .11, .33]) {
      const diamond = polygon([[x,y+.108],[x+.093,y],[x,y-.108],[x-.093,y]])
      const hole = new Path()
      hole.moveTo(x,y+.053)
      hole.lineTo(x-.049,y)
      hole.lineTo(x,y-.053)
      hole.lineTo(x+.049,y)
      hole.closePath()
      diamond.holes.push(hole)
      lattice.push({ shape: diamond, depth: .105 })
    }
  }
  return [...lattice,
    { shape: oval(-.31,-.465,.142,.092), depth: .139 },
    { shape: oval(-.432,-.421,.079,.081,.60), depth: .158 },
    { shape: ribbon([[-.43,-.48],[-.46,-.57],[-.52,-.57]], .029), depth: .153 },
    { shape: oval(.32,-.465,.139,.088), depth: .139 },
    { shape: oval(.428,-.413,.086,.080,.65), depth: .158 },
    { shape: ribbon([[.22,-.44],[.17,-.37],[.20,-.32]], .022), depth: .127 },
    ...[-.37,-.24,.265,.37].map((x) => ({
      shape: ribbon([[x,-.50],[x-.015,-.57],[x+.015,-.6]],.023), depth: .12,
    })),
  ]
}

const presets = [standing, reclining, cosmic, battle, dancer, serpent, everyday, pattern]

export function sculptNiche(index: number, quality: Quality) {
  const pieces: Piece[] = [
    { shape: cartouche(.65, .82), depth: .073 },
    ...(quality === 'lite' ? [] : [{ shape: cartouche(.577, .744), depth: .043 }]),
    { shape: polygon([[-.65,-.70],[.65,-.70],[.58,-.762],[-.58,-.762]]), depth: .091 },
    ...presets[index](),
  ]
  const layers = new Map<number, Shape[]>()
  for (const { depth, shape } of pieces) layers.set(depth, [...(layers.get(depth) ?? []), shape])
  const volumes = [...layers].map(([depth, shapes]) => new ExtrudeGeometry(shapes, {
    depth, steps: 1, curveSegments: quality === 'high' ? 5 : quality === 'medium' ? 4 : 3,
    bevelEnabled: quality !== 'lite', bevelSegments: quality === 'high' ? 2 : 1, bevelThickness: .012, bevelSize: .013,
  }))
  const relief = mergeGeometries(volumes)
  volumes.forEach((volume) => volume.dispose())
  return relief
}
