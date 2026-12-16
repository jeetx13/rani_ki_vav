/* global document */
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const [address = 'http://127.0.0.1:4173/', phase = 'phase-0'] = process.argv.slice(2)
const url = new URL(address)
if (!['http:', 'https:'].includes(url.protocol) || !/^phase-[0-9]+$/.test(phase)) {
  throw new Error('Usage: npm run shots -- <http(s) URL> [phase-N]')
}

url.searchParams.set('debug', '1')
if (!url.searchParams.has('p')) url.searchParams.set('p', '0')

const directory = resolve('docs', 'review', phase)
await mkdir(directory, { recursive: true })

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

const shots = phase === 'phase-1'
  ? [['gate', null], ['hud-p0.0', '0.0'], ['hud-p0.2', '0.2'], ['hud-p0.5', '0.5'], ['hud-p0.8', '0.8']]
  : [['hello', null]]

try {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    for (const [name, progress] of shots) {
      const target = new URL(url)
      if (progress !== null) {
        target.searchParams.set('p', progress)
        target.searchParams.set('skipGate', '1')
        target.searchParams.set('hud', '1')
      }
      await page.goto(target.href, { waitUntil: 'domcontentloaded' })
      if (progress !== null) {
        await page.locator('#sun').waitFor({ state: 'visible' })
        await page.locator('canvas[data-draw-calls]').waitFor({ state: 'visible' })
      } else if (phase === 'phase-1') {
        await page.getByRole('button', { name: 'Descend', exact: true }).waitFor()
      } else {
        await page.locator('main').waitFor({ state: 'visible' })
      }
      await page.evaluate(() => document.fonts.ready)
      const output = resolve(directory, `${name}-${width}x${height}.png`)
      await page.screenshot({ path: output, animations: 'disabled' })
      console.log(output)
    }
    await page.close()
  }
} finally {
  await browser.close()
}
