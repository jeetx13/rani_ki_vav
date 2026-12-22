import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, RGBAFormat } from 'three'
import type { Quality } from '../../lib/quality'

export const stoneTextureSize = { high: 1024, medium: 512, lite: 256 } as const
const anisotropy = { high: 4, medium: 2, lite: 1 }
const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (n: number) => n * n * (3 - 2 * n)
const threshold = (a: number, b: number, n: number) => smooth(clamp((n - a) / (b - a)))
const linearBytes = Uint8Array.from({ length: 256 }, (_, byte) => {
  const s = byte / 255
  return Math.round((s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4) * 255)
})

// Periodic value fields are generated on the CPU and sampled only while baking.
export function field(width: number, height: number, seed: number) {
  const cells = new Float32Array(width * height)
  let state = seed
  for (let i = 0; i < cells.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    cells[i] = state / 4294967296
  }
  return (u: number, v: number) => {
    const x = u * width, y = v * height
    const ix = Math.floor(x), iy = Math.floor(y)
    const a = ((ix % width) + width) % width
    const b = ((iy % height) + height) % height
    const nextX = (a + 1) % width, nextY = (b + 1) % height
    const tx = smooth(x - ix), ty = smooth(y - iy)
    return mix(mix(cells[b * width + a], cells[b * width + nextX], tx),
      mix(cells[nextY * width + a], cells[nextY * width + nextX], tx), ty)
  }
}

type StoneBake = { size: number; albedo: Uint8Array<ArrayBuffer>; height: Float32Array; cavity: Float32Array }

export function bakeStone(size: number): StoneBake {
  const broad = field(7, 9, 188)
  const warp = field(11, 13, 281)
  const strata = field(12, 63, 637)
  const mineral = field(31, 37, 823)
  const pores = field(93, 107, 9121)
  const sand = field(211, 197, 3867)
  const speck = field(373, 347, 1291)
  const albedo = new Uint8Array(size * size * 4)
  const height = new Float32Array(size * size)
  const cavity = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      const i = y * size + x
      const cloud = broad(u, v)
      const waviness = (warp(u, v) - .5) * .046
      const layer = strata(u, v + waviness)
      const vein = threshold(.66, .9, layer)
      const inclusion = mineral(u, v)
      const pore = pores(u, v)
      const grit = sand(u, v)
      const fine = speck(u, v)
      const pit = threshold(.59, .80, pore) * (.46 + .54 * threshold(.36, .76, inclusion))
      const pitRim = threshold(.47, .61, pore) * (1 - threshold(.66, .79, pore))
      const chips = threshold(.72, .99, grit) * threshold(.43, .77, pore)
      const quartz = threshold(.66, .94, grit) * (.35 + .65 * fine)
      const rose = threshold(.45, .82, cloud)
      const green = threshold(.75, .96, inclusion) * .32
      const mineralEdge = threshold(.37, .63, inclusion) - .5
      const variation = (layer - .5) * 32 + mineralEdge * 22 + (grit - .5) * 36 +
        (fine - .5) * 8 + quartz * 14 - pit * 24 + pitRim * 14 - vein * 10
      // Warm dressed sandstone: silt, ochre and soft pale mineral grains without harsh black pits.
      const red = mix(mix(226, 234, rose), 175, green)
      const greenChannel = mix(mix(188, 194, rose), 172, green)
      const blue = mix(mix(140, 162, rose), 144, green)
      // Store linear reflectance so sampling and mipmap averaging are already in lighting space.
      albedo[i * 4] = linearBytes[Math.round(clamp(red + variation, 0, 255))]
      albedo[i * 4 + 1] = linearBytes[Math.round(clamp(greenChannel + variation * .93, 0, 255))]
      albedo[i * 4 + 2] = linearBytes[Math.round(clamp(blue + variation * .78, 0, 255))]
      albedo[i * 4 + 3] = Math.round(cloud * 255)
      height[i] = clamp(.52 + (layer - .5) * .16 + (inclusion - .5) * .10 +
        (grit - .5) * .12 + (fine - .5) * .02 - pit * .12 + pitRim * .02 - chips * .04)
      cavity[i] = clamp(1 - pit * .28 - chips * .10 - vein * .06)
    }
  }
  return { size, albedo, height, cavity }
}

