/* global document, window */
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = new URL(process.argv[2] ?? 'http://127.0.0.1:4173/')
url.search = 'debug=1&skipGate=1&hud=1&quality=medium&p=.385'
const stops = [.385, .423, .461, .499, .537, .575, .613, .651]
const titles = ['The ten avatars.', 'On the cosmic serpent.', 'The cosmic form.', 'The goddess.',
  'Celestial beings.', 'Serpent princess and dancers.', 'Everyday life.', 'Patterns and beasts.']
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (entry) => { if (entry.type() === 'error') errors.push(entry.text()) })
    await page.goto(url.href, { waitUntil: 'domcontentloaded' })
    await page.locator('canvas[data-camera-progress]').waitFor()
    for (const [i, progress] of stops.entries()) {
      await page.evaluate(({ progress, sun }) => {
        window.__rkv.setProgress(progress)
        window.__rkv.setSun(sun)
      }, { progress, sun: i * 12.5 })
      const target = page.locator(`[data-niche="${i + 1}"][data-highlighted="true"]`)
      await target.waitFor()
      await page.locator(`canvas[data-niche-highlight="${i + 1}"]`).waitFor()
      assert.equal(await target.getAttribute('aria-label'), titles[i])
      assert.equal((await target.boundingBox()).width, 44)
      const order = await page.locator('.hotspot').evaluateAll((nodes) => nodes.map((node) => Number(node.dataset.niche)))
      assert.deepEqual(order, order.toSorted((a, b) => a - b))
      const saved = await page.evaluate(() => window.scrollY)
      await target.focus()
      await page.keyboard.press('Enter')
      const dialog = page.getByRole('dialog', { name: titles[i] })
      await dialog.waitFor()
      const frozen = await page.locator('canvas').getAttribute('data-camera-position')
      assert.equal(await page.evaluate(() => window.__rkv.state().interactionPaused), true)
      if (i === 2) {
        await dialog.getByRole('link', { name: 'Source', exact: true }).click()
        const sources = page.getByRole('dialog', { name: 'Sources' })
        await sources.waitFor()
        assert.equal(await sources.getByRole('link', { name: 'CC-BY-SA IGO 3.0' }).count(), 1)
        assert.equal(await sources.getByRole('link', { name: 'CC BY-SA', exact: true }).count(), 1)
        assert.equal(await sources.locator('a[href="https://whc.unesco.org/en/list/922"]').count(), 1)
        assert.equal(await sources.locator('a[href="https://en.wikipedia.org/wiki/Rani_ki_Vav"]').count(), 1)
        await sources.getByRole('button', { name: 'Back' }).click()
        await dialog.waitFor()
        await page.evaluate(() => window.scrollBy(0, 180))
      }
      assert.equal(await page.locator('canvas').getAttribute('data-camera-position'), frozen)
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      await page.waitForFunction((index) => document.activeElement?.dataset.niche === String(index), i + 1)
      assert.equal(await page.evaluate(() => window.scrollY), saved)
    }

    await page.evaluate(() => window.__rkv.setProgress(.95))
    const closing = page.getByRole('region', { name: 'Rani ki Vav today.' })
    await closing.waitFor()
    assert.equal(await closing.getByRole('button', { name: 'Share my depth' }).isDisabled(), true)
    await closing.getByRole('button', { name: 'About' }).click()
    const about = page.getByRole('dialog', { name: 'About' })
    assert.match(await about.textContent(), /Built by Jeet Prajapati for the Embarko Student Challenge/)
    await about.getByRole('button', { name: 'Close' }).click()
    await about.waitFor({ state: 'hidden' })
    await closing.getByRole('button', { name: 'Replay' }).click()
    await page.waitForFunction(() => window.scrollY === 0 && window.__rkv.state().smooth === 0)
    assert.deepEqual(errors, [])
    console.log(`${width}×${height}: eight cards, focus, scroll restoration, sources, About, and Replay passed`)
    await page.close()
  }
} finally {
  await browser.close()
}
