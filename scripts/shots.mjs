/* global document, window */
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const [address = 'http://127.0.0.1:4173/', phase = 'phase-0', pass] = process.argv.slice(2)
const url = new URL(address)
const reviewPhase = /^(r[0123]|r[45][ab]|p3|release-2\.1)$/.test(phase)
if (!['http:', 'https:'].includes(url.protocol) || (!/^phase-[0-9]+$/.test(phase) && !reviewPhase) ||
    (phase === 'phase-7' ? !['before', 'after'].includes(pass) : pass !== undefined)) {
  throw new Error('Usage: npm run shots -- <http(s) URL> [phase-N] [before|after for phase-7]')
}

url.searchParams.set('debug', '1')
if (!url.searchParams.has('p')) url.searchParams.set('p', '0')

const finalSweep = phase === 'phase-8'
const artSweep = phase === 'phase-7' || finalSweep || reviewPhase
const directory = resolve('docs', 'review', finalSweep ? 'final' : phase, pass ?? '')
await mkdir(directory, { recursive: true })

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

const shots = artSweep
  ? ['0.00', '0.06', '0.12', '0.20', '0.28', '0.36', '0.461', '0.62', '0.68', '0.80', '0.88', '1.00']
      .map((progress, index) => [`s${index + 1}`, progress])
  : phase === 'phase-6'
  ? [['reading', null], ['reduced-motion', '0.32'], ['share', '1.00']]
  : phase === 'phase-5'
  ? [['audio-meter', '0.74']]
  : phase === 'phase-4'
  ? [['s7', '0.461'], ['niche-card', '0.461'], ['closing', '1.00']]
  : phase === 'phase-3'
  ? [['s8', '0.62'], ['s9', '0.68'], ['s10', '0.80'], ['s11', '0.88'], ['s12', '1.00']]
  : phase === 'phase-2'
  ? [['s1', '0.00'], ['s2', '0.06'], ['s3', '0.12'], ['s4', '0.20'], ['s5', '0.28'], ['s6', '0.36']]
  : phase === 'phase-1'
  ? [['gate', null], ['hud-p0.0', '0.0'], ['hud-p0.2', '0.2'], ['hud-p0.5', '0.5'], ['hud-p0.8', '0.8']]
  : [['hello', null]]

try {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    page.setDefaultTimeout(180_000)
    for (const [name, progress] of shots) {
      const target = new URL(url)
      if (progress !== null) {
        const ascent = name === 's12' || name === 'closing' || name === 'share'
        target.searchParams.set('p', ascent ? '0.88' : progress)
        target.searchParams.set('skipGate', phase === 'phase-5' ? '0' : '1')
        target.searchParams.set('hud', phase === 'phase-6' || artSweep ? '0' : '1')
        if (artSweep) {
          target.searchParams.set('quality', width === 390 ? 'medium' : 'high')
          target.searchParams.set('sun', '30')
        } else if (['phase-2', 'phase-3', 'phase-4', 'phase-5', 'phase-6'].includes(phase) && !target.searchParams.has('quality')) {
          target.searchParams.set('quality', ascent ? 'high' : 'medium')
        }
        if (phase === 'phase-4') target.searchParams.set('sun', '30')
      }
      if (name === 'reading') target.hash = 'reading'
      if (phase === 'phase-6') {
        await page.emulateMedia({ reducedMotion: name === 'reduced-motion' ? 'reduce' : 'no-preference' })
      }
      if (artSweep && name !== 's1') {
        await page.evaluate((p) => window.__rkv.setProgress(Number(p)), progress)
      } else {
        await page.goto(target.href, { waitUntil: 'domcontentloaded' })
      }
      if (phase === 'phase-5') {
        await page.getByRole('button', { name: 'Descend', exact: true }).click()
        await page.waitForFunction(() => document.querySelector('.audio-meter meter')?.value > 0)
      }
      if (progress !== null) {
        await page.locator('#sun').waitFor({ state: 'visible' })
        await page.locator('canvas[data-draw-calls]').waitFor({ state: 'visible' })
        if (name === 's12' || name === 'closing') await page.evaluate(() => window.__rkv.setProgress(1))
        if (name === 'reduced-motion') await page.locator('canvas[data-camera-progress="0.30000"]').waitFor()
        if (name === 'share') {
          await page.evaluate(() => window.__rkv.setProgress(1))
          await page.getByRole('button', { name: 'Share my depth' }).click()
          const save = page.getByRole('button', { name: 'Save image' })
          await save.click({ trial: true })
          if (width === 390) {
            const download = page.waitForEvent('download')
            await save.click()
            await (await download).saveAs(resolve(directory, 'share-card-1080x1350.png'))
          }
        }
        if (['phase-2', 'phase-3', 'phase-4'].includes(phase) || artSweep) {
          await page.locator(`canvas[data-camera-progress="${Number(progress).toFixed(5)}"]`).waitFor()
        }
        if (name === 's7' || name === 'niche-card') {
          const hotspot = page.locator('[data-niche="3"]')
          await hotspot.waitFor()
          if (name === 'niche-card') {
            await hotspot.click()
            await page.getByRole('dialog', { name: 'The cosmic form.' }).waitFor()
          }
        }
        if (name === 'closing') await page.getByRole('heading', { name: 'Rani ki Vav today.' }).waitFor()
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
