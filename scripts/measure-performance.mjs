/* global document, window, requestAnimationFrame */
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const local = process.argv[2] === 'local'
const localServer = local ? await createServer({ server: { host: '127.0.0.1', port: 4174, strictPort: true } }) : undefined
if (localServer) await localServer.listen()
const address = local ? 'http://127.0.0.1:4174/' : process.argv[2] ?? 'http://127.0.0.1:4173/'
const pass = process.argv[3] ?? (process.env.npm_lifecycle_event === 'bench' ? 'r2' : 'after')
const steps = Number(process.argv[4] ?? 120)
const polishPhase = /^(pol(?:[1-9]|10)|release-3\.0)$/.test(pass)
const reviewPhase = polishPhase || /^(r[0123]|r[45][ab]|p3|release-2\.1)$/.test(pass)
const warmed = reviewPhase && pass !== 'r0'
if ((!['before', 'after'].includes(pass) && !reviewPhase) || !Number.isInteger(steps) || steps < 40) throw new Error('Expected before/after or a review phase and at least 40 steps')
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

const report = { note: 'SwiftShader measurements are relative only; hardware performance will differ.', cpuThrottleRate: 4, viewport: { width: 390, height: 844, deviceScaleFactor: 2 }, steps, tiers: [] }

async function startup(quality) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  try {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: report.cpuThrottleRate })
    const url = new URL(address)
    url.search = new URLSearchParams({ perf: '1' }).toString()
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8 })
      Object.defineProperty(navigator, 'deviceMemory', { value: 4 })
    })
    await page.goto(url.href)
    const button = page.getByRole('button', { name: quality === 'lite' ? 'Lite' : 'Descend', exact: true })
    // Wait for warm-up to enable the button; force past the perf overlay on phone.
    await page.waitForFunction((label) => {
      const button = [...document.querySelectorAll('button')].find((candidate) => candidate.textContent?.trim() === label)
      return button && !button.disabled
    }, quality === 'lite' ? 'Lite' : 'Descend', { timeout: 180_000 })
    await button.click({ timeout: 180_000, force: true })
    await page.waitForFunction(() => window.__rkvPerf?.().worstStartupFrameMs !== null &&
      window.__rkvPerf?.().programCount > 0, null, { timeout: 90_000 })
    await page.waitForTimeout(3000)
    const beforeScroll = await page.evaluate(() => window.__rkvPerf())
    await page.locator('#sun').waitFor({ timeout: 90_000 })
    await page.evaluate(() => window.scrollTo(0, .7 * (document.documentElement.scrollHeight - window.innerHeight)))
    // Wait for native scrolling and the damped camera, including first-use compilation.
    await page.waitForFunction(() => Math.abs(window.__rkvPerf().cameraProgress - .7) < .001, null, { timeout: 90_000 })
    await page.waitForTimeout(1000)
    const afterScroll = await page.evaluate(() => window.__rkvPerf())
    if (warmed) {
      assert.equal(afterScroll.canvasMounts, 1)
      assert.equal(beforeScroll.programCount, afterScroll.warmupProgramCount)
      assert.equal(afterScroll.programCount, afterScroll.warmupProgramCount)
      assert.equal(afterScroll.programPeakAfterWarmup, afterScroll.warmupProgramCount)
    }
    const lighting = await page.locator('canvas').first().evaluate(canvas => ({
      bakeMs: canvas.dataset.lightBakeMs ? Number(canvas.dataset.lightBakeMs) : null,
      reduced: canvas.dataset.lightBakeReduced === 'true',
    }))
    return {
      worstFrameFirst3sMs: beforeScroll.worstStartupFrameMs,
      programCountBeforeScroll: beforeScroll.programCount,
      programCountAfterScroll: afterScroll.programCount,
      canvasMounts: afterScroll.canvasMounts,
      warmupProgramCount: afterScroll.warmupProgramCount,
      programPeakAfterWarmup: afterScroll.programPeakAfterWarmup,
      worstTransitionFrameMs: beforeScroll.worstTransitionFrameMs,
      lighting, beforeScroll, afterScroll,
    }
  } finally {
    await page.close()
  }
}
try {
  for (const quality of ['medium', 'lite']) {
    // The Gate exposes Lite only after the same warm-up and transitions to the
    // scene while changing tier. Measure startup once at the normal Medium
    // entry; both tiers get the complete direct-to-scene route sweep below.
    const startupMetrics = reviewPhase && quality === 'medium' ? await startup(quality) : undefined
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: report.cpuThrottleRate })
    const url = new URL(address)
    url.search = new URLSearchParams({ debug: '1', skipGate: '1', p: '0', quality }).toString()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
    await page.goto(url.href)
    await page.locator('canvas[data-camera-progress][data-draw-calls]').waitFor({ timeout: 180_000 })
    const canvasBounds = await page.locator('.descent__stage canvas').boundingBox()
    assert.equal(Math.round(canvasBounds.width), report.viewport.width)
    assert.equal(Math.round(canvasBounds.height), report.viewport.height)

    const result = await page.evaluate(async (steps) => {
      const canvas = document.querySelector('.descent__stage canvas')
      const gl = canvas.getContext('webgl2')
      const rendererInfo = gl.getExtension('WEBGL_debug_renderer_info')
      const programCountBeforeSweep = Number(canvas.dataset.programs)
      const wait = () => new Promise((resolve) => requestAnimationFrame(resolve))
      const peak = { calls: 0, triangles: 0, points: 0 }

      async function render(progress) {
        const expected = progress.toFixed(5)
        const started = performance.now()
        window.__rkv.setProgress(progress)
        do { await wait() } while (canvas.dataset.cameraProgress !== expected)
        return performance.now() - started
      }

      // Warm the shaders before timing the complete forward route.
      for (const p of [0, .28, .461, .68, .88, 1, 0]) await render(p)
      const frameIntervals = []
      let sampleFrames = true
      let lastFrame = 0
      function sampleFrame(now) {
        if (!sampleFrames) return
        if (lastFrame) frameIntervals.push(now - lastFrame)
        lastFrame = now
        requestAnimationFrame(sampleFrame)
      }
      requestAnimationFrame(sampleFrame)
      const frames = []
      for (let index = 1; index <= steps; index++) {
        const progress = index / steps
        const milliseconds = await render(progress)
        frames.push({ progress, milliseconds })
        peak.calls = Math.max(peak.calls, Number(canvas.dataset.drawCalls))
        peak.triangles = Math.max(peak.triangles, Number(canvas.dataset.triangles))
        peak.points = Math.max(peak.points, Number(canvas.dataset.points))
      }
      sampleFrames = false

      const descending = frames.toSorted((a, b) => b.milliseconds - a.milliseconds)
      const descendingFrameIntervals = frameIntervals.toSorted((a, b) => b - a)
      const averageMs = frames.reduce((sum, frame) => sum + frame.milliseconds, 0) / frames.length
      return {
        renderer: rendererInfo ? gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        averageMs, fps: 1000 / averageMs, p95Ms: descending[Math.floor(frames.length * .05)].milliseconds,
        frameTiming: {
          samples: frameIntervals.length,
          worstFrameMs: descendingFrameIntervals[0] ?? null,
          p95FrameMs: descendingFrameIntervals[Math.floor(frameIntervals.length * .05)] ?? null,
        },
        worst: descending.slice(0, 5), peak, frames,
        programCountBeforeSweep, programCountAfterSweep: Number(canvas.dataset.programs),
      }
    }, steps)
    assert.ok(result.drawingBuffer[0] >= report.viewport.width && result.drawingBuffer[1] >= report.viewport.height,
      'Full-size drawing buffer required for comparable measurements')
    assert.deepEqual(errors, [])
    assert.ok(result.peak.calls < 150)
    assert.ok(result.peak.triangles < (quality === 'medium' ? 250_000 : 120_000))
    if (warmed) assert.equal(result.programCountAfterSweep, result.programCountBeforeSweep)
    report.tiers.push({ quality, startup: startupMetrics, ...result })
    const summary = { ...result }
    delete summary.frames
    const startupSummary = startupMetrics && { ...startupMetrics }
    if (startupSummary) {
      delete startupSummary.beforeScroll
      delete startupSummary.afterScroll
    }
    console.log(JSON.stringify({ quality, startup: startupSummary, ...summary }, null, 2))
    await page.close()
  }
  const directory = process.argv[5] ?? (polishPhase ? `docs/review/polish/${pass}` : reviewPhase ? `docs/review/${pass}` : 'docs/review/phase-8')
  const output = pass === 'r0' ? `${directory}/baseline.json` : reviewPhase ? `${directory}/after.json` : `${directory}/performance-${pass}.json`
  await mkdir(directory, { recursive: true })
  await writeFile(output, JSON.stringify(report, null, 2) + '\n')
} finally {
  await browser.close()
  await localServer?.close()
}
