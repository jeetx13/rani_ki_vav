/* global document, window, requestAnimationFrame */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const [address = 'http://127.0.0.1:4173/', directory = 'docs/review/polish/baseline'] = process.argv.slice(2)
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-gpu'] })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
  page.setDefaultTimeout(90000)
  await page.addInitScript(() => {
    // React DevTools' public integration hook is called on production commits.
    // PerformedWork identifies fibers that actually rendered in that commit.
    window.__auditReact = { commits: 0, renders: 0, renderers: 0 }
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      supportsFiber: true,
      inject() { return ++window.__auditReact.renderers },
      onCommitFiberRoot(_renderer, root) {
        window.__auditReact.commits++
        function visit(fiber) {
          if (!fiber) return
          if ([0, 1, 11, 14, 15].includes(fiber.tag) && (fiber.flags & 1)) window.__auditReact.renders++
          for (let child = fiber.child; child; child = child.sibling) visit(child)
        }
        visit(root.current)
      },
      onCommitFiberUnmount() {},
    }
  })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  await cdp.send('Page.enable')
  let layers = null
  let peakLayers = 0
  cdp.on('LayerTree.layerTreeDidChange', event => {
    layers = event.layers?.length ?? 0
    peakLayers = Math.max(peakLayers, layers)
  })
  await page.goto(new URL('?debug=1&skipGate=1&p=0&quality=medium', address).href)
  await page.locator('canvas[data-warmed=true]').waitFor()
  await page.locator('#sun').waitFor()
  await cdp.send('DOM.enable')
  await cdp.send('LayerTree.enable')
  await page.screenshot()
  await page.waitForTimeout(1500)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const report = { viewport: '390x844', cpuThrottleRate: 4, layerMeasurement: 'CDP LayerTree after scene warm-up with GPU compositing enabled', phases: [] }
  async function sample(phase, seconds) {
    peakLayers = layers ?? 0
    const reactBefore = await page.evaluate(() => ({ ...window.__auditReact }))
    const before = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(metric => [metric.name, metric.value]))
    const started = Date.now()
    if (phase === 'scroll') {
      await page.evaluate(duration => new Promise(resolve => {
        const start = performance.now()
        function step(now) {
          const progress = Math.min(1, (now - start) / duration)
          window.scrollTo(0, progress * (document.documentElement.scrollHeight - window.innerHeight))
          if (progress < 1) requestAnimationFrame(step)
          else resolve()
        }
        requestAnimationFrame(step)
      }), seconds * 1000)
    } else {
      await page.waitForTimeout(seconds * 1000)
    }
    const elapsed = (Date.now() - started) / 1000
    const after = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(metric => [metric.name, metric.value]))
    const reactAfter = await page.evaluate(() => ({ ...window.__auditReact }))
    const metricsPerSecond = Object.fromEntries(
      ['ScriptDuration', 'TaskDuration', 'LayoutCount', 'RecalcStyleCount'].map(key => [key, (after[key] - before[key]) / elapsed]))
    report.phases.push({ phase, elapsed, metricsPerSecond, layers, peakLayers,
      reactRendersPerSecond: reactAfter.renderers ? (reactAfter.renders - reactBefore.renders) / elapsed : null,
      reactCommitsPerSecond: reactAfter.renderers ? (reactAfter.commits - reactBefore.commits) / elapsed : null })
    await writeFile(join(directory, 'cdp-performance.json'), JSON.stringify(report, null, 2) + '\n')
  }
  await sample('scroll', 20)
  await page.waitForTimeout(1500)
  await sample('idle', 10)
  console.log(JSON.stringify(report, null, 2))
} finally {
  await browser.close()
}
