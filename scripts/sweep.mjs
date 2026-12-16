/* global document, requestAnimationFrame, window */
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = new URL(process.argv[2] ?? 'http://127.0.0.1:4173/')
for (const [key, value] of Object.entries({ debug: '1', skipGate: '1', hud: '1', p: '0' })) {
  url.searchParams.set(key, value)
}

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 320 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  async function run(quality, progressValues) {
    url.searchParams.set('quality', quality)
    await page.goto(url.href, { waitUntil: 'domcontentloaded' })
    await page.locator('canvas[data-camera-position][data-draw-calls]').waitFor()

    return page.evaluate(async (values) => {
      async function seek(progress) {
        window.__rkv.setProgress(progress)
        for (let wait = 0; wait < 180; wait++) {
          await new Promise(requestAnimationFrame)
          const frame = document.querySelector('canvas')?.dataset
          if (frame?.cameraProgress !== progress.toFixed(5) || !frame.drawCalls) continue
          return {
            position: frame.cameraPosition.split(',').map(Number),
            rotation: frame.cameraOrientation.split(',').map(Number),
            calls: Number(frame.drawCalls),
            triangles: Number(frame.triangles),
            points: Number(frame.points),
          }
        }
        throw new Error(`Camera frame did not settle at p=${progress}`)
      }

      let previous
      let maxDistance = 0
      let maxAngle = 0
      let maxAngleAt = 0
      let maxDepth = 0
      let sawTank = false
      let saw25 = false
      const jumps = []
      const peak = { calls: 0, triangles: 0, points: 0 }
      for (const progress of values) {
        const frame = await seek(progress)
        const { depth } = window.__rkv.state()
        const marked = document.querySelector('.depth-ruler__landmark--tank')?.getAttribute('data-reached')
        if (depth > 23 && marked === 'true') sawTank = true
        if (depth > 25.05 && document.querySelectorAll('.depth-ruler__tick--passed').length === 6) saw25 = true
        maxDepth = Math.max(maxDepth, depth)
        for (const key of Object.keys(peak)) peak[key] = Math.max(peak[key], frame[key])
        if (previous) {
          const distance = Math.hypot(...frame.position.map((axis, index) => axis - previous.position[index]))
          const cosine = Math.abs(frame.rotation.reduce((dot, axis, index) => dot + axis * previous.rotation[index], 0))
          const angle = 2 * Math.acos(Math.min(1, cosine)) * 180 / Math.PI
          maxDistance = Math.max(maxDistance, distance)
          if (angle > maxAngle) { maxAngle = angle; maxAngleAt = progress }
          if (distance > 2) jumps.push({ p: progress, metres: distance })
        }
        previous = frame
      }

      const final = window.__rkv.state()
      const closing = document.querySelector('.closing output')?.textContent
      const context = document.querySelector('canvas').getContext('webgl2')
      return { jumps, maxDistance, maxAngle, maxAngleAt, maxDepth, sawTank, saw25, final, closing, peak,
        antialias: context.getContextAttributes().antialias }
    }, progressValues)
  }

  const steps = 400
  const result = await run('medium', Array.from({ length: steps + 1 }, (_, index) => index / steps))
  const lite = await run('lite', [0, .12, .62, .68, .8, .88, 1])

  for (const { p, metres } of result.jumps) console.error(`Camera jump at p=${p}: ${metres.toFixed(3)} m`)
  console.log(JSON.stringify({
    frames: steps + 1, steps, maxDistance: result.maxDistance, maxAngle: result.maxAngle, maxAngleAt: result.maxAngleAt,
    maxDepth: result.maxDepth, finalDepth: result.final.depth, jumps: result.jumps.length,
    medium: result.peak, lite: { ...lite.peak, antialias: lite.antialias },
  }, null, 2))
  assert.equal(result.jumps.length, 0)
  assert.ok(result.maxAngle < 16, 'The camera should turn continuously between rendered steps')
  assert.ok(result.sawTank, 'Tank landmark should appear after the 22 m crossing')
  assert.ok(result.saw25, 'The 25 m ruler tick should light at the bottom')
  assert.equal(result.final.maxDepth, result.maxDepth)
  assert.equal(Math.round(result.final.maxDepth), 25)
  assert.match(result.closing ?? '', /25\s*M/)
  assert.equal(result.final.progress, 1)
  assert.ok(result.peak.calls < 150 && result.peak.triangles < 250000 && result.peak.points === 150)
  assert.ok(lite.peak.triangles < 120000)
  assert.equal(lite.peak.points, 0)
  assert.equal(lite.antialias, false)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
