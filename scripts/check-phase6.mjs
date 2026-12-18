/* global document, window, HTMLCanvasElement, WheelEvent, getComputedStyle */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4173/')
const target = (query = '') => new URL(query, base).href
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    Object.defineProperties(navigator, {
      canShare: { configurable: true, value: () => !window.shareFallback },
      share: { configurable: true, value: ({ files, text }) => {
        window.shared = { size: files[0].size, type: files[0].type, text }
        return Promise.resolve()
      } },
      clipboard: { configurable: true, value: {
        writeText: (text) => window.copyFallback
          ? Promise.reject(new Error('Clipboard access denied'))
          : Promise.resolve(window.copied = text),
      } },
    })
  })

  await page.goto(target('?debug=1&skipGate=1&quality=medium&p=.88'))
  const stage = page.locator('.descent__stage canvas[data-draw-calls]')
  await stage.waitFor()
  const originalCanvas = await stage.elementHandle()
  const depth = await page.evaluate(() => Math.round(window.__rkv.state().maxDepth))
  assert.ok(depth >= 24)
  await page.evaluate(() => window.__rkv.setProgress(1))
  await page.getByRole('button', { name: 'Share my depth' }).click()
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const shared = await page.evaluate(() => window.shared)
  assert.equal(shared.type, 'image/png')
  assert.ok(shared.size > 0)
  assert.match(shared.text, new RegExp(`descended ${depth} m.*#DeployWithEmbarko`))
  await page.evaluate(() => { window.shareFallback = true })
  for (const action of ['Share', 'Save image']) {
    const downloading = page.waitForEvent('download')
    await page.getByRole('button', { name: action, exact: true }).click()
    const download = await downloading
    const bytes = await readFile(await download.path())
    assert.equal(bytes.readUInt32BE(16), 1080)
    assert.equal(bytes.readUInt32BE(20), 1350)
  }
  await page.getByRole('button', { name: 'Copy link' }).click()
  assert.equal(await page.evaluate(() => window.copied), base.href)
  await page.evaluate(() => { window.copyFallback = true })
  await page.getByRole('button', { name: 'Copy link' }).click()
  const manualCopy = page.getByRole('textbox', { name: 'Copy link' })
  assert.equal(await manualCopy.inputValue(), base.href)
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  await page.waitForFunction(() => document.activeElement.textContent === 'Share my depth')
  await page.getByRole('link', { name: 'Reading mode' }).click()
  await page.locator('.reading--overlay').waitFor()
  assert.equal(await stage.count(), 1)
  await page.locator('.reading:not(.reading--overlay)').waitFor()
  await page.locator('#scroll[aria-hidden=true][inert]').waitFor({ state: 'attached' })
  assert.equal(await originalCanvas.evaluate((canvas) => canvas === document.querySelector('.descent__stage canvas')), true)
  assert.equal(await page.locator('.descent__experience').evaluate((node) => getComputedStyle(node).opacity), '0')
  await page.waitForFunction(() => document.activeElement.id === 'reading-title')
  assert.equal(await page.locator('.reading__act').count(), 6)
  assert.equal(await page.locator('.reading__caption').count(), 11)
  assert.equal(await page.locator('.reading__niches li').count(), 8)
  assert.equal(await page.locator('.reading__notes p').count(), 9)
  assert.equal(await page.locator('.reading__sources .source-credits li').count(), 2)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth))
  await page.getByRole('link', { name: 'Source – The ten avatars.' }).click()
  assert.equal(new URL(page.url()).hash, '#reading-sources')
  await page.getByRole('link', { name: 'Replay' }).click()
  await page.getByRole('button', { name: 'Descend' }).waitFor()
  assert.equal(await originalCanvas.evaluate((canvas) => canvas === document.querySelector('.descent__stage canvas')), true)
  await page.waitForFunction(() => document.activeElement?.classList.contains('gate__button'))
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Reading mode')
  assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineWidth), '2px')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(target('?debug=1&skipGate=1&quality=medium&p=.32&autoplay=1'))
  const pose = '.descent__stage canvas[data-camera-progress="0.30000"]'
  await page.locator(pose).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Auto' }).isDisabled(), true)
  const camera = await page.locator(pose).getAttribute('data-camera-position')
  await page.evaluate(() => window.__rkv.setProgress(.35))
  assert.equal(await page.locator(pose).getAttribute('data-camera-position'), camera)
  assert.match(await page.locator('[aria-live=polite].caption').innerText(), /Four pillared pavilions/)
  await page.getByRole('slider', { name: 'CHASE THE LIGHT' }).fill('51')
  await page.locator(pose + '[data-sun="51"]').waitFor()
  await page.evaluate(() => window.__rkv.setProgress(.44))
  await page.locator('.descent__stage canvas[data-camera-progress="0.44000"]').waitFor()

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(target('?debug=1&quality=lite&autoplay=1'))
  assert.equal(await page.getByRole('button', { name: 'Auto' }).count(), 0)
  await page.getByRole('button', { name: 'Descend' }).click()
  const auto = page.getByRole('button', { name: 'Auto' })
  await page.locator('.hud__auto[aria-pressed=true]').waitFor()
  await page.waitForFunction(() => window.scrollY > 1)
  for (const cancel of [
    () => page.evaluate(() => window.dispatchEvent(new WheelEvent('wheel'))),
    () => page.keyboard.press('ArrowDown'),
    () => page.evaluate(() => window.dispatchEvent(new Event('touchstart'))),
  ]) {
    await cancel()
    await page.locator('.hud__auto[aria-pressed=false]').waitFor()
    await auto.click()
    await page.locator('.hud__auto[aria-pressed=true]').waitFor()
  }
  await auto.click()
  await page.locator('.hud__auto[aria-pressed=false]').waitFor()
  await page.evaluate(() => window.__rkv.setProgress(.461))
  const niche = page.locator('[data-niche="3"]')
  await niche.waitFor()
  await auto.click()
  await page.locator('.hud__auto[aria-pressed=true]').waitFor()
  await niche.dispatchEvent('click')
  await page.locator('.hud__auto[aria-pressed=false]').waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  await page.locator('.descent__stage canvas').evaluate((canvas) => {
    canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()
  })
  await page.getByRole('status').filter({ hasText: 'lost its connection' }).waitFor()
  await page.locator('#scroll[aria-hidden=true][inert]').waitFor({ state: 'attached' })
  assert.equal(await page.locator('.descent__stage canvas').count(), 1)
  assert.deepEqual(errors, [])

  for (const [throws, message] of [[false, 'could not start WebGL2'], [true, '3D scene is unavailable']]) {
    const fallback = await browser.newPage()
    await fallback.addInitScript((throwOnRenderer) => {
      const create = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        if (type === 'webgl2') {
          if (!throwOnRenderer) return null
          // The renderer now creates exactly one context. Inject the error at
          // that call, rather than relying on the old capability probe.
          throw new Error('Injected WebGL renderer failure')
        }
        return create.call(this, type, ...options)
      }
    }, throws)
    await fallback.goto(target('?debug=1&skipGate=1'))
    await fallback.getByRole('status').filter({ hasText: message }).waitFor()
    assert.equal(new URL(fallback.url()).hash, '#reading')
    await fallback.close()
  }

  const meta = await page.evaluate(() => ({
    canonical: document.querySelector('link[rel=canonical]').href,
    title: document.querySelector('meta[property="og:title"]').content,
    image: document.querySelector('meta[property="og:image"]').content,
    twitter: document.querySelector('meta[name="twitter:card"]').content,
  }))
  assert.equal(meta.title, await page.title())
  assert.equal(meta.image, new URL('og-image.png', meta.canonical).href)
  assert.equal(meta.twitter, 'summary_large_image')
  const og = await (await page.request.get(target('og-image.png'))).body()
  assert.equal(og.readUInt32BE(16), 1200)
  assert.equal(og.readUInt32BE(20), 630)
  console.log(`Phase 6 browser checks passed. Card recorded ${depth} m, and the preview PNG measures 1200×630.`)
} finally {
  await browser.close()
}
