/* global document, window, getComputedStyle */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const sites = [
  ['campuscrave', 'https://campuscravefood1829.embarko.app/'],
  ['dejaq', 'https://dejaq.embarko.app/'],
]
const viewports = [[390, 844], [1440, 900]]
const directory = 'docs/review/premium/refs'
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ args: ['--mute-audio'] })
const reports = []

async function pageSignals(page) {
  return page.evaluate(() => {
    const styleOf = element => {
      if (!element) return null
      const style = getComputedStyle(element)
      return { family: style.fontFamily, size: style.fontSize, weight: style.fontWeight,
        tracking: style.letterSpacing, lineHeight: style.lineHeight }
    }
    const animationOf = element => {
      const style = getComputedStyle(element)
      return { tag: element.tagName.toLowerCase(), position: style.position, cursor: style.cursor,
        animationName: style.animationName, animationDuration: style.animationDuration, animationTiming: style.animationTimingFunction,
        transitionProperty: style.transitionProperty, transitionDuration: style.transitionDuration,
        transitionTiming: style.transitionTimingFunction, timeline: style.animationTimeline ?? null }
    }
    const visible = element => {
      const rect = element.getBoundingClientRect(), style = getComputedStyle(element)
      return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
    }
    const elements = [...document.querySelectorAll('body *')].slice(0, 2500).filter(visible)
    const fixed = elements.filter(element => ['fixed', 'sticky'].includes(getComputedStyle(element).position))
      .slice(0, 25).map(animationOf)
    const animated = elements.filter(element => {
      const style = getComputedStyle(element)
      return style.animationName !== 'none' || style.animationTimeline && style.animationTimeline !== 'auto'
    }).slice(0, 25).map(animationOf)
    const loaderCandidates = [...document.querySelectorAll('[class*="loader" i], [class*="preload" i], [id*="loader" i], [role="progressbar"]')]
      .filter(visible).map(element => element.tagName.toLowerCase())
    return {
      fonts: { h1: styleOf(document.querySelector('h1')), body: styleOf(document.body), button: styleOf(document.querySelector('button')) },
      cursor: { body: getComputedStyle(document.body).cursor,
        customElements: elements.filter(element => /url\(|^none$/.test(getComputedStyle(element).cursor)).length },
      fixed, animated, activeAnimations: document.getAnimations().length, loaderCandidates,
      media: [...document.querySelectorAll('audio,video')].map(element => ({ tag: element.tagName.toLowerCase(), paused: element.paused, muted: element.muted, autoplay: element.autoplay })),
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      documentHeight: document.documentElement.scrollHeight,
      viewport: { width: window.innerWidth, height: window.innerHeight },
    }
  })
}

async function interactiveStyle(locator) {
  return locator.evaluate(element => {
    const style = getComputedStyle(element)
    return { tag: element.tagName.toLowerCase(), role: element.getAttribute('role'), cursor: style.cursor,
      opacity: style.opacity, transform: style.transform, background: style.backgroundColor, border: style.borderColor,
      outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`, focusVisible: element.matches(':focus-visible'),
      transition: { property: style.transitionProperty, duration: style.transitionDuration, timing: style.transitionTimingFunction, delay: style.transitionDelay },
      animation: { name: style.animationName, duration: style.animationDuration, timing: style.animationTimingFunction } }
  })
}

async function desktopStates(page, cdp, folder) {
  const items = await page.locator('a[href], button, [role="button"], [role="link"]').all()
  const results = []
  await cdp.send('DOM.enable')
  await cdp.send('CSS.enable')
  for (const item of items) {
    if (results.length === 20) break
    if (!await item.isVisible().catch(() => false)) continue
    if (await item.evaluate(element => !!element.closest('form') || element.hasAttribute('disabled')).catch(() => true)) continue
    const index = results.length + 1
    const entry = { index }
    let nodeId
    try {
      await item.scrollIntoViewIfNeeded({ timeout: 3000 })
      entry.normal = await interactiveStyle(item)
      await item.hover({ timeout: 3000 })
      await page.waitForTimeout(250)
      entry.hover = await interactiveStyle(item)
      await item.screenshot({ path: join(folder, `interaction-${index}-hover.png`), timeout: 3000 })
      await page.keyboard.press('Tab')
      await item.focus({ timeout: 3000 })
      entry.focus = await interactiveStyle(item)
      await item.screenshot({ path: join(folder, `interaction-${index}-focus.png`), timeout: 3000 })
      // Force the CSS pseudo-state locally so no click, submission or navigation occurs.
      await item.evaluate((element, id) => element.setAttribute('data-reference-review-id', String(id)), index)
      const { root } = await cdp.send('DOM.getDocument')
      const node = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-reference-review-id="${index}"]` })
      nodeId = node.nodeId
      if (nodeId) {
        await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['active'] })
        await page.waitForTimeout(200)
        entry.press = await interactiveStyle(item)
        await item.screenshot({ path: join(folder, `interaction-${index}-press.png`), timeout: 3000 })
      }
    } catch (error) { entry.error = String(error.message).split('\n')[0] }
    finally {
      if (nodeId) await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] }).catch(() => {})
    }
    results.push(entry)
  }
  return results
}

