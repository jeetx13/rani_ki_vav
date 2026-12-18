/* global window, document, HTMLCanvasElement */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const address = process.argv[2] ?? 'http://127.0.0.1:4173/'
const directory = process.argv[3] ?? 'docs/review/r1'
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const report = {}

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' })
  page.setDefaultTimeout(180_000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    const canvases = new Set()
    window.__webglCanvases = canvases
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind === 'webgl2' || kind === 'webgl') canvases.add(this)
      return original.call(this, kind, ...args)
    }
  })

  await page.goto(new URL('?debug=1&skipGate=1&p=0&quality=medium&perf=1', address).href)
  await page.locator('canvas[data-warmed=true]').waitFor()
  const initial = await page.evaluate(() => window.__rkvPerf())
  const original = await page.locator('canvas').elementHandle()
  const switches = []
  for (const [quality, progress] of [['high', .45], ['lite', .7], ['medium', .88], ['high', 1], ['medium', 0]]) {
    await page.evaluate(([quality, progress]) => {
      window.__rkv.setQuality(quality)
      window.__rkv.setProgress(progress)
    }, [quality, progress])
    await page.waitForFunction(([quality, progress]) => {
      const r = window.__rkvPerf()
      return r.tier === quality && document.querySelector('canvas').dataset.cameraProgress === progress.toFixed(5)
    }, [quality, progress])
    const result = await page.evaluate(() => window.__rkvPerf())
    assert.equal(result.programCount, initial.warmupProgramCount)
    assert.equal(result.programPeakAfterWarmup, initial.warmupProgramCount)
    assert.equal(result.canvasMounts, 1)
    switches.push({ quality, progress, programs: result.programCount, canvasMounts: result.canvasMounts })
  }
  const sameCanvas = await original.evaluate((node) => node === document.querySelector('canvas'))
  assert.ok(sameCanvas)
  const webglCanvases = await page.evaluate(() => window.__webglCanvases.size)
  assert.equal(webglCanvases, 1)
  report.tiers = { warmupPrograms: initial.warmupProgramCount, switches, sameCanvas, webglCanvases }

  await page.goto(new URL('?perf=1', address).href)
  await page.getByRole('button', { name: 'Descend', exact: true }).click()
  await page.locator('#sun').waitFor()
  await page.waitForTimeout(1800)
  const idleStart = await page.evaluate(() => ({ frames: window.__rkvPerf().renderedFrames, time: performance.now() }))
  await page.waitForTimeout(3000)
  const idle = await page.evaluate((start) => {
    const frames = window.__rkvPerf().renderedFrames - start.frames
    const seconds = (performance.now() - start.time) / 1000
    return { frames, seconds, fps: frames / seconds }
  }, idleStart)
  console.log(JSON.stringify({ idle, errors, state: await page.evaluate(() => ({
    reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    hidden: document.hidden,
    experience: Boolean(document.querySelector('main.descent')),
    report: window.__rkvPerf(),
  })) }))
  assert.ok(idle.frames > 0 && idle.fps <= 30.5)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const hiddenStart = await page.evaluate(() => window.__rkvPerf().renderedFrames)
  await page.waitForTimeout(800)
  const hiddenFrames = await page.evaluate((start) => window.__rkvPerf().renderedFrames - start, hiddenStart)
  assert.equal(hiddenFrames, 0)
  await page.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForFunction((start) => window.__rkvPerf().renderedFrames > start, hiddenStart)
  await page.evaluate(() => { window.location.hash = 'reading' })
  await page.locator('.reading:not(.reading--overlay)').waitFor()
  await page.locator('#scroll[aria-hidden=true]').waitFor({ state: 'attached' })
  await page.evaluate(() => { window.location.hash = '' })
  await page.getByRole('button', { name: 'Descend', exact: true }).click({ trial: true })
  assert.equal(await page.evaluate(() => window.__rkvPerf().canvasMounts), 1)
  report.scheduling = { idle, hiddenFramesIn800Ms: hiddenFrames, resumed: true, canvasMountsAfterReading: 1 }
  assert.deepEqual(errors, [])
  await mkdir(directory, { recursive: true })
  await writeFile(`${directory}/stability.json`, JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
} finally {
  await browser.close()
}
