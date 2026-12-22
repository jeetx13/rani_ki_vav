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
  return [
    halo(0, .44, .26),
    { shape: oval(0, .06, .34, .38, .86), depth: .082 },
    ...figure({ legs: stance, scale: 1.04, arms: [
      [[-.13,.25],[-.34,.44],[-.44,.57]], [[.13,.25],[.34,.44],[.44,.57]],
      [[-.13,.26],[-.39,.30],[-.54,.28]], [[.13,.26],[.39,.30],[.54,.28]], ...arms,
    ] }),
    // Four emblems held gently at the four upper hands for a classic Dashavatara silhouette.
    { shape: oval(-.45, .58, .065, .065, .45), depth: .155 },
    { shape: oval(.45, .58, .055, .080), depth: .155 },
    { shape: oval(-.54, .28, .055, .055), depth: .148 },
    { shape: oval(.54, .28, .055, .072), depth: .148 },
  ]
}

function reclining(): Piece[] {
  // Thick layered serpent coils forming a sculptural horizontal bed.
  const coils = [-.38, -.14, .10, .34].map((x, i) => ({
    shape: oval(x, -.36 + Math.sin(i * 1.1) * .02, .23, .14, .42), depth: .115 + i * .014,
  }))
  const bed = { shape: ribbon([[-.54, -.26], [-.15, -.25], [.22, -.26], [.54, -.28]], .055, .85), depth: .145 }
  // Seven fanned cobra hoods arching majestically over Vishnu's head.
  const hoods = [-.48, -.39, -.30, -.21, -.12, -.03, .06].map((x, i) => {
    const centerOffset = Math.abs(i - 3)
    const topY = .48 - centerOffset * .042
    const hood = new Shape()
    hood.moveTo(x - .028, -.18)
    hood.quadraticCurveTo(x - .072, .22, x - .015, topY)
    hood.quadraticCurveTo(x + .015, topY + .03, x + .048, topY - .015)
    hood.quadraticCurveTo(x + .078, .22, x + .028, -.18)
    hood.closePath()
    return { shape: hood, depth: .095 + (3 - centerOffset) * .012 }
  })
  // Reclining silhouette: raised chest/head resting on bent arm, relaxed torso, extended legs.
  const torso = new Shape()
  torso.moveTo(-.41, .09)
  torso.quadraticCurveTo(-.22, .16, -.02, .05)
  torso.quadraticCurveTo(.19, -.05, .48, -.12)
  torso.lineTo(.54, -.23)
  torso.quadraticCurveTo(.22, -.23, -.10, -.17)
  torso.quadraticCurveTo(-.32, -.12, -.46, -.04)
  torso.closePath()
  return [
    ...coils,
    bed,
    ...hoods,
    halo(-.36, .12, .21),
    { shape: torso, depth: .205 },
    // Crowned head & raised supporting arm
    { shape: oval(-.41, .14, .102, .112), depth: .228 },
    { shape: polygon([[-.48, .20], [-.44, .31], [-.39, .34], [-.34, .30], [-.33, .20]]), depth: .208 },
    { shape: ribbon([[-.32, .08], [-.44, -.04], [-.41, .06]], .048), depth: .222 },
    // Lotus stem & bloom rising from navel
    { shape: ribbon([[.02, .02], [.06, .19], [.13, .31]], .024, .75), depth: .165 },
    { shape: oval(.14, .35, .095, .068, .28), depth: .182 },
    // Draped waist sash & outstretched crossed feet
    { shape: ribbon([[-.06, -.02], [-.02, -.15], [.02, -.24]], .036), depth: .218 },
    { shape: oval(.51, -.12, .055, .082), depth: .185 },
  ]
}

function cosmic() {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6
    return { shape: oval(Math.sin(a) * .45, .06 + Math.cos(a) * .56, .038, .052), depth: .10 }
  })
  return [
    halo(0, .06, .43),
    halo(0, .06, .31),
    ...rays,
    ...figure({ legs: stance, scale: .98, arms: [
      [[-.13,.27],[-.32,.40],[-.25,.59]], [[.13,.27],[.32,.40],[.25,.59]],
      [[-.13,.25],[-.36,.22],[-.45,.02]], [[.13,.25],[.36,.22],[.45,.02]],
    ] }),
  ]
}

