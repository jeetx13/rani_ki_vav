/* global window */
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const [folder, state = 's5', progress = '0.28'] = process.argv.slice(2)
if (!folder || !/^\d{2}-[a-z-]+$/.test(folder) || !/^(?:gate|more|closing|s\d+)$/.test(state) || !/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(progress)) {
  throw new Error('Usage: node scripts/final-polish-shots.mjs 01-carvings s5 0.28')
}

const directory = resolve('docs/review/final-polish', folder)
await mkdir(directory, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 4174, strictPort: true } })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })

try {
  const viewports = state === 'more' ? [[360, 844], [390, 844], [430, 844], [1440, 900]] : [[390, 844], [1440, 900]]
  for (const [width, height] of viewports) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    page.setDefaultTimeout(120_000)
    const url = new URL('http://127.0.0.1:4174/')
    const query = state === 'gate'
      ? { debug: '1', quality: 'medium', sun: '30' }
      : { debug: '1', p: progress, skipGate: '1', hud: '1', quality: 'medium', sun: '30' }
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value)
    }
    await page.goto(url.href, { waitUntil: 'domcontentloaded' })
    if (state === 'gate') await page.getByRole('button', { name: 'Descend', exact: true }).waitFor()
    else {
      await page.locator('canvas[data-draw-calls]').waitFor()
      await page.locator(`canvas[data-camera-progress="${Number(progress).toFixed(5)}"]`).waitFor()
      if (state === 'more' && width <= 600) {
        await page.getByRole('button', { name: 'More', exact: true }).click()
        const menu = page.locator('.hud__more-menu')
        await menu.waitFor()
        const bounds = await menu.boundingBox()
        if (!bounds || bounds.x < 0 || bounds.x + bounds.width > width) throw new Error(`More menu exceeds ${width}px viewport`)
        const rulerVisibility = await page.locator('.depth-ruler__readout').evaluate(element => window.getComputedStyle(element).visibility)
        if (rulerVisibility !== 'hidden') throw new Error(`Ruler label overlaps More at ${width}px`)
        const meterVisibility = await page.locator('.audio-meter').evaluate(element => window.getComputedStyle(element).display)
        if (meterVisibility !== 'none') throw new Error(`Debug audio meter overlaps More at ${width}px`)
      }
      if (state === 'closing') {
        await page.getByRole('heading', { name: 'Rani ki Vav today.' }).waitFor()
        for (const selector of ['.hud__depth', '.hud__sun']) {
          const visibility = await page.locator(selector).evaluate(element => window.getComputedStyle(element).visibility)
          if (visibility !== 'hidden') throw new Error(`${selector} remains visible with the closing card`)
        }
      }
    }
    const path = resolve(directory, `${state}-${width}x${height}.png`)
    await page.screenshot({ path, animations: 'disabled' })
    process.stdout.write(`${path}\n`)
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
