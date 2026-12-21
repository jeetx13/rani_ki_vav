/* global document, window, innerHeight, requestAnimationFrame, WebGL2RenderingContext */
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'

const [address = 'http://127.0.0.1:4173/', label = 'before'] = process.argv.slice(2)
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const results = []
try {
  for (const device of [{ name: 'mobile', width: 390, height: 844, dpr: 2 }, { name: 'desktop', width: 1440, height: 900, dpr: 1 }]) {
    const page = await browser.newPage({ viewport: { width: device.width, height: device.height },
      deviceScaleFactor: device.dpr, isMobile: device.name === 'mobile', hasTouch: device.name === 'mobile' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    try {
      await page.addInitScript(() => {
        window.__sceneFrames = []
        let frame = 0
        let recorded = -1
        function heartbeat(time) {
          frame = time
          requestAnimationFrame(heartbeat)
        }
        requestAnimationFrame(heartbeat)
        for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
          const original = WebGL2RenderingContext.prototype[name]
          WebGL2RenderingContext.prototype[name] = function (...args) {
            if (recorded !== frame) {
              recorded = frame
              window.__sceneFrames.push(performance.now())
            }
            return original.apply(this, args)
          }
        }
      })
      await page.goto(address)
      await page.getByRole('button', { name: 'Descend', exact: true }).click({ timeout: 180000 })
      await page.locator('canvas').waitFor()
      await page.waitForTimeout(1800)
      const result = await page.evaluate(async () => {
        const frames = []
        const start = performance.now()
        let previous = start
        const range = document.documentElement.scrollHeight - innerHeight
        await new Promise(resolve => {
          function step(now) {
            const progress = Math.min(1, (now - start) / 8000)
            window.scrollTo(0, range * progress)
            if (now > previous) frames.push({ ms: now - previous, progress })
            previous = now
            if (progress < 1) requestAnimationFrame(step)
            else resolve()
          }
          requestAnimationFrame(step)
        })
        const times = frames.map(f => f.ms).sort((a, b) => a - b)
        const quantile = q => times[Math.min(times.length - 1, Math.floor(times.length * q))]
        const rendered = window.__sceneFrames.filter(time => time >= start)
        const renderIntervals = rendered.slice(1).map((time, index) => time - rendered[index]).sort((a, b) => a - b)
        const scene = renderIntervals.length ? {
          frames: rendered.length, meanMs: renderIntervals.reduce((a, b) => a + b, 0) / renderIntervals.length,
          p95Ms: renderIntervals[Math.floor(renderIntervals.length * .95)], worstMs: renderIntervals.at(-1),
        } : null
        return { scene, frames: times.length, meanMs: times.reduce((a, b) => a + b, 0) / times.length,
          p95Ms: quantile(.95), worstMs: times.at(-1), over50Ms: times.filter(t => t > 50).length,
          slowest: frames.sort((a, b) => b.ms - a.ms).slice(0, 5) }
      })
      if (errors.length) throw new Error(errors.join('\n'))
      results.push({ device: device.name, ...result })
    } finally { await page.close() }
  }
} finally { await browser.close() }
await mkdir('docs/review/descent-performance', { recursive: true })
await writeFile('docs/review/descent-performance/' + label + '.json', JSON.stringify({ note: 'Chromium SwiftShader, relative measurements only', results }, null, 2))
process.stdout.write(JSON.stringify(results, null, 2))

