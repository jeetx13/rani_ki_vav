/* global document, window, getComputedStyle */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const [address = 'http://127.0.0.1:4173/', directory = 'docs/review/polish/pol7/surfaces'] = process.argv.slice(2)
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  await page.goto(new URL('?debug=1&skipGate=1&quality=lite&perf=1&p=.45', address).href)
  await page.locator('canvas[data-warmed=true]').waitFor({ timeout: 120000 })
  const state = () => page.evaluate(() => ({
    idle: document.documentElement.classList.contains('canvas-idle'),
    filters: [...document.querySelectorAll('*')].filter(node => getComputedStyle(node).backdropFilter !== 'none').length,
    backdrop: document.querySelector('dialog[open]') ? getComputedStyle(document.querySelector('dialog[open]'), '::backdrop').backdropFilter : 'none',
    frames: window.__rkvPerf().renderedFrames,
  }))
  const before = await state()
  assert.equal(before.filters, 0)
  assert.equal(before.idle, false)
  await page.getByRole('button', { name: 'Photo mode', exact: true }).click()
  await page.locator('dialog[open]').waitFor()
  await page.locator('.info-panel--photo img').waitFor({ timeout: 30000 })
  const open = await state()
  await page.waitForTimeout(1000)
  const settled = await state()
  assert.equal(open.idle, true)
  assert.notEqual(open.backdrop, 'none')
  assert.equal(settled.frames, open.frames)
  await page.keyboard.press('Escape')
  await page.locator('dialog[open]').waitFor({ state: 'detached' })
  const closed = await state()
  assert.equal(closed.idle, false)
  assert.equal(closed.filters, 0)
  await writeFile(`${directory}/surfaces.json`, JSON.stringify({ before, open, settled, closed }, null, 2) + '\n')
} finally {
  await browser.close()
}
