/* global document, window, getComputedStyle, MutationObserver, WheelEvent */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const [address = 'http://127.0.0.1:4173/', directory = 'docs/review/polish/pol5', mode = 'after'] = process.argv.slice(2)
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const report = {}
const url = new URL('?debug=1&skipGate=1&p=.2&quality=lite&perf=1', address).href

async function ready(page) {
  page.setDefaultTimeout(120000)
  await page.goto(url)
  await page.locator('canvas[data-warmed=true][data-camera-progress]').waitFor()
  await page.locator('#sun').waitFor()
  await page.locator('.perf-overlay').evaluate(node => { node.style.visibility = 'hidden' })
  await page.waitForFunction(() => Math.abs(window.__rkv.state().smooth - .2) < .001)
}

async function sample(page, delta) {
  await page.mouse.move(400, 300)
  await page.waitForFunction(() => {
    const range = document.documentElement.scrollHeight - window.innerHeight
    const pose = Number(document.querySelector('canvas').dataset.cameraProgress)
    return Math.abs(pose - window.scrollY / range) < .00002
  })
  const start = await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const initial = Number(canvas.dataset.cameraProgress)
    const initialScroll = window.scrollY
    const begin = performance.now()
    const trace = []
    let inputAt
    let scrollAt
    let poseAt
    function record() {
      trace.push({ time: performance.now() - begin, scroll: window.scrollY, pose: Number(canvas.dataset.cameraProgress) })
    }
    function wheelInput() {
      inputAt ??= performance.now()
    }
    function scrolled() {
      if (window.scrollY !== initialScroll) scrollAt ??= performance.now()
      record()
    }
    const observer = new MutationObserver(() => {
      if (inputAt !== undefined && Number(canvas.dataset.cameraProgress) !== initial) poseAt ??= performance.now()
      record()
    })
    observer.observe(canvas, { attributeFilter: ['data-camera-progress'] })
    window.addEventListener('wheel', wheelInput, { capture: true, passive: true })
    window.addEventListener('scroll', scrolled, { passive: true })
    window.__pol5Stop = () => {
      observer.disconnect()
      window.removeEventListener('wheel', wheelInput, true)
      window.removeEventListener('scroll', scrolled)
      record()
      return { initial, trace, scrollToPoseMs: scrollAt === undefined || poseAt === undefined ? null : Math.max(0, poseAt - scrollAt), poseBeforeScrollEvent: scrollAt !== undefined && poseAt !== undefined && poseAt < scrollAt, inputToPoseMs: inputAt === undefined || poseAt === undefined ? null : poseAt - inputAt, range: document.documentElement.scrollHeight - window.innerHeight }
    }
    return window.scrollY
  })
  for (const value of delta) await page.mouse.wheel(0, value)
  const target = start + delta.reduce((sum, value) => sum + value, 0)
  await page.waitForFunction(target => {
    const range = document.documentElement.scrollHeight - window.innerHeight
    const pose = Number(document.querySelector('canvas').dataset.cameraProgress)
    return Math.abs(window.scrollY - target) <= 1 && Math.abs(pose - target / range) < .00002
  }, target)
  const result = await page.evaluate(() => window.__pol5Stop())
  return { start, ...result }
}

