/* global document, window, PerformanceObserver, requestAnimationFrame */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const [address = 'http://127.0.0.1:4173/', directory = 'docs/review/polish/pol3'] = process.argv.slice(2)
await mkdir(directory, { recursive: true })
const browser = await chromium.launch()
const results = []
try {
  for (const [width, height] of [[320, 700], [390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    let releaseFonts
    const fontGate = new Promise(resolve => { releaseFonts = resolve })
    try {
      await page.addInitScript(() => {
        window.__fontShifts = []
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.__fontShifts.push({ value: entry.value, time: entry.startTime })
          }
        }).observe({ type: 'layout-shift', buffered: true })
      })
      // Isolate the prerendered Gate while the real font responses are held.
      await page.route('**/assets/*.js', route => route.abort())
      await page.route('**/*.woff2', async route => {
        await fontGate
        await route.continue()
      })
      await page.goto(address, { waitUntil: 'domcontentloaded' })
      const snapshot = () => page.evaluate(async () => {
        await new Promise(resolve => requestAnimationFrame(resolve))
        await new Promise(resolve => requestAnimationFrame(resolve))
        return {
          fontStatus: document.fonts.status,
          elements: ['.gate h1', '.gate__subtitle', '.gate__button', '.gate__note'].map(selector => {
            const bounds = document.querySelector(selector).getBoundingClientRect()
            return { selector, x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }
          }),
        }
      })
      const fallback = await snapshot()
      assert.equal(fallback.fontStatus, 'loading', 'The bundled font responses were not held')
      releaseFonts()
      await page.evaluate(() => document.fonts.ready)
      const bundled = await snapshot()
      const shifts = await page.evaluate(() => window.__fontShifts)
      const cls = shifts.reduce((sum, entry) => sum + entry.value, 0)
      results.push({ viewport: `${width}x${height}`, fallback, bundled, shifts, cls })
      await writeFile(join(directory, 'font-swap.json'), JSON.stringify(results, null, 2) + '\n')
      console.log(`${width}x${height}: font-swap CLS ${cls.toFixed(5)}`)
    } finally {
      releaseFonts()
      await page.close()
    }
  }
  assert.ok(results.every(result => result.cls <= .02), 'Font-swap CLS exceeds the queue gate')
} finally {
  await browser.close()
}