function halve(source: StoneBake): StoneBake {
  const size = source.size / 2
  const albedo = new Uint8Array(size * size * 4)
  const height = new Float32Array(size * size)
  const cavity = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x, a = 2 * (y * source.size + x)
      const b = a + 1, c = a + source.size, d = c + 1
      for (let channel = 0; channel < 4; channel++) {
        albedo[i * 4 + channel] = Math.round((source.albedo[a * 4 + channel] + source.albedo[b * 4 + channel] +
          source.albedo[c * 4 + channel] + source.albedo[d * 4 + channel]) / 4)
      }
      height[i] = (source.height[a] + source.height[b] + source.height[c] + source.height[d]) * .25
      cavity[i] = (source.cavity[a] + source.cavity[b] + source.cavity[c] + source.cavity[d]) * .25
    }
  }
  return { size, albedo, height, cavity }
}

export function packStoneRelief({ size, height, cavity }: StoneBake) {
  const packed = new Uint8Array(size * size * 4)
  // Surface height is about 24 mm over a 2.7 m material tile.
  const scale = size * .024 / (2 * 2.7)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      const left = height[y * size + (x + size - 1) % size], right = height[y * size + (x + 1) % size]
      const down = height[((y + size - 1) % size) * size + x], up = height[((y + 1) % size) * size + x]
      const nx = (left - right) * scale, ny = (down - up) * scale
      const length = Math.hypot(nx, ny, 1)
      packed[i * 4] = Math.round((nx / length * .5 + .5) * 255)
      packed[i * 4 + 1] = Math.round((ny / length * .5 + .5) * 255)
      packed[i * 4 + 2] = Math.round(height[i] * 255)
      packed[i * 4 + 3] = Math.round(cavity[i] * 255)
    }
  }
  return packed
}

function texture(data: Uint8Array<ArrayBuffer>, quality: Quality, color = false) {
  const size = stoneTextureSize[quality]
  const result = new DataTexture(data, size, size, RGBAFormat)
  result.name = `stone-${quality}-${color ? 'albedo' : 'relief'}`
  result.wrapS = result.wrapT = RepeatWrapping
  result.minFilter = LinearMipmapLinearFilter
  result.magFilter = LinearFilter
  result.generateMipmaps = true
  result.anisotropy = anisotropy[quality]
  result.needsUpdate = true
  return result
}

function macroTexture() {
  const size = 64
  const broad = field(7, 9, 188)
  const texels = Uint8Array.from({ length: size * size }, (_, index) =>
    Math.round(broad((index % size) / size, Math.floor(index / size) / size) * 255))
  const result = new DataTexture(texels, size, size, RedFormat)
  result.name = 'stone-macro'
  result.wrapS = result.wrapT = RepeatWrapping
  result.minFilter = LinearMipmapLinearFilter
  result.magFilter = LinearFilter
  result.generateMipmaps = true
  result.needsUpdate = true
  return result
}

export type StoneTextureSet = { albedo: DataTexture; relief: DataTexture; macro: DataTexture }

export type StoneBakeTiers = Record<Quality, { albedo: Uint8Array<ArrayBuffer>; relief: Uint8Array<ArrayBuffer> }>

export function bakeStoneTiers(): StoneBakeTiers {
  const high = bakeStone(stoneTextureSize.high)
  const medium = halve(high)
  const lite = halve(medium)
  const pack = (bake: StoneBake) => ({ albedo: bake.albedo, relief: packStoneRelief(bake) })
  return { high: pack(high), medium: pack(medium), lite: pack(lite) }
}

export function createStoneTextures(bake: StoneBakeTiers): Record<Quality, StoneTextureSet> {
  const macro = macroTexture()
  const create = (quality: Quality) => ({
    albedo: texture(bake[quality].albedo, quality, true),
    relief: texture(bake[quality].relief, quality),
    macro,
  })
  const medium = create('medium')
  return { high: create('high'), medium, lite: medium }
}
