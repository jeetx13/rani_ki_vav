/* global document, window, getComputedStyle */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const address = process.argv[2] ?? 'http://127.0.0.1:4173/'
const pass = process.argv[3] ?? 'after'
assert.ok(['before', 'after'].includes(pass))
const directory = 'docs/review/r5a'
await mkdir(directory, { recursive: true })
const report = { pass, viewports: [] }
const failures = []
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })

try {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: width === 390, hasTouch: width === 390, deviceScaleFactor: 1 })
    page.setDefaultTimeout(120_000)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8 })
      Object.defineProperty(navigator, 'deviceMemory', { value: 4 })
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.goto(new URL('?perf=1', address).href, { waitUntil: 'domcontentloaded' })
    const gate = page.locator('.gate')
    const descend = page.getByRole('button', { name: 'Descend', exact: true })
    await descend.waitFor()
    await page.locator('canvas[data-warmed=true]').waitFor()
    await page.waitForTimeout(750)
    const canvas = await page.locator('.descent__stage canvas').elementHandle()
    const before = await page.evaluate(() => ({
      fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
      stageOpacity: getComputedStyle(document.querySelector('.descent__experience')).opacity,
      live: document.querySelector('.gate').classList.contains('gate--live'),
      metrics: window.__rkvPerf(),
    }))
    await page.locator('.perf-overlay').evaluate(node => { node.style.visibility = 'hidden' })
    await page.screenshot({ path: `${directory}/gate-${pass}-${width}x${height}.png` })
    await page.waitForTimeout(1200)
    const breathingFrames = await page.evaluate(() => window.__rkvPerf().renderedFrames) - before.metrics.renderedFrames
    await descend.click()
    await gate.waitFor({ state: 'detached' })
    await page.locator('#sun').waitFor()
    await page.waitForTimeout(300)
    const after = await page.evaluate(() => window.__rkvPerf())
    const audioTimings = await page.evaluate(() => Object.fromEntries(performance.getEntriesByType('measure')
      .filter(entry => entry.name.startsWith('rkv-audio-')).map(entry => [entry.name, entry.duration])))
    const sameCanvas = await canvas.evaluate(node => node === document.querySelector('.descent__stage canvas'))
    await page.screenshot({ path: `${directory}/descended-${pass}-${width}x${height}.png` })
    report.viewports.push({ width, height, before, after, breathingFrames, sameCanvas, audioTimings, errors })
    if (pass === 'after') {
      if (!before.live || before.stageOpacity !== '1' || breathingFrames < 1) failures.push(`${width}: S1 is not visibly animating behind Gate`)
      if (!sameCanvas || after.canvasMounts !== 1 || after.programCount !== before.metrics.warmupProgramCount) failures.push(`${width}: Canvas or program count changed`)
      if (before.metrics.cameraProgress !== 0 || after.cameraProgress !== 0) failures.push(`${width}: transition moved the S1 camera`)
      if (after.worstTransitionFrameMs === null || after.worstTransitionFrameMs > 100) failures.push(`${width}: transition frame ${after.worstTransitionFrameMs} ms`)
      if (errors.length) failures.push(`${width}: ${errors.join('; ')}`)
    }
    await page.close()
  }

  if (pass === 'after') {
    await writeFile(`${directory}/gate-${pass}.json`, JSON.stringify({ ...report, failures }, null, 2) + '\n')
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    await page.goto(new URL('?perf=1', address).href)
    await page.getByRole('button', { name: 'Descend', exact: true }).waitFor({ timeout: 120_000 })
    const frames = await page.evaluate(() => window.__rkvPerf().renderedFrames)
    await page.waitForTimeout(750)
    if (await page.evaluate(() => window.__rkvPerf().renderedFrames) !== frames) failures.push('reduced motion: Gate animated')
    await page.emulateMedia({ forcedColors: 'active' })
    await page.keyboard.press('Tab')
    if (!await page.getByRole('button', { name: 'Descend', exact: true }).evaluate(node => node.matches(':focus-visible'))) failures.push('forced colors: Descend focus ring unavailable')
    await page.screenshot({ path: `${directory}/gate-after-forced-colors.png` })
    await page.getByRole('button', { name: 'Descend', exact: true }).click()
    await page.locator('.gate').waitFor({ state: 'detached' })
    await page.locator('#sun').waitFor()
    if (!await page.getByRole('button', { name: 'Auto' }).isDisabled()) failures.push('reduced motion: Auto enabled')
    report.reducedMotion = failures.some(failure => failure.startsWith('reduced motion:')) ? 'fail' : 'pass'
    report.forcedColors = failures.some(failure => failure.startsWith('forced colors:')) ? 'fail' : 'pass'
    await page.close()
  }
  report.failures = failures
  await writeFile(`${directory}/gate-${pass}.json`, JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report.viewports.map(({ width, height, before, after, breathingFrames, sameCanvas, audioTimings }) => ({
    width, height, fcp: before.fcp, live: before.live, stageOpacity: before.stageOpacity,
    breathingFrames, transitionMs: after.worstTransitionFrameMs, programs: after.programCount, sameCanvas, audioTimings,
  })), null, 2))
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}