function battle() {
  // Sweeping trident (trishula) held diagonally downward toward the demon silhouette.
  const shaft = ribbon([[.48, .58], [.34, .18], [.17, -.32]], .024, 1)
  const prongCenter = ribbon([[.48, .58], [.53, .72]], .018, .6)
  const prongLeft = ribbon([[.46, .54], [.38, .62], [.42, .70]], .016, .6)
  const prongRight = ribbon([[.50, .52], [.58, .58], [.60, .66]], .016, .6)
  // Distinct crouching Mahishasura silhouette below the trident tip.
  const mahishaBody = oval(.28, -.48, .21, .115)
  const mahishaHead = oval(.44, -.41, .085, .075)
  const horns = [
    ribbon([[.46, -.35], [.52, -.29], [.49, -.25]], .019),
    ribbon([[.41, -.35], [.36, -.29], [.38, -.25]], .019),
  ]
  return [
    halo(-.08, .44, .25),
    ...figure({ at: [-.09, .06], scale: .96,
      arms: [
        [[-.13,.24],[-.33,.40],[-.16,.58]],
        [[-.13,.26],[-.39,.14],[-.45,.32]],
        [[.13,.26],[.36,.20],[.46,.42]],
        [[.13,.24],[.30,.02],[.22,-.18]],
      ],
      legs: [[[-.09,-.11],[-.24,-.31],[-.42,-.54]], [[.10,-.12],[.26,-.28],[.41,-.48]]],
    }),
    // Shield disk on raised left hand
    { shape: oval(-.45, .34, .105, .105, .42), depth: .165 },
    { shape: shaft, depth: .182 },
    { shape: prongCenter, depth: .192 },
    { shape: prongLeft, depth: .192 },
    { shape: prongRight, depth: .192 },
    { shape: mahishaBody, depth: .142 },
    { shape: mahishaHead, depth: .158 },
    ...horns.map((h) => ({ shape: h, depth: .15 })),
  ]
}

function dancer() {
  return [
    halo(-.07, .42, .23),
    ...figure({ at: [-.08, -.01], scale: 1.02,
      arms: [[[-.13,.28],[-.35,.50],[-.08,.67]], [[.13,.26],[.37,.35],[.52,.17]]],
      legs: [[[-.09,-.13],[-.30,-.36],[-.16,-.61]], [[.09,-.13],[.32,-.34],[.12,-.52]]],
    }),
    { shape: ribbon([[.25,.19],[.36,-.12],[.52,-.38],[.30,-.59]], .028), depth: .135 },
    { shape: ribbon([[-.24,.18],[-.41,-.06],[-.34,-.34]], .024), depth: .128 },
  ]
}

function serpent() {
  // Graceful Nagakanya: arched upper body, sweeping long hair, unmistakable undulating S-coiled serpent tail,
  // and distinct swan (hamsa) silhouette beside her.
  const pieces = figure({ at: [-.16, .12], scale: .96, arms: [
    [[-.13,.24],[-.36,.24],[-.41,.44]],
    [[.13,.27],[.31,.20],[.46,.12]],
  ], legs: [] })
  const hood = halo(-.16, .52, .22)
  const hairSweep = ribbon([[-.26, .48], [-.41, .34], [-.44, .12], [-.35, -.08]], .046, .5)
  const tail = new Shape()
  tail.moveTo(-.27, -.08)
  tail.bezierCurveTo(-.50, -.26, .28, -.31, .16, -.50)
  tail.bezierCurveTo(.10, -.60, -.36, -.64, -.46, -.51)
  tail.bezierCurveTo(-.52, -.42, -.12, -.54, .02, -.46)
  tail.bezierCurveTo(.09, -.41, -.36, -.36, -.10, -.12)
  tail.closePath()
  // Distinct curved-neck swan (hamsa) facing her
  const swanBody = oval(.36, -.44, .17, .105)
  const swanWing = polygon([[.30, -.42], [.46, -.37], [.52, -.48], [.36, -.49]])
  const swanNeck = ribbon([[.25, -.42], [.22, -.24], [.28, -.10], [.36, -.12]], .036, .72)
  const swanHead = oval(.37, -.11, .048, .042)
  return [
    hood,
    { shape: hairSweep, depth: .125 },
    ...pieces,
    { shape: tail, depth: .192 },
    { shape: swanBody, depth: .165 },
    { shape: swanWing, depth: .182 },
    { shape: swanNeck, depth: .176 },
    { shape: swanHead, depth: .185 },
  ]
}

