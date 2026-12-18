/* global document, window, getComputedStyle, requestAnimationFrame */
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const address = process.argv[2] ?? 'http://127.0.0.1:4173/'
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

try {
  for (const [width, height] of [[360, 740], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
    const url = new URL(address)
    url.search = 'debug=1&quality=medium'
    await page.goto(url.href)
    const gate = page.locator('.gate')
    for (const target of await gate.locator('button, a').all()) {
      const { width, height } = await target.boundingBox()
      assert.ok(width >= 44 && height >= 44, 'Gate targets should be at least 44×44 CSS pixels')
    }

    url.searchParams.set('skipGate', '1')
    await page.goto(url.href)
    await page.locator('canvas[data-camera-progress]').waitFor()
    const samples = await page.evaluate(async () => {
      const screenshots = [.015, .065, .10, .18, .25, .32, .39, .461, .52, .622, .675, .74, .8, .84, .88, .90, .94, 1]
      const results = []
      const range = document.documentElement.scrollHeight - window.innerHeight
      const wait = () => new Promise((resolve) => requestAnimationFrame(resolve))
      // Drive native scrolling at a steady pace. Use authored poses only for the detailed layout inspections below.
      const started = await wait()
      let time = started
      while (time < started + 11_000) {
        window.scrollTo(0, Math.min(1, (time - started) / 11_000) * range)
        time = await wait()
      }

      for (const progress of screenshots) {
        window.__rkv.setProgress(progress)
        await wait()
        await wait()
        const selectors = '.hud__tools button, .hud__tools a, #sun, .hotspot'
        const violating = []
        const captionRects = [...document.querySelectorAll('.caption__line:not(.caption__line--leaving) .caption__words span')]
          .map((span) => span.getBoundingClientRect())
        const hits = [...document.querySelectorAll(selectors)]
        const hudBounds = [...document.querySelectorAll('.depth-ruler__landmark, .closing, .hud__sun, .hud__scroll, .caption__words, .hotspot')]
        const inBadge = hudBounds.filter((node) => {
          const rect = node.getBoundingClientRect()
          return getComputedStyle(node).opacity !== '0' && rect.left < 140 && rect.bottom > window.innerHeight - 64
        })
        for (const node of hits) {
          const rect = node.getBoundingClientRect()
          const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
          if (rect.width < 43.99 || rect.height < 43.99 || !node.contains(hit)) {
            violating.push(node.getAttribute('aria-label') ?? node.id)
          }
        }
        const deepLabels = [...document.querySelectorAll('.depth-ruler__landmark[data-reached=true], .hotspot')]
        const overlaps = deepLabels.filter((node) => {
          const rect = node.getBoundingClientRect()
          return captionRects.some((word) => word.left < rect.right && word.right > rect.left &&
            word.top < rect.bottom && word.bottom > rect.top)
        })
        results.push({ progress, violating, badge: inBadge.map((node) => node.className),
          captionOverlap: overlaps.map((node) => node.textContent || node.getAttribute('aria-label')) })
      }

      // Abruptly reverse and jump between acts through native scroll to exercise damping and caption replacement.
      window.scrollTo(0, .04 * range)
      for (let index = 0; index < 4; index++) await wait()
      window.scrollTo(0, .7 * range)
      for (let index = 0; index < 4; index++) await wait()
      window.scrollTo(0, .468 * range)
      return results
    })
    await page.waitForFunction(() => Math.abs(window.__rkv.state().smooth - .468) < .003)
    assert.equal(await page.locator('.caption__line[aria-hidden=false]').count(), 1)
    assert.match(await page.locator('.caption__line[aria-hidden=false]').innerText(), /Every wall is a story/)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    if (width === 390 && process.argv.includes('--frames')) {
      await mkdir('.playwright', { recursive: true })
      const transitions = [.103, .154, .216, .249, .415, .588, .631, .78, .836, .905, .945]
      for (const [index, progress] of transitions.entries()) {
        await page.evaluate((p) => window.__rkv.setProgress(p), progress)
        await page.locator(`canvas[data-camera-progress="${progress.toFixed(5)}"]`).waitFor()
        await page.screenshot({ path: `.playwright/phase7-motion-${index + 1}.png`, animations: 'disabled' })
      }
    }

    const issues = samples.filter(({ violating, badge, captionOverlap }) => violating.length || badge.length || captionOverlap.length)
    console.log(JSON.stringify({ viewport: `${width}×${height}`, samples: samples.length, issues }))
    assert.deepEqual(issues, [])
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
