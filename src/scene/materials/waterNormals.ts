import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three'
import { field } from './stoneTextures'

// A periodic height field and its derivatives are baked once. Two moving
// samples give the water its surface detail without per-pixel fractal noise.
export function bakeWaterNormals(size = 128) {
  const broad = field(11, 9, 472)
  const middle = field(23, 27, 861)
  const fine = field(49, 43, 293)
  const height = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size
      height[y * size + x] = broad(u, v) * .57 + middle(u, v) * .28 + fine(u, v) * .15
    }
  }
  const sample = (x: number, y: number) => height[((y + size) % size) * size + (x + size) % size]
  const data = new Uint8Array(size * size * 4)
  const encode = (value: number) => Math.round(255 * Math.max(0, Math.min(1, .5 + value * .5)))
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      // Derivatives in unit UV, normalized to a conservative range.
      data[i] = encode((sample(x + 1, y) - sample(x - 1, y)) * size / 16)
      data[i + 1] = encode((sample(x, y + 1) - sample(x, y - 1)) * size / 16)
      data[i + 2] = Math.round(height[y * size + x] * 255)
      data[i + 3] = 255
    }
  }
  return data
}

export function createWaterNormals() {
  const size = 128
  const texture = new DataTexture(bakeWaterNormals(size), size, size, RGBAFormat)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
