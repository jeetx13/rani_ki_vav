import { Data3DTexture, LinearFilter, RedFormat, RepeatWrapping } from 'three'

const latticeSize = 32
const fract = (n: number) => n - Math.floor(n)

// Store the value field once. The shader's cubic coordinate easing is identical
// to interpolating the eight lattice corners, with hardware trilinear sampling.
export function createNoiseTexture() {
  const data = new Uint8Array(latticeSize ** 3)
  for (let z = 0; z < latticeSize; z++) {
    for (let y = 0; y < latticeSize; y++) {
      for (let x = 0; x < latticeSize; x++) {
        let r = fract(x * .1031), g = fract(y * .1031), b = fract(z * .1031)
        const offset = r * (g + 33.33) + g * (b + 33.33) + b * (r + 33.33)
        r += offset
        g += offset
        b += offset
        data[(z * latticeSize + y) * latticeSize + x] = Math.round(fract((r + g) * b) * 255)
      }
    }
  }
  const texture = new Data3DTexture(data, latticeSize, latticeSize, latticeSize)
  texture.name = 'procedural-value-lattice'
  texture.format = RedFormat
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export const noiseGlsl = /* glsl */`
  uniform highp sampler3D uNoiseField;
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f*f*(3.0-2.0*f);
    return texture(uNoiseField,(i+f+.5)/${latticeSize}.0).r;
  }
  float fbm(vec3 p) {
    return noise3(p)*.57 + noise3(p*2.03+6.4)*.28 + noise3(p*4.06-3.8)*.15;
  }
`
