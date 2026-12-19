/* global document, window, getComputedStyle */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const address = process.argv[2] ?? 'http://127.0.0.1:4173/'
const phase = process.argv[3] ?? 'after'
const directory = 'docs/review/p3'
const report = []
const failures = []
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const inspect = page => page.locator('.hud__enter').evaluateAll(nodes => nodes.map(node => ({
  name: getComputedStyle(node).animationName, delay: getComputedStyle(node).animationDelay,
  opacity: getComputedStyle(node).opacity, translate: getComputedStyle(node).translate,
})))
try {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 400, hasTouch: width < 400, deviceScaleFactor: 1 })
    page.setDefaultTimeout(120_000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(new URL('?debug=1&quality=medium&perf=1', address).href)
    const descend = page.getByRole('button', { name: 'Descend', exact: true })
    await descend.waitFor()
    await page.locator('canvas[data-warmed=true]').waitFor()
    await page.locator('.descent__hud--waiting .hud__enter').first().waitFor({ state: 'attached' })
    await page.waitForTimeout(900)
    const waiting = await inspect(page)
    await page.evaluate(() => {
      window.__hudStarts = []
      document.addEventListener('animationstart', event => {
        if (event.animationName === 'hud-in' && event.target.classList.contains('hud__enter')) window.__hudStarts.push(event.target.className)
      })
    })
    await page.locator('.perf-overlay').evaluate(node => { node.style.visibility = 'hidden' })
    await descend.click()
    await page.locator('.gate').waitFor({ state: 'detached' })
    const entry = await inspect(page)
    await page.screenshot({ path: `${directory}/intro-${phase}-${width}x${height}.png` })
    await page.waitForTimeout(1000)
    const starts = await page.evaluate(() => window.__hudStarts)
    const tools = page.locator('.hud__tools')
    const sound = tools.getByRole('button', { name: 'Sound' })
    const box = await sound.boundingBox()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    const focus = await sound.evaluate(node => ({ visible: node.matches(':focus-visible'), outline: getComputedStyle(node).outlineStyle }))
    await page.screenshot({ path: `${directory}/focus-${phase}-${width}x${height}.png` })
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
    await page.waitForTimeout(250)
    const press = await sound.evaluate(node => ({
      transform: getComputedStyle(node).transform,
      active: node.matches(':active'),
      factor: getComputedStyle(node).getPropertyValue('--motion-factor'),
      scale: getComputedStyle(node).getPropertyValue('--press-scale'),
    }))
    await page.mouse.up()
    await page.evaluate(() => window.__rkv.setProgress(.461))
    const hotspot = page.locator('[data-niche="3"]')
    await hotspot.waitFor()
    const marker = await hotspot.evaluate(node => ({ top: node.style.top, left: node.style.left, transform: getComputedStyle(node).transform, size: node.getBoundingClientRect().width }))
    const rail = await page.locator('.depth-ruler__marker').evaluate(node => ({ top: getComputedStyle(node).top, transform: getComputedStyle(node.parentElement).transform }))
    await page.screenshot({ path: `${directory}/markers-${phase}-${width}x${height}.png` })
    const perf = await page.evaluate(() => window.__rkvPerf())
    await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' })
    const reduced = await inspect(page)
    const forced = await sound.evaluate(node => { node.focus(); return getComputedStyle(node).outlineStyle })
    if (phase === 'after') {
      if (waiting.some(item => item.name !== 'none')) failures.push(`${width}: HUD entry active behind Gate`)
      if (starts.length !== 5 || !starts[0].includes('wordmark') || !starts[4].includes('scroll')) failures.push(`${width}: invalid entry order ${starts}`)
      if (!press.active || press.transform === 'none' || press.transform === 'matrix(1, 0, 0, 1, 0, 0)') failures.push(`${width}: press feedback absent`)
      if (marker.top || marker.left || marker.transform === 'none' || marker.size < 44) failures.push(`${width}: hotspot movement/hit target`)
      if (rail.transform === 'none') failures.push(`${width}: ruler marker not transformed`)
      if (reduced.some(item => item.name !== 'none')) failures.push(`${width}: reduced motion entry animation retained`)
      if (box.width < 44 || box.height < 44 || !focus.visible || focus.outline === 'none' || forced === 'none') failures.push(`${width}: focus or target`)
      if (perf.canvasMounts !== 1 || perf.programCount !== perf.warmupProgramCount || errors.length) failures.push(`${width}: renderer stability ${errors}`)
    }
    report.push({ width, height, waiting, entry, starts, focus, press, marker, rail, reduced, forced, perf, errors })
    await page.close()
  }
} finally { await browser.close() }
await writeFile(`${directory}/hud-${phase}.json`, JSON.stringify({ report, failures }, null, 2) + '\n')
console.log(JSON.stringify(report.map(({ width, starts, focus, press, marker, rail, perf }) => ({ width, starts, focus, press, marker, rail, programs: perf.programCount, mounts: perf.canvasMounts })), null, 2))
assert.deepEqual(failures, [])
