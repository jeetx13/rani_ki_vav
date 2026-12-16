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

try {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    await page.goto(url.href, { waitUntil: 'networkidle' })
    await page.locator('main').waitFor({ state: 'visible' })
    await page.evaluate(() => document.fonts.ready)
    const output = resolve(directory, `hello-${width}x${height}.png`)
    await page.screenshot({ path: output, animations: 'disabled' })
    console.log(output)
    await page.close()
  }
} finally {
  await browser.close()
}
