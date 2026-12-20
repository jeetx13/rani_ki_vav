import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { PNG } from 'pngjs'

const linear = value => {
  const channel = value / 255
  return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4
}
const luminance = rgb => .2126 * linear(rgb[0]) + .7152 * linear(rgb[1]) + .0722 * linear(rgb[2])

export function contrastRatio(first, second) {
  const a = luminance(first), b = luminance(second)
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
}

// The two screenshots differ only in text fill. Background pixels therefore
// include the actual composited scene, scrim, surface and static text shadow.
export function measureContrast(foregroundPng, backgroundPng, runs) {
  const foreground = PNG.sync.read(foregroundPng)
  const background = PNG.sync.read(backgroundPng)
  if (foreground.width !== background.width || foreground.height !== background.height) {
    throw new Error('Text and background screenshots have different dimensions')
  }
  const results = []
  for (const run of runs) {
    const threshold = run.size >= 24 || (run.size >= 18.66 && run.weight >= 700) ? 3 : 4.5
    if (run.disabled) {
      results.push({ ...run, threshold, exempt: 'disabled control' })
      continue
    }
    const [r, g, b, alpha = 1] = run.color
    const opacity = alpha * run.opacity
    const sample = []
    let peakCoverage = 0
    const left = Math.max(0, Math.floor(run.x))
    const right = Math.min(background.width, Math.ceil(run.x + run.width))
    const top = Math.max(0, Math.floor(run.y))
    const bottom = Math.min(background.height, Math.ceil(run.y + run.height))
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const i = (y * background.width + x) * 4
        const bg = [background.data[i], background.data[i + 1], background.data[i + 2]]
        const full = [r, g, b].map((value, channel) => value * opacity + bg[channel] * (1 - opacity))
        const delta = full.map((value, channel) => value - bg[channel])
        const observed = delta.map((_, channel) => foreground.data[i + channel] - bg[channel])
        const norm = delta.reduce((sum, value) => sum + value * value, 0)
        if (norm < 1) continue
        const coverage = delta.reduce((sum, value, channel) => sum + value * observed[channel], 0) / norm
        if (coverage < .35 || coverage > 1.25) continue
        peakCoverage = Math.max(peakCoverage, coverage)
        sample.push({ coverage, ratio: contrastRatio(full, bg) })
      }
    }
    // Sample only the most covered glyph pixels, excluding antialiasing fringes.
    // The ratio uses the nominal full-coverage foreground over the same pixels.
    const ratios = sample.filter(pixel => pixel.coverage >= Math.max(.35, peakCoverage * .83))
      .map(pixel => pixel.ratio).sort((a, b) => a - b)
    if (!ratios.length) {
      // A line box can intersect a viewport by its leading alone. When the
      // clipping removed the glyph itself there is no rendered text to compare.
      if (run.clipped && (run.height < run.size * .35 || run.width < 1)) {
        results.push({ ...run, threshold, exempt: 'clipped text boundary, no painted glyph', pixels: 0 })
        continue
      }
      results.push({ ...run, threshold, unmeasured: true, pixels: 0 })
      continue
    }
    const ratio = ratios[0]
    results.push({ ...run, threshold, ratio: Number(ratio.toFixed(3)), pixels: ratios.length, pass: ratio >= threshold })
  }
  return results
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const file = process.argv[2] ?? 'docs/review/polish/baseline/contrast.json'
  const report = JSON.parse(await readFile(file, 'utf8'))
  const measured = report.flatMap(state => state.text.map(run => ({ state: state.state, viewport: state.viewport, ...run })))
  const failures = measured.filter(run => run.pass === false)
  const unmeasured = measured.filter(run => run.unmeasured)
  console.log(JSON.stringify({ measured: measured.length, failures: failures.length,
    unmeasured: unmeasured.length, sample: [...failures, ...unmeasured].slice(0, 20) }, null, 2))
  if (failures.length || unmeasured.length) process.exitCode = 1
}