try {
  for (const [site, address] of sites) for (const [width, height] of viewports) {
    const folder = join(directory, site, `${width}x${height}`)
    await mkdir(folder, { recursive: true })
    const reportPath = join(folder, 'report.json')
    try {
      const previous = JSON.parse(await readFile(reportPath, 'utf8'))
      reports.push(previous)
      console.log(JSON.stringify({ site, width, height, resumed: true, status: previous.status, error: previous.error }))
      continue
    } catch (error) { if (error.code !== 'ENOENT') throw error }
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: width === 390, hasTouch: width === 390 })
    const report = { site, address, width, height, attempted: new Date().toISOString(), screenshots: [], requests: 0, transferredBytes: 0 }
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    page.on('request', () => { report.requests++ })
    cdp.on('Network.loadingFinished', ({ encodedDataLength }) => { report.transferredBytes += encodedDataLength })
    await page.addInitScript(() => {
      window.__referenceMetrics = { lcp: null, cls: 0 }
      try { new PerformanceObserver(list => {
        const last = list.getEntries().at(-1)
        if (last) window.__referenceMetrics.lcp = last.startTime
      }).observe({ type: 'largest-contentful-paint', buffered: true }) } catch { /* unsupported */ }
      let sessionStart = 0, lastShift = 0, sessionValue = 0
      try { new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (entry.hadRecentInput) continue
          if (lastShift && entry.startTime - lastShift < 1000 && entry.startTime - sessionStart < 5000) sessionValue += entry.value
          else { sessionStart = entry.startTime; sessionValue = entry.value }
          lastShift = entry.startTime
          window.__referenceMetrics.cls = Math.max(window.__referenceMetrics.cls, sessionValue)
        }
      }).observe({ type: 'layout-shift', buffered: true }) } catch { /* unsupported */ }
    })
    await writeFile(reportPath, JSON.stringify({ ...report, error: 'Capture interrupted before completion' }, null, 2) + '\n')
    try {
      const response = await page.goto(address, { waitUntil: 'load', timeout: 40_000 })
      report.status = response?.status() ?? null
      if (!response || response.status() >= 400) {
        report.unreachable = `HTTP ${report.status ?? 'unavailable'}`
        await page.screenshot({ path: join(folder, 'unreachable.png') }).catch(() => {})
      } else {
        const loaded = performance.now()
        for (const target of [300, 1000, 2000, 4000]) {
          await page.waitForTimeout(Math.max(0, loaded + target - performance.now()))
          const file = `load-${target}ms.png`
          await page.screenshot({ path: join(folder, file), timeout: 8000 })
          report.screenshots.push({ file, elapsedMs: Math.round(performance.now() - loaded) })
          if (target === 300) report.initial = await pageSignals(page)
        }
        report.performance = await page.evaluate(() => ({
          fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
          lcp: window.__referenceMetrics.lcp, cls: window.__referenceMetrics.cls,
          resourceCount: performance.getEntriesByType('resource').length,
          reportedTransferBytes: performance.getEntriesByType('resource').reduce((sum, entry) => sum + entry.transferSize, 0),
        }))
        report.performance.requests = report.requests
        report.performance.transferredBytes = report.transferredBytes
        report.normal = await pageSignals(page)
        const maximum = Math.max(0, report.normal.documentHeight - height)
        const step = Math.round(height * .8)
        const count = Math.ceil(maximum / step)
        // A bounded initial document prevents infinite feeds from repeatedly loading more content.
        report.scrollTruncated = count > 60
        for (let i = 1; i <= Math.min(count, 60); i++) {
          await page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), Math.min(maximum, step * i))
          await page.waitForTimeout(180)
          const file = `scroll-${String(i).padStart(2, '0')}.png`
          await page.screenshot({ path: join(folder, file), timeout: 8000 })
          report.screenshots.push({ file, y: await page.evaluate(() => window.scrollY) })
        }
        if (width === 1440) report.interactions = await desktopStates(page, cdp, folder)
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.waitForTimeout(400)
        report.reduced = await pageSignals(page)
        await page.screenshot({ path: join(folder, 'reduced-motion.png'), timeout: 8000 })
      }
    } catch (error) {
      report.error = String(error.message).split('\n')[0]
      if (report.status == null) report.unreachable = report.error
    } finally {
      reports.push(report)
      await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n')
      console.log(JSON.stringify({ site, width, height, status: report.status, unreachable: report.unreachable,
        error: report.error, captures: report.screenshots.length, interactions: report.interactions?.length, performance: report.performance }))
      await page.close()
    }
  }
  await writeFile(join(directory, 'reports.json'), JSON.stringify(reports, null, 2) + '\n')
} finally {
  await browser.close()
}
