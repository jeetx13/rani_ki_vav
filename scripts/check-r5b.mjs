/* global document, window, getComputedStyle */
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'

const address = process.argv[2] ?? 'http://127.0.0.1:4173/'
const directory = process.argv[3] ?? 'docs/review/r5b'
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const report = []
const failures = []
const check = (condition, message) => { if (!condition) failures.push(message) }

try {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const size = `${width}x${height}`
    const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 400, hasTouch: width < 400, deviceScaleFactor: 1, acceptDownloads: true })
    page.setDefaultTimeout(120_000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => {
      window.__sharedPhoto = false
      Object.defineProperty(navigator, 'canShare', { value: ({ files }) => files?.[0]?.type === 'image/png' })
      Object.defineProperty(navigator, 'share', { value: async ({ files }) => { window.__sharedPhoto = files[0].size > 0 } })
    })
    await page.goto(new URL('?debug=1&skipGate=1&p=.015&quality=medium&perf=1', address).href)
    const canvas = page.locator('.descent__stage canvas')
    await page.locator('.descent__stage canvas[data-warmed=true]').waitFor()
    await page.locator('.perf-overlay').evaluate(node => { node.style.visibility = 'hidden' })
    const canvasHandle = await canvas.elementHandle()
    const original = await page.evaluate(() => window.__rkvPerf())
    const slider = page.getByRole('slider', { name: /ILLUSTRATIVE/i })
    await slider.waitFor()
    await page.waitForTimeout(1000)
    const light = []
    for (const [value, name] of [[0, 'dawn'], [50, 'noon'], [100, 'dusk']]) {
      await slider.fill(String(value))
      await page.locator(`canvas[data-sun="${value}"]`).waitFor()
      const tint = await canvas.evaluate(node => ({ sun: node.dataset.sun, light: node.dataset.lightTint, sky: node.dataset.skyTint, shaft: node.dataset.shaftTint }))
      light.push(tint)
      await slider.evaluate(node => node.blur())
      await page.screenshot({ path: `${directory}/light-${name}-${size}.png` })
    }
    for (const key of ['light', 'sky', 'shaft']) check(new Set(light.map(value => value[key])).size === 3, `${size}: ${key} grade does not vary`)
    await slider.fill('30')
    await page.locator('canvas[data-sun="30"]').waitFor()

    const section = page.getByRole('button', { name: 'Cross-section', exact: true })
    await section.focus()
    await page.keyboard.press('Enter')
    const panel = page.locator('#section-panel')
    await panel.waitFor()
    check(await panel.locator('[data-section-flight]').count() === 7, `${size}: flight count`)
    check(await panel.locator('[data-section-pavilion]').count() === 4, `${size}: pavilion count`)
    const marker = panel.locator('[data-section-marker]')
    const firstMarker = await marker.getAttribute('transform')
    await page.evaluate(() => window.__rkv.setProgress(.68))
    await page.waitForFunction(first => document.querySelector('[data-section-marker]').getAttribute('transform') !== first, firstMarker)
    const movedMarker = await marker.getAttribute('transform')
    await page.screenshot({ path: `${directory}/section-${size}.png` })
    await page.keyboard.press('Enter')
    await panel.waitFor({ state: 'detached' })
    check(await section.getAttribute('aria-expanded') === 'false', `${size}: section did not close by keyboard`)

    await page.evaluate(() => window.__rkv.setProgress(.461))
    await page.locator('canvas[data-camera-progress="0.46100"]').waitFor()
    const photo = page.getByRole('button', { name: 'Photo mode', exact: true })
    await photo.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Photo mode' })
    await dialog.waitFor()
    const image = dialog.locator('img.share-card')
    await image.waitFor()
    const dimensions = await image.evaluate(async node => { await node.decode(); return [node.naturalWidth, node.naturalHeight] })
    check(dimensions.join('x') === '1080x1350', `${size}: photo dimensions`)
    await page.screenshot({ path: `${directory}/photo-panel-${size}.png` })
    const downloadPromise = page.waitForEvent('download')
    await dialog.getByRole('button', { name: 'Save image' }).click()
    const download = await downloadPromise
    const photoPath = `${directory}/photo-${size}.png`
    await download.saveAs(photoPath)
    const png = PNG.sync.read(await readFile(photoPath))
    const samples = new Set()
    for (let y = 50; y < 1100; y += 35) for (let x = 50; x < 1000; x += 35) {
      const i = (y * png.width + x) * 4
      samples.add(png.data.subarray(i, i + 3).toString('hex'))
    }
    check(samples.size > 40, `${size}: photo frame is blank or nearly uniform (${samples.size} colors)`)
    await dialog.getByRole('button', { name: 'Share', exact: true }).click()
    check(await page.evaluate(() => window.__sharedPhoto), `${size}: share did not provide PNG`)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'detached' })
    check(await photo.evaluate(node => node === document.activeElement), `${size}: photo focus was not restored`)

    const film = page.getByRole('button', { name: 'Film mode', exact: true })
    await film.click()
    await page.locator('.hud[data-film="true"]').waitFor()
    check(await page.locator('.hud__tools').first().evaluate(node => getComputedStyle(node).visibility) === 'hidden', `${size}: HUD visible in film`)
    await page.screenshot({ path: `${directory}/film-${size}.png` })
    await page.evaluate(() => window.dispatchEvent(new Event('touchstart')))
    await page.locator('.hud[data-film="false"]').waitFor()
    check(await film.isVisible(), `${size}: touch did not cancel film`)
    await film.focus()
    await page.keyboard.press('Enter')
    await page.locator('.hud[data-film="true"]').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('.hud[data-film="false"]').waitFor()

    // Accelerate only the browser clock. The production 75-second curve and native
    // scroll callbacks still drive the actual route and closing card.
    await page.clock.install()
    await film.click({ force: true })
    await page.locator('.hud[data-film="true"]').waitFor()
    await page.clock.fastForward(37_500)
    await page.clock.runFor(80)
    const midpoint = await page.evaluate(() => window.scrollY / (document.documentElement.scrollHeight - window.innerHeight))
    check(midpoint > .2 && midpoint < .8, `${size}: film midpoint ${midpoint}`)
    await page.clock.fastForward(37_700)
    await page.clock.runFor(500)
    await page.locator('.hud[data-film="false"]').waitFor()
    await page.locator('.closing').waitFor()
    const finished = await page.evaluate(() => window.scrollY / (document.documentElement.scrollHeight - window.innerHeight))
    check(finished > .99, `${size}: film end ${finished}`)
    const sameCanvas = await canvasHandle.evaluate(node => node === document.querySelector('.descent__stage canvas'))
    const after = await page.evaluate(() => window.__rkvPerf())
    check(sameCanvas && after.canvasMounts === 1 && after.programCount === original.warmupProgramCount, `${size}: Canvas/programs changed`)
    check(errors.length === 0, `${size}: JS errors ${errors}`)
    report.push({ size, light, firstMarker, movedMarker, dimensions, photoColors: samples.size, sameCanvas, midpoint, finished, original, after, errors })
    await page.close()
  }

  const reduced = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', forcedColors: 'active' })
  await reduced.goto(new URL('?debug=1&skipGate=1&quality=lite&p=.35', address).href)
  await reduced.locator('canvas[data-warmed=true]').waitFor({ timeout: 120000 })
  check(await reduced.getByRole('button', { name: 'Film mode' }).isDisabled(), 'Reduced motion film should be disabled')
  const section = reduced.getByRole('button', { name: 'Cross-section' })
  await section.focus()
  await reduced.keyboard.press('Enter')
  check(await reduced.locator('#section-panel').evaluate(node => getComputedStyle(node).animationName) === 'none', 'Reduced motion panel still animates')
  check(await section.evaluate(node => getComputedStyle(node).outlineStyle) === 'solid', 'Forced colors section focus ring')
  await reduced.screenshot({ path: `${directory}/section-forced-colors.png` })
  await reduced.keyboard.press('Enter')
  await reduced.getByRole('button', { name: 'Photo mode' }).click()
  await reduced.locator('.info-panel--photo img').waitFor()
  await reduced.keyboard.press('Escape')
  await reduced.locator('.info-panel--photo').waitFor({ state: 'detached' })
  await reduced.close()
} finally {
  await browser.close()
  await writeFile(`${directory}/features.json`, JSON.stringify({ report, failures }, null, 2) + '\n')
}
console.log(JSON.stringify(report.map(({ size, light, firstMarker, movedMarker, dimensions, photoColors, sameCanvas, midpoint, finished }) => ({ size, light, firstMarker, movedMarker, dimensions, photoColors, sameCanvas, midpoint, finished })), null, 2))
assert.deepEqual(failures, [])
