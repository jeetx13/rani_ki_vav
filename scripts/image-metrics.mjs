import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { PNG } from 'pngjs'

const linear = Array.from({ length: 256 }, (_, value) => {
  const s = value / 255
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4
})

export async function imageMetrics(filename) {
  const { width, height, data } = PNG.sync.read(await readFile(filename))
  const luminance = new Float64Array(width * height)
  let top = 0, bottom = 0, topCount = 0, bottomCount = 0
  let hueSin = 0, hueCos = 0, hueCount = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const [r, g, b] = data.subarray(4 * i, 4 * i + 3)
      const l = .2126 * linear[r] + .7152 * linear[g] + .0722 * linear[b]
      luminance[i] = l
      if (y < Math.floor(height / 3)) { top += l; topCount++ }
      if (y >= Math.ceil(height * 2 / 3)) { bottom += l; bottomCount++ }

      const max = Math.max(r, g, b), min = Math.min(r, g, b)
      const delta = max - min
      if (delta === 0) continue
      const sector = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta
      const angle = sector * Math.PI / 3
      hueSin += Math.sin(angle)
      hueCos += Math.cos(angle)
      hueCount++
    }
  }

  // Central half of each dimension, using a four-neighbour Laplacian.
  let sum = 0, sumSquares = 0, count = 0
  for (let y = Math.max(1, Math.floor(height / 4)); y < Math.min(height - 1, Math.ceil(height * 3 / 4)); y++) {
    for (let x = Math.max(1, Math.floor(width / 4)); x < Math.min(width - 1, Math.ceil(width * 3 / 4)); x++) {
      const i = y * width + x
      const lap = luminance[i - 1] + luminance[i + 1] + luminance[i - width] + luminance[i + width] - 4 * luminance[i]
      sum += lap
      sumSquares += lap * lap
      count++
    }
  }
  const resultant = hueCount ? Math.hypot(hueSin, hueCos) / hueCount : 0
  return {
    width, height,
    meanLuminanceTopThird: topCount ? top / topCount : null,
    meanLuminanceBottomThird: bottomCount ? bottom / bottomCount : null,
    laplacianVarianceCentral: count ? Math.max(0, sumSquares / count - (sum / count) ** 2) : null,
    hueStdDevDegrees: hueCount ? Math.sqrt(-2 * Math.log(Math.min(1, Math.max(Number.EPSILON, resultant)))) * 180 / Math.PI : null,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (!process.argv[2]) throw new Error('Usage: node scripts/image-metrics.mjs <image.png>')
  console.log(JSON.stringify(await imageMetrics(process.argv[2]), null, 2))
}