try {
  const desktop = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 })
  await ready(desktop)
  report.forward = await sample(desktop, [80, 80, 80, 80])
  report.reverse = await sample(desktop, [-80, -80, -80])
  if (mode === 'after') {
    for (const [direction, result] of [[1, report.forward], [-1, report.reverse]]) {
      assert.ok(result.scrollToPoseMs !== null)
      let previousScroll = result.start
      let previousPose = result.initial
      for (const item of result.trace) {
        assert.ok((item.scroll - previousScroll) * direction >= -1, 'Non-monotonic scroll')
        assert.ok((item.pose - previousPose) * direction >= -.00002, 'Non-monotonic camera')
        assert.ok(Math.abs(item.scroll - previousScroll) <= 240, 'Wheel jump exceeded clamp')
        previousScroll = item.scroll
        previousPose = item.pose
      }
      assert.ok((previousScroll - result.start) * direction > 0)
    }
    report.synthetic = await desktop.evaluate(() => {
      const target = document.querySelector('main')
      const fire = (deltaY, deltaMode, element = target, extra = {}) => {
        const event = new WheelEvent('wheel', { deltaY, deltaMode, bubbles: true, cancelable: true, ...extra })
        element.dispatchEvent(event)
        return event.defaultPrevented
      }
      const line = fire(1, 1)
      const page = fire(1, 2)
      const zoom = fire(1, 0, target, { ctrlKey: true })
      const range = fire(50, 0, document.querySelector('#sun'))
      const overlay = document.createElement('div')
      overlay.style.cssText = 'height:44px;overflow-y:auto'
      const child = document.createElement('div')
      child.style.height = '200px'
      overlay.append(child)
      document.body.append(overlay)
      const scrollingOverlay = fire(50, 0, child)
      overlay.remove()
      const dialog = document.createElement('dialog')
      document.body.append(dialog)
      dialog.showModal()
      const insideDialog = fire(50, 0, dialog)
      dialog.close()
      dialog.remove()
      return { line, page, zoom, range, scrollingOverlay, insideDialog }
    })
    assert.deepEqual(report.synthetic, { line: true, page: true, zoom: false, range: false, scrollingOverlay: false, insideDialog: false })
    await desktop.keyboard.press('Home')
    await desktop.waitForFunction(() => window.scrollY === 0 && window.__rkv.state().smooth < .001)
    for (const key of ['PageDown', 'ArrowDown', 'Space', 'PageUp', 'ArrowUp', 'End', 'Home']) {
      const before = await desktop.evaluate(() => window.scrollY)
      await desktop.keyboard.press(key)
      await desktop.waitForFunction(({ key, before }) => {
        if (key === 'Home') return window.scrollY === 0
        if (key === 'End') return window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 1
        return ['PageUp', 'ArrowUp'].includes(key) ? window.scrollY < before : window.scrollY > before
      }, { key, before })
      await desktop.waitForTimeout(700)
      await desktop.waitForFunction(() => Math.abs(window.__rkv.state().smooth - window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) < .00011)
      const after = await desktop.evaluate(() => window.scrollY)
      ;(report.keyboard ??= []).push({ key, before, after })
      if (key === 'End') assert.ok(after > before)
      if (key === 'Home') assert.equal(after, 0)
    }
    report.touchCancelled = await desktop.evaluate(async () => {
      const target = document.querySelector('main')
      const event = new WheelEvent('wheel', { deltaY: 200, bubbles: true, cancelable: true })
      target.dispatchEvent(event)
      window.dispatchEvent(new Event('touchstart'))
      const atCancel = window.scrollY
      await new Promise(resolve => window.setTimeout(resolve, 350))
      return event.defaultPrevented && window.scrollY === atCancel
    })
    assert.ok(report.touchCancelled)
    await desktop.emulateMedia({ reducedMotion: 'reduce' })
    report.reducedWheelNative = await desktop.evaluate(() => {
      const event = new WheelEvent('wheel', { deltaY: 50, bubbles: true, cancelable: true })
      document.querySelector('main').dispatchEvent(event)
      return !event.defaultPrevented
    })
    assert.ok(report.reducedWheelNative)
  }
  await desktop.close()
  if (mode === 'after') {
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
    await ready(mobile)
    await mobile.waitForTimeout(850)
    const bounds = () => mobile.locator('canvas').evaluate(canvas => ({ width: canvas.clientWidth, height: canvas.clientHeight }))
    const initial = await bounds()
    const first = await mobile.evaluate(() => window.__rkvPerf())
    await mobile.screenshot({ path: `${directory}/mobile-390x844.png` })
    await mobile.setViewportSize({ width: 390, height: 780 })
    await mobile.waitForTimeout(450)
    const collapsed = await bounds()
    await mobile.screenshot({ path: `${directory}/mobile-toolbar-390x780.png` })
    await mobile.setViewportSize({ width: 844, height: 390 })
    await mobile.waitForTimeout(450)
    const turned = await bounds()
    await mobile.screenshot({ path: `${directory}/mobile-rotated-844x390.png` })
    const final = await mobile.evaluate(() => window.__rkvPerf())
    report.mobile = { initial, collapsed, turned, touchAction: await mobile.locator('main').evaluate(node => getComputedStyle(node).touchAction), fine: await mobile.evaluate(() => window.matchMedia('(pointer: fine)').matches), mounts: final.canvasMounts, programs: [first.programCount, final.programCount] }
    assert.deepEqual(collapsed, initial)
    assert.deepEqual(turned, { width: 844, height: 390 })
    assert.equal(report.mobile.touchAction, 'pan-y')
    assert.equal(report.mobile.fine, false)
    assert.equal(final.canvasMounts, 1)
    assert.equal(first.programCount, final.programCount)
    await mobile.close()
  }
  await mkdir(directory, { recursive: true })
  await writeFile(`${directory}/input-${mode}.json`, JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ forward: report.forward.scrollToPoseMs, reverse: report.reverse.scrollToPoseMs, mobile: report.mobile, keyboard: report.keyboard }, null, 2))
} catch (error) {
  await mkdir(directory, { recursive: true })
  await writeFile(`${directory}/input-${mode}-failed.json`, JSON.stringify({ ...report, error: String(error) }, null, 2) + '\n')
  throw error
} finally {
  await browser.close()
}
