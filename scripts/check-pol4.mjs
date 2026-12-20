/* global document, window, getComputedStyle */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const [address = 'http://127.0.0.1:4173/', directory = 'docs/review/polish/pol4'] = process.argv.slice(2)
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const report = []
try {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    page.setDefaultTimeout(180000)
    try {
      await page.goto(new URL('#reading', address).href)
      await page.locator('.reading__navigation').waitFor()
      await page.evaluate(() => document.fonts.ready)
      const layout = await page.evaluate(() => {
        const nav = document.querySelector('.reading__navigation')
        const hero = document.querySelector('.reading__hero-inner')
        return {
          columns: getComputedStyle(hero).gridTemplateColumns.split(' ').length,
          width: hero.getBoundingClientRect().width,
          sticky: getComputedStyle(nav).position,
          visibility: getComputedStyle(document.querySelector('.reading__act')).contentVisibility,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
        }
      })
      assert.equal(layout.columns, width >= 900 ? 2 : 1)
      assert.ok(layout.width <= 1100)
      assert.equal(layout.sticky, 'sticky')
      assert.equal(layout.visibility, 'auto')
      assert.equal(layout.overflow, 0)
      const link = page.getByRole('link', { name: 'Carvings', exact: true })
      await link.focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => window.location.hash === '#reading-act-2')
      await page.waitForFunction(() => document.querySelector('.reading__jump-links [href="#reading-act-2"]')?.getAttribute('aria-current') === 'location')
      const jump = await page.evaluate(() => ({ top: document.querySelector('.reading__navigation').getBoundingClientRect().top,
        progress: document.querySelector('.reading__progress').value, hash: window.location.hash,
        target: document.querySelector('#reading-act-2').getBoundingClientRect().top }))
      assert.ok(Math.abs(jump.top) <= 1, 'Navigation did not stick')
      assert.ok(jump.progress > 0)
      assert.ok(jump.target >= 0 && jump.target < 120, 'Jump heading is outside the visible anchor area')
      await page.screenshot({ path: join(directory, `reading-jump-${width}x${height}.png`) })
      await page.close()

      const direct = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
      await direct.goto(new URL('#reading-act-3', address).href)
      await direct.locator('.reading__navigation').waitFor()
      await direct.waitForFunction(() => document.querySelector('.reading__jump-links [href="#reading-act-3"]')?.getAttribute('aria-current') === 'location')
      assert.equal(await direct.locator('canvas[data-warmed]').count(), 0)
      await direct.close()
      report.push({ viewport: `${width}x${height}`, layout, jump, directAnchor: true })
    } finally {
      if (!page.isClosed()) await page.close()
    }
  }

  const gate = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
  gate.setDefaultTimeout(180000)
  try {
    await gate.goto(new URL('?debug=1&p=0&quality=medium', address).href)
    const sound = gate.getByRole('button', { name: 'Sound', exact: true })
    await sound.waitFor()
    assert.equal(await sound.getAttribute('aria-pressed'), 'true')
    await sound.click()
    assert.equal(await sound.getAttribute('aria-pressed'), 'false')
    const button = gate.getByRole('button', { name: 'Descend', exact: true })
    await button.click()
    await gate.locator('#sun').waitFor()
    assert.equal(await gate.evaluate(() => window.__rkv.state().audioOn), false)
    assert.equal(await gate.locator('.descent__stage canvas').count(), 1)
    report.push({ gateSoundPreference: 'muted descent', singleCanvas: true })
  } finally {
    await gate.close()
  }
  await writeFile(join(directory, 'reading-navigation.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
} finally {
  await browser.close()
}
