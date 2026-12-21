import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat } from 'three'

export const reliefMotifs = ['lotus', 'scroll', 'rosette', 'lattice', 'horse', 'elephant', 'lion', 'braid'] as const
type Motif = typeof reliefMotifs[number]
const tileSize = 128
const columns = 4, rows = 2
const clamp = (value: number) => Math.max(0, Math.min(1, value))
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t) }
const ridge = (distance: number, radius: number) => smooth(1 - distance / radius)
const ellipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) =>
  smooth((1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * 5)

function stroke(x: number, y: number, ax: number, ay: number, bx: number, by: number, width: number) {
  const dx = bx - ax, dy = by - ay
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
  return ridge(Math.hypot(x - ax - t * dx, y - ay - t * dy), width)
}

function animal(x: number, y: number, motif: 'horse' | 'elephant' | 'lion') {
  const elephant = motif === 'elephant', lion = motif === 'lion'
  const body = ellipse(x, y, -.17, .02, elephant ? .47 : .43, elephant ? .33 : .23)
  const neck = stroke(x, y, .15, .05, .31, .29, elephant ? .25 : .17)
  const head = ellipse(x, y, .36, .28, elephant ? .25 : .20, elephant ? .27 : .18)
  let legs = 0
  for (const leg of [-.44, -.23, .03, .18]) {
    legs = Math.max(legs, stroke(x, y, leg, -.10, leg + .035, -.49, elephant ? .085 : .047))
  }
  const tail = stroke(x, y, -.48, .08, -.68, lion ? .37 : -.11, .043)
  const snout = elephant ? Math.max(stroke(x, y, .50, .21, .57, -.21, .09), stroke(x, y, .57, -.21, .46, -.37, .075))
    : ellipse(x, y, .53, .21, .17, .085)
  const ear = elephant ? ellipse(x, y, .22, .24, .20, .23) : stroke(x, y, .32, .38, .27, .52, .065)
  const mane = lion ? ridge(Math.abs(Math.hypot(x - .28, y - .25) - .24), .075) : 0
  const silhouette = Math.max(body, neck, head, legs, tail, snout, ear, mane)
  const eye = ellipse(x, y, .43, .31, .034, .034)
  const carving = ridge(Math.abs(y - .03 - .055 * Math.cos(x * 15)), .045) * body
  return Math.max(0, silhouette * .68 + carving * .14 - eye * .35)
}

function motifHeight(motif: Motif, x: number, y: number) {
  const radius = Math.hypot(x, y), angle = Math.atan2(y, x)
  switch (motif) {
    case 'lotus': {
      const petal = .47 + .17 * Math.cos(angle * 8)
      const flower = smooth((petal - radius) * 13)
      const vein = ridge(Math.abs(Math.sin(angle * 8)) * radius, .055) * smooth((radius - .14) * 10)
      return flower * (.46 + vein * .23) + ellipse(x, y, 0, 0, .20, .20) * .24
    }
    case 'scroll': {
      const u = Math.abs(x) - .32, v = y * Math.sign(x || 1)
      const r = Math.hypot(u, v), a = Math.atan2(v, u)
      const curl = ridge(Math.abs(Math.sin(a + r * 13)) * r, .055) * smooth((.54 - r) * 9)
      return Math.max(curl * .72, stroke(x, y, -.62, -.33, .62, .33, .065) * .52)
    }
    case 'rosette': {
      const petals = ridge(Math.abs(radius - (.47 + .10 * Math.cos(angle * 10))), .085)
      const eyes = Math.max(ellipse(x, y, -.18, .08, .10, .085), ellipse(x, y, .18, .08, .10, .085))
      const arch = ellipse(x, y, 0, -.1, .22, .16) * .45
      return Math.max(petals * .63, ellipse(x, y, 0, 0, .34, .30) * .42 + eyes * .22 + arch * .24)
    }
    case 'lattice': {
      const a = ridge(Math.abs(Math.sin((x + y) * Math.PI * 3.5)), .28)
      const b = ridge(Math.abs(Math.sin((x - y) * Math.PI * 3.5)), .28)
      return Math.max(a, b) * .60 + a * b * .11
    }
    case 'horse': case 'elephant': case 'lion':
      return animal(x, y, motif)
    case 'braid': {
      const leaves = ridge(Math.abs(radius - (.39 + .19 * Math.sin(angle * 5))), .08)
      return leaves * .65 + ellipse(x, y, 0, 0, .13, .13) * .30
    }
  }
}

export function bakeReliefAtlas() {
  const width = tileSize * columns, height = tileSize * rows
  const heights = new Float32Array(width * height)
  const pixels = new Uint8Array(width * height * 4)
  for (let tile = 0; tile < reliefMotifs.length; tile++) {
    const tx = (tile % columns) * tileSize, ty = Math.floor(tile / columns) * tileSize
    for (let py = 0; py < tileSize; py++) for (let px = 0; px < tileSize; px++) {
      const x = px / (tileSize - 1) * 2 - 1, y = py / (tileSize - 1) * 2 - 1
      const edge = Math.max(Math.abs(x), Math.abs(y))
      const moulding = ridge(Math.abs(edge - .84), .08) * .56 + ridge(Math.abs(edge - .69), .044) * .30
      const carved = motifHeight(reliefMotifs[tile], x / .68, y / .68) * smooth((.68 - edge) * 22)
      const tooling = .014 * Math.sin(x * 83 + y * 17) * Math.sin(y * 59 - x * 23)
      heights[(ty + py) * width + tx + px] = clamp(.13 + moulding + carved + tooling)
    }
    const at = (x: number, y: number) => heights[(ty + Math.min(tileSize - 1, Math.max(0, y))) * width + tx + Math.min(tileSize - 1, Math.max(0, x))]
    for (let py = 0; py < tileSize; py++) for (let px = 0; px < tileSize; px++) {
      const center = at(px, py)
      const dx = (at(px - 1, py) - at(px + 1, py)) * 4.6
      const dy = (at(px, py - 1) - at(px, py + 1)) * 4.6
      const length = Math.hypot(dx, dy, 1)
      const cavity = clamp(.45 + center * .55 - Math.max(0, (at(px - 2, py) + at(px + 2, py) + at(px, py - 2) + at(px, py + 2)) / 4 - center) * .6)
      const index = ((ty + py) * width + tx + px) * 4
      pixels[index] = Math.round(255 * (.5 + .5 * dx / length))
      pixels[index + 1] = Math.round(255 * (.5 + .5 * dy / length))
      pixels[index + 2] = Math.round(255 * center)
      pixels[index + 3] = Math.round(255 * cavity)
    }
  }
  return { width, height, pixels }
}

export function createReliefAtlas() {
  const { width, height, pixels } = bakeReliefAtlas()
  const atlas = new DataTexture(pixels, width, height, RGBAFormat)
  atlas.minFilter = LinearMipmapLinearFilter
  atlas.magFilter = LinearFilter
  atlas.generateMipmaps = true
  atlas.anisotropy = 2
  atlas.needsUpdate = true
  return atlas
}
