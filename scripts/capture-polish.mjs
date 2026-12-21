/* global document, window, getComputedStyle, NodeFilter, requestAnimationFrame */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'
import { measureContrast } from './contrast.mjs'

const [address = 'http://127.0.0.1:4173/', directory = 'docs/review/polish/baseline', selected, repair] = process.argv.slice(2)
const repairs = repair ? new Set(repair.split(',')) : null
const sizes = [[320, 700], [360, 740], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [844, 390]]
const axePath = createRequire(import.meta.url).resolve('axe-core')
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

try {
  for (const [width, height] of sizes) {
    const viewport = width + 'x' + height
    if (selected && selected !== 'all' && selected !== viewport) continue
    const reportPath = join(directory, 'audit-' + viewport + '.json')
    let previous = []
    try {
      previous = JSON.parse(await readFile(reportPath, 'utf8'))
      if (previous.length === 12 && !repair) continue
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    page.setDefaultTimeout(180000)
    page.setDefaultNavigationTimeout(180000)
    const pageErrors = []
    page.on('pageerror', error => pageErrors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') pageErrors.push(message.text()) })
    const report = repairs ? previous.filter(entry => !repairs.has(entry.state)) : previous
    try {
      await page.addInitScript(() => {
        window.__auditShifts = []
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) {
            window.__auditShifts.push({ value: entry.value, time: entry.startTime, sources: entry.sources?.map(source => ({
              element: source.node?.nodeName, className: typeof source.node?.className === 'string' ? source.node.className : undefined,
              previous: source.previousRect.toJSON(), current: source.currentRect.toJSON(),
            })) })
          }
        }).observe({ type: 'layout-shift', buffered: true })
      })
      const measureAxe = [390, 1440].includes(width)
      async function capture(state) {
        if ((repairs && !repairs.has(state)) || report.some(entry => entry.state === state)) return
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(850)
        // Inspect the steady state of finite entrances, excluding the intentional
        // animation of the scene and the infinite hotspot pulse.
        await page.evaluate(async () => {
          for (const animation of document.getAnimations()) {
            if (animation.effect?.getTiming().iterations !== Infinity && animation.playState === 'running') animation.finish()
          }
          await new Promise(resolve => requestAnimationFrame(resolve))
        })
        const metrics = await page.evaluate(() => {
          const scope = document.querySelector('dialog[open]') ?? document.body
          const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
          const text = []
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.textContent.trim()) continue
            const element = node.parentElement
            if (element.closest('script, style, [inert]')) continue
            const style = getComputedStyle(element)
            if (style.visibility !== 'visible') continue
            let opacity = 1
            for (let parent = element; parent; parent = parent.parentElement) opacity *= Number(getComputedStyle(parent).opacity)
            if (opacity < .01) continue
            const color = (element.namespaceURI === 'http://www.w3.org/2000/svg' ? style.fill : style.color)
              .match(/[\d.]+/g)?.map(Number)
            if (!color || color.length < 3) continue
            const range = document.createRange()
            range.selectNodeContents(node)
            for (const rect of range.getClientRects()) {
              let left = Math.max(0, rect.left), right = Math.min(window.innerWidth, rect.right)
              let top = Math.max(0, rect.top), bottom = Math.min(window.innerHeight, rect.bottom)
              for (let parent = element; parent && parent !== document.body; parent = parent.parentElement) {
                const parentStyle = getComputedStyle(parent)
                const bounds = parent.getBoundingClientRect()
                if (['scroll', 'auto', 'hidden', 'clip'].includes(parentStyle.overflowX)) {
                  left = Math.max(left, bounds.left); right = Math.min(right, bounds.right)
                }
                if (['scroll', 'auto', 'hidden', 'clip'].includes(parentStyle.overflowY)) {
                  top = Math.max(top, bounds.top); bottom = Math.min(bottom, bounds.bottom)
                }
              }
              if (right <= left || bottom <= top) continue
              text.push({ text: node.textContent.trim(), x: left, y: top, width: right - left, height: bottom - top,
                clipped: bottom - top < rect.height - .1 || right - left < rect.width - .1,
                color, opacity, size: parseFloat(style.fontSize), weight: Number(style.fontWeight), disabled: Boolean(element.closest(':disabled')) })
            }
          }
          const glass = [...document.querySelectorAll('*')].filter(element =>
            getComputedStyle(element).backdropFilter !== 'none' ||
            (!document.documentElement.classList.contains('canvas-idle') && element.matches('dialog[open]') &&
              getComputedStyle(element, '::backdrop').backdropFilter !== 'none'))
            .filter(element => element.getBoundingClientRect().width > 0 && element.getBoundingClientRect().height > 0)
            .map(element => element.className)
          let cls = 0, session = 0, first = -Infinity, last = -Infinity
          for (const shift of window.__auditShifts) {
            if (shift.time - last >= 1000 || shift.time - first >= 5000) {
              first = shift.time
              session = 0
            }
            session += shift.value
            last = shift.time
            cls = Math.max(cls, session)
          }
          return { text, glass, overflow: document.documentElement.scrollWidth - window.innerWidth, cls, layoutShifts: window.__auditShifts,
            targets: [...scope.querySelectorAll('button, a[href], input')].filter(element => element.getBoundingClientRect().width > 0 &&
              getComputedStyle(element).visibility === 'visible' && !element.closest('[inert]'))
              .map(element => ({ label: element.getAttribute('aria-label') ?? element.textContent.trim(),
                width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height })) }
        })
        const foreground = await page.screenshot({ path: join(directory, state + '-' + viewport + '.png'), animations: 'disabled' })
        const hide = await page.addStyleTag({ content: '* { -webkit-text-fill-color: transparent !important; } svg text { fill: transparent !important; }' })
        const background = await page.screenshot({ animations: 'disabled' })
        await hide.evaluate(node => node.remove())
        const axe = measureAxe ? await page.evaluate(async () => {
          const result = await window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })
          return { violations: result.violations.map(({ id, impact, nodes }) => ({ id, impact, nodes: nodes.map(node => node.target) })),
            incomplete: result.incomplete.map(({ id, nodes }) => ({ id, nodes: nodes.map(node => node.target) })) }
        }) : null
        report.push({ state, viewport, ...metrics, axe, text: measureContrast(foreground, background, metrics.text) })
        await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n')
        console.log(viewport, state)
      }
      if ((!repairs || repairs.has('gate')) && !report.some(entry => entry.state === 'gate')) {
        await page.goto(new URL('?debug=1&p=0&quality=medium', address).href)
        await page.getByRole('button', { name: 'Descend', exact: true }).waitFor()
        if (measureAxe) await page.addScriptTag({ path: axePath })
        await capture('gate')
      }
      if (report.length === 12 || (repairs && [...repairs].every(state => report.some(entry => entry.state === state)))) continue

      // A fresh debug document renders the authored poses on demand. Unlike
      // entering with sound enabled, it does not continuously rasterize during
      // screenshot comparisons on the software renderer.
      await page.goto(new URL('?debug=1&skipGate=1&p=0&quality=medium', address).href)
      await page.locator('canvas[data-warmed=true]').waitFor()
      await page.locator('#sun').waitFor()
      if (measureAxe) await page.addScriptTag({ path: axePath })
      await page.waitForFunction(() => [...document.querySelectorAll('.hud__enter, .hud__premium')].every(element => Number(getComputedStyle(element).opacity) === 1))
      async function pose(progress) {
        await page.evaluate(value => window.__rkv.setProgress(value), progress)
        await page.locator('canvas[data-camera-progress="' + progress.toFixed(5) + '"]').waitFor()
      }
      for (const progress of [0, .2, .45, .7, .9]) {
        await pose(progress)
        await capture('hud-' + progress)
      }
      await pose(.461)
      await page.locator('[data-niche="3"]').dispatchEvent('click')
      await page.locator('dialog[open]').waitFor()
      await capture('niche')
      await page.keyboard.press('Escape')
      await page.locator('dialog').waitFor({ state: 'detached' })
      await pose(1)
      await capture('closing')
      for (const [name, state] of [['Share my depth', 'share'], ['Sources', 'sources'], ['About', 'about']]) {
        await page.getByRole('button', { name, exact: true }).click()
        await page.locator('dialog[open]').waitFor()
        if (state === 'share') await page.getByRole('button', { name: 'Save image' }).click({ trial: true })
        await capture(state)
        await page.keyboard.press('Escape')
        await page.locator('dialog').waitFor({ state: 'detached' })
      }
      await page.getByRole('link', { name: 'Reading mode' }).click()
      await page.locator('.reading:not(.reading--overlay)').waitFor()
      await capture('reading')
    } catch (error) {
      await writeFile(join(directory, 'error-' + viewport + '.json'), JSON.stringify({
        viewport, captured: report.map(entry => entry.state), message: error.message, pageErrors,
      }, null, 2) + '\n')
      throw error
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
}
const combined = []
for (const [width, height] of sizes) {
  try {
    combined.push(...JSON.parse(await readFile(join(directory, 'audit-' + width + 'x' + height + '.json'), 'utf8')))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}
await writeFile(join(directory, 'contrast.json'), JSON.stringify(combined, null, 2) + '\n')