function everyday() {
  return [
    ...figure({ at: [-.27,-.11], scale: .82, legs: stance,
      arms: [[[-.13,.23],[-.30,.36],[-.22,.54]], [[.13,.24],[.32,.18],[.44,.26]]] }),
    ...figure({ at: [.29,-.22], scale: .64, legs: stance,
      arms: [[[-.13,.25],[-.30,.33],[-.44,.33]], arms[1]] }),
    { shape: oval(-.45,.39,.082,.118,.58), depth: .168 },
  ]
}

function pattern(): Piece[] {
  const lattice: Piece[] = []
  for (const y of [-.16, .07, .30, .53]) {
    for (const x of [-.33, -.11, .11, .33]) {
      const diamond = polygon([[x,y+.112],[x+.096,y],[x,y-.112],[x-.096,y]])
      const hole = new Path()
      hole.moveTo(x,y+.052)
      hole.lineTo(x-.048,y)
      hole.lineTo(x,y-.052)
      hole.lineTo(x+.048,y)
      hole.closePath()
      diamond.holes.push(hole)
      lattice.push({ shape: diamond, depth: .135 })
    }
  }
  return [...lattice,
    { shape: oval(-.31,-.46,.15,.098), depth: .175 },
    { shape: oval(-.435,-.415,.085,.085,.55), depth: .198 },
    { shape: ribbon([[-.43,-.47],[-.47,-.57],[-.53,-.57]], .032), depth: .188 },
    { shape: oval(.32,-.46,.148,.094), depth: .175 },
    { shape: oval(.432,-.408,.092,.084,.60), depth: .198 },
    { shape: ribbon([[.22,-.43],[.17,-.36],[.20,-.31]], .025), depth: .165 },
    ...[-.37,-.24,.265,.37].map((x) => ({
      shape: ribbon([[x,-.49],[x-.015,-.57],[x+.015,-.6]],.026), depth: .152,
    })),
  ]
}

const presets = [standing, reclining, cosmic, battle, dancer, serpent, everyday, pattern]

export function sculptNiche(index: number, quality: Quality) {
  const pieces: Piece[] = [
    { shape: cartouche(.69, .86), depth: .11 },
    { shape: cartouche(.605, .775), depth: .062 },
    { shape: polygon([[-.69,-.72],[.69,-.72],[.61,-.79],[-.61,-.79]]), depth: .13 },
    ...presets[index](),
  ]
  const layers = new Map<number, Shape[]>()
  for (const { depth, shape } of pieces) layers.set(depth, [...(layers.get(depth) ?? []), shape])
  const volumes = [...layers].map(([depth, shapes]) => new ExtrudeGeometry(shapes, {
    depth: depth * 1.15,
    steps: 1,
    curveSegments: quality === 'high' ? 6 : quality === 'medium' ? 5 : 2,
    bevelEnabled: quality !== 'lite',
    bevelSegments: quality === 'high' ? 2 : 1,
    bevelThickness: quality === 'high' ? .026 : .018,
    bevelSize: quality === 'high' ? .018 : .014,
  }))
  const relief = mergeGeometries(volumes)
  volumes.forEach((volume) => volume.dispose())
  return relief
}
