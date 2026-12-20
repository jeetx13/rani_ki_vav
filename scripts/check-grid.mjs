/* global document, window, getComputedStyle */
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const [address = 'http://127.0.0.1:4173/', directory = 'docs/review/polish/pol3', selected] = process.argv.slice(2)
const viewports = [[320, 700], [360, 740], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [844, 390]]
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const reportPath = join(directory, 'grid-check.json')
let report = []
try {
  report = JSON.parse(await readFile(reportPath, 'utf8'))
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
try {
  for (const [width, height] of viewports) {
    const viewport = `${width}x${height}`
    if (selected && selected !== viewport) continue
    if (!selected && report.some(result => result.viewport === viewport && result.checks.every(check => check.error <= 1))) continue
    report = report.filter(result => result.viewport !== viewport)
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    page.setDefaultTimeout(180000)
    try {
      await page.goto(new URL('?debug=1&skipGate=1&p=.2&quality=medium&grid=1', address).href)
      await page.locator('canvas[data-camera-progress="0.20000"]').waitFor()
      await page.locator('.caption__words').waitFor()
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(850)
      const expected = width >= 1200 ? 56 : width >= 768 ? 24 : 16
      const edges = await page.evaluate(() => {
        const rect = selector => {
          const { left, right, width } = document.querySelector(selector).getBoundingClientRect()
          return { left, right, width }
        }
        return {
          overlay: document.documentElement.hasAttribute('data-grid'),
          wordmark: rect('.hud__wordmark'), depth: rect('.hud__depth'),
          tools: rect('.hud__tools'), premium: rect('.hud__premium'), caption: rect('.caption'),
          captionMeasure: parseFloat(getComputedStyle(document.querySelector('.caption')).maxWidth),
        }
      })
      assert.equal(edges.overlay, true)
      const checks = []
      const align = (label, actual, target) => checks.push({ label, actual, target, error: Math.abs(actual - target) })
      align('wordmark', edges.wordmark.left, expected)
      align('depth ruler', edges.depth.left, expected)
      align('caption', edges.caption.left, expected + 44)
      align('tools', edges.tools.left, width - expected - edges.tools.width)
      align('premium tools', edges.premium.left, width - expected - edges.premium.width)
      assert.ok(edges.caption.width <= edges.captionMeasure + 1, 'Caption exceeds its 22ch measure')
      if ([390, 1440].includes(width)) await page.screenshot({ path: join(directory, `grid-${width}x${height}.png`) })
      await page.evaluate(() => window.__rkv.setProgress(1))
      await page.locator('canvas[data-camera-progress="1.00000"]').waitFor()
      await page.locator('.closing').waitFor()
      await page.waitForTimeout(700)
      const closing = await page.locator('.closing').boundingBox()
      align('closing card', closing.x, width - expected - closing.width)
      await page.getByRole('button', { name: 'Sources', exact: true }).click()
      await page.locator('dialog[open]').waitFor()
      await page.waitForTimeout(400)
      const sources = await page.locator('dialog[open]').boundingBox()
      align('sources card', sources.x, width < 768 ? expected : width - expected - sources.width)
      await page.keyboard.press('Escape')
      await page.locator('dialog').waitFor({ state: 'detached' })
      await page.getByRole('link', { name: 'Reading mode' }).click()
      await page.locator('.reading:not(.reading--overlay)').waitFor()
      await page.evaluate(() => document.fonts.ready)
      const reading = await page.evaluate(() => {
        const container = document.querySelector('.reading__hero-inner')
        return { container: container.getBoundingClientRect().left, content: container.firstElementChild.getBoundingClientRect().left }
      })
      align('reading content', reading.content, reading.container + expected)
      report.push({ viewport, margin: expected, checks, captionMeasure: edges.captionMeasure })
      await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n')
      console.log(`${width}x${height}: ${checks.length} edge checks, max error ${Math.max(...checks.map(check => check.error)).toFixed(2)}px`)
    } finally {
      await page.close()
    }
  }
  assert.ok(report.flatMap(result => result.checks).every(check => check.error <= 1), 'A grid edge differs by over 1 px')
} finally {
  await browser.close()
}
