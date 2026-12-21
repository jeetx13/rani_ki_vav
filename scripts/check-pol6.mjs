/* global document, window, getComputedStyle */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium, devices } from 'playwright'

const [address = 'http://127.0.0.1:4173/', directory = 'docs/review/polish/pol6/devices-after', mode = 'after'] = process.argv.slice(2)
await mkdir(directory, { recursive: true })
const path = `${directory}/devices.json`
let report = []
try { report = JSON.parse(await readFile(path, 'utf8')) } catch (error) { if (error.code !== 'ENOENT') throw error }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const names = ['iPhone 13', 'iPhone 15', 'Pixel 7', 'iPad Mini', 'iPhone 13 landscape', '844x390 touch']
try {
  for (const name of names) {
    if (report.some(item => item.name === name && !item.failures.length)) continue
    const profile = devices[name] ?? { ...devices['iPhone 13 landscape'], viewport: { width: 844, height: 390 } }
    const { defaultBrowserType, ...options } = profile
    const page = await browser.newPage(options)
    page.setDefaultTimeout(120000)
    const id = name.toLowerCase().replaceAll(' ', '-')
    const record = { name, viewport: profile.viewport, descriptorBrowser: defaultBrowserType, engine: 'chromium', failures: [], states: {} }
    const check = (condition, issue) => { if (!condition) record.failures.push(issue) }
    async function shot(state) {
      await page.waitForTimeout(850)
      const metrics = await page.evaluate(() => {
        const scope = document.querySelector('dialog[open]') ?? document.querySelector('.gate') ?? document.querySelector('.hud') ?? document.body
        const all = [...scope.querySelectorAll('button, a[href], input')]
        const targets = all.filter(node => {
          const style = getComputedStyle(node)
          const rect = node.getBoundingClientRect()
          return style.visibility === 'visible' && style.display !== 'none' && rect.width > 0 && rect.height > 0 && !node.closest('[aria-hidden="true"], [inert]')
        }).map(node => {
          const rect = node.getBoundingClientRect()
          const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
          return { label: node.getAttribute('aria-label') ?? node.textContent.trim() ?? node.id, x: rect.x, y: rect.y, width: rect.width, height: rect.height, reachable: !!hit && (hit === node || node.contains(hit)) }
        })
        const box = scope.getBoundingClientRect()
        return { width: window.innerWidth, height: window.innerHeight, overflow: document.documentElement.scrollWidth - window.innerWidth, targets,
          scope: scope.className, bounds: { x: box.x, y: box.y, width: box.width, height: box.height }, scrollHeight: scope.scrollHeight, clientHeight: scope.clientHeight,
          touch: window.matchMedia('(pointer: coarse)').matches, hover: window.matchMedia('(hover: hover)').matches }
      })
      await page.screenshot({ path: `${directory}/${id}-${state}.png`, scale: 'css' })
      record.states[state] = metrics
      check(metrics.overflow <= 0, `${state}: horizontal overflow`)
      check(metrics.touch && !metrics.hover, `${state}: touch descriptor failed`)
      if (mode === 'after') {
        for (const target of metrics.targets) {
          check(target.width >= 44 && target.height >= 44, `${state}: ${target.label} target under 44px`)
          if (state === 'gate' || state === 'hud' || state === 'closing') {
            const fixed = target.x < 140 && target.y + target.height > metrics.height - 64
            check(!fixed, `${state}: ${target.label} overlaps badge keep-out`)
          }
        }
        if (profile.viewport.height < 480 && ['closing', 'share'].includes(state)) {
          const actions = metrics.targets.filter(target => ['Share my depth', 'Sources', 'About', 'Replay', 'Share', 'Save image', 'Copy link', 'Close'].includes(target.label))
          check(actions.length > 0 && actions.every(target => target.reachable), `${state}: landscape actions not simultaneously reachable`)
        }
      }
    }
    async function pose(value) {
      await page.evaluate(p => window.__rkv.setProgress(p), value)
      await page.waitForFunction(p => document.querySelector('.descent__stage canvas').dataset.cameraProgress === p.toFixed(5), value)
    }
    try {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('clipboard fallback test') } } })
      })
      const cdp = await page.context().newCDPSession(page)
      const landscape = profile.viewport.height < 480
      const insets = landscape ? { top: 0, left: 44, right: 44, bottom: 21 } : name.startsWith('iPhone') ? { top: 47, left: 0, right: 0, bottom: 34 } : { top: 0, left: 0, right: 0, bottom: 0 }
      try {
        await cdp.send('Emulation.setSafeAreaInsets', { insets })
        record.safeArea = insets
      } catch (error) { record.safeArea = { unavailable: String(error) } }
      await page.goto(new URL('?debug=1&quality=lite&perf=1', address).href)
      await page.locator('canvas[data-warmed=true]').waitFor()
      await page.locator('.perf-overlay').evaluate(node => { node.style.visibility = 'hidden' })
      await page.getByRole('button', { name: 'Descend', exact: true }).waitFor()
      await shot('gate')
      await page.getByRole('button', { name: 'Sound', exact: true }).click()
      await page.getByRole('button', { name: 'Lite', exact: true }).click()
      await page.locator('#sun').waitFor()
      await pose(.2)
      await shot('hud')
      record.input = await page.locator('#sun').evaluate(node => ({ fontSize: parseFloat(getComputedStyle(node).fontSize), stageTouch: getComputedStyle(document.querySelector('main.descent')).touchAction }))
      if (mode === 'after') {
        check(record.input.fontSize >= 16, 'Sun range input below 16px')
        check(record.input.stageTouch === 'pan-y', 'Native vertical touch scroll unavailable')
      }
      await pose(.45)
      await shot('carvings')
      const hotspot = page.locator('.hotspot').first()
      if (await hotspot.count()) {
        await hotspot.click()
        await shot('niche')
        await page.getByRole('button', { name: 'Close', exact: true }).click()
        await page.locator('dialog').waitFor({ state: 'detached' })
      }
      await pose(1)
      await shot('closing')
      await page.getByRole('button', { name: 'Share my depth', exact: true }).click()
      await page.locator('.share-card').waitFor()
      await page.getByRole('button', { name: 'Save image', exact: true }).waitFor()
      await shot('share')
      await page.getByRole('button', { name: 'Copy link', exact: true }).click()
      const manual = page.locator('.share-link')
      await manual.waitFor()
      record.input.shareFontSize = await manual.evaluate(node => parseFloat(getComputedStyle(node).fontSize))
      if (mode === 'after') check(record.input.shareFontSize >= 16, 'Share input below 16px')
      await page.getByRole('button', { name: 'Close', exact: true }).click()
      await page.locator('dialog').waitFor({ state: 'detached' })
      await pose(.2)
      await page.emulateMedia({ contrast: 'more' })
      await shot('contrast-more')
      await page.emulateMedia({ forcedColors: 'active' })
      await shot('forced-colors')
      await page.emulateMedia({ contrast: 'no-preference', forcedColors: 'none' })
      record.canvas = await page.evaluate(() => {
        const perf = window.__rkvPerf()
        return { mounts: perf.canvasMounts, programs: perf.programCount, warmupPrograms: perf.warmupProgramCount }
      })
      check(record.canvas.mounts === 1 && record.canvas.programs === record.canvas.warmupPrograms, 'Canvas or shader stability regression')
      await page.goto(new URL('#reading', address).href)
      await page.locator('.reading__navigation').waitFor()
      await shot('reading')
    } catch (error) { record.failures.push(String(error)) }
    finally { await page.close() }
    report = report.filter(item => item.name !== name).concat(record)
    await writeFile(path, JSON.stringify(report, null, 2) + '\n')
    console.log(JSON.stringify({ name, states: Object.keys(record.states), safeArea: record.safeArea, failures: record.failures }))
  }
} finally { await browser.close() }
if (report.some(item => item.failures.length)) process.exitCode = 1
