/* global document, window, getComputedStyle */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const [address = 'http://127.0.0.1:4173/', directory = 'docs/review/polish/pol8/motion'] = process.argv.slice(2)
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const results = []
try {
  for (const mode of ['native', 'fallback', 'reduced']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' })
    if (mode === 'fallback') await page.addInitScript(() => { document.startViewTransition = undefined })
    await page.goto(address)
    await page.getByRole('link', { name: 'Reading mode' }).click()
    await page.locator('.reading').waitFor({ timeout: 120000 })
    const reading = await page.locator('.reading').evaluate(node => getComputedStyle(node).animationDuration)
    await page.evaluate(() => { window.location.hash = '' })
    await page.locator('.gate').waitFor({ timeout: 120000 })
    const spring = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim())
    assert.match(spring, /^linear\(/)
    results.push({ mode, reading, spring })
    await page.close()
  }
  await writeFile(`${directory}/motion.json`, JSON.stringify(results, null, 2) + '\n')
} finally {
  await browser.close()
}
