/* global document */
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'

const address = process.argv[2] ?? 'http://127.0.0.1:4173/'
const directory = 'docs/review/descent-performance'
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const rendererSamples = []
try {
  for (const [name, width, height] of [['mobile', 390, 844], ['desktop', 1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    try {
      for (const progress of [.461, .88]) {
        const url = new URL(address)
        url.search = new URLSearchParams({ debug: '1', skipGate: '1', quality: 'medium', p: String(progress) }).toString()
        await page.goto(url.href)
        await page.waitForFunction(p => {
          const canvas = document.querySelector('canvas[data-warmed="true"]')
          return canvas?.dataset.cameraProgress === p.toFixed(5) && Number(canvas.dataset.drawCalls) > 0
        }, progress, { timeout: 180000 })
        await page.screenshot({ path: `${directory}/${name}-${progress}.png` })
        const metrics = await page.locator('canvas[data-warmed="true"]').evaluate(canvas => ({
          calls: Number(canvas.dataset.drawCalls), triangles: Number(canvas.dataset.triangles),
          points: Number(canvas.dataset.points), programs: Number(canvas.dataset.programs),
        }))
        rendererSamples.push({ viewport: name, progress, ...metrics })
      }
      if (errors.length) throw new Error(errors.join('\n'))
    } finally { await page.close() }
  }
} finally { await browser.close() }
await writeFile(`${directory}/renderer-samples.json`, JSON.stringify(rendererSamples, null, 2))
