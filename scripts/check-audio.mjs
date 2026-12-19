/* global AudioContext, AudioScheduledSourceNode, BaseAudioContext, OscillatorNode, document, window */
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = new URL(process.argv[2] ?? 'http://127.0.0.1:4173/')
url.search = 'debug=1&hud=1&quality=medium'
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 680, height: 740 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (entry) => { if (entry.type() === 'error') errors.push(entry.text()) })
  await page.addInitScript(() => {
    const Native = AudioContext
    const probe = window.audioProbe = { contexts: [], gains: [], filters: [], convolvers: [], analyzers: [], tones: [], resumeCalls: 0, blocked: true }
    window.AudioContext = class extends Native {
      constructor() {
        super()
        probe.contexts.push(this)
      }
      resume() {
        probe.resumeCalls++
        if (!probe.blocked) return super.resume()
        return super.suspend().then(() => { throw new Error('Simulated blocked audio') })
      }
    }
    for (const [method, list] of [
      ['createGain', 'gains'], ['createBiquadFilter', 'filters'],
      ['createConvolver', 'convolvers'], ['createAnalyser', 'analyzers'],
    ]) {
      const create = BaseAudioContext.prototype[method]
      BaseAudioContext.prototype[method] = function () {
        const node = create.call(this)
        probe[list].push(node)
        return node
      }
    }
    const start = AudioScheduledSourceNode.prototype.start
    AudioScheduledSourceNode.prototype.start = function (...args) {
      if (this instanceof OscillatorNode) probe.tones.push(this.frequency.value)
      return start.apply(this, args)
    }
  })

  await page.goto(url.href)
  const descend = page.getByRole('button', { name: 'Descend', exact: true })
  await descend.waitFor()
  assert.deepEqual(await page.evaluate(() => ({
    contexts: window.audioProbe.contexts.length, master: window.audioProbe.gains[2].gain.value,
    resumes: window.audioProbe.resumeCalls, state: window.audioProbe.contexts[0].state,
  })), { contexts: 1, master: 0, resumes: 0, state: 'suspended' })
  await descend.click()
  const enable = page.getByRole('button', { name: 'Tap to enable sound' })
  await enable.waitFor()
  await page.evaluate(() => { window.audioProbe.blocked = false })
  await enable.click()
  await page.waitForFunction(() => window.__rkv.state().audioStatus === 'ready' &&
    window.audioProbe.gains[2].gain.value > .595)
  assert.equal(await page.evaluate(() => window.audioProbe.contexts.length), 1)
  assert.deepEqual(await page.evaluate(() => window.audioProbe.tones.filter((hz) => hz === 55 || Math.abs(hz - 82.4) < .001).map((hz) => Number(hz.toFixed(1)))), [55, 82.4])
  const surface = await page.evaluate(() => ({
    frequency: window.audioProbe.filters.find(({ type }) => type === 'bandpass').frequency.value,
    length: window.audioProbe.convolvers[0].buffer.duration,
    channels: window.audioProbe.convolvers[0].buffer.numberOfChannels,
  }))
  assert.deepEqual(surface, { frequency: 400, length: .8, channels: 2 })

  await page.evaluate(() => window.__rkv.setProgress(.461))
  await page.locator('[data-niche="3"]').click()
  const dialog = page.getByRole('dialog')
  await dialog.waitFor()
  assert.ok(await page.evaluate(() => window.audioProbe.tones.includes(720)))
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await page.evaluate(() => window.__rkv.setProgress(.74))
  await page.waitForFunction(() => window.audioProbe.tones.some((hz) => hz >= 1200 && hz <= 2500))
  await page.evaluate(() => window.__rkv.setProgress(.88))
  await page.waitForFunction(() =>
    Math.abs(window.audioProbe.filters.find(({ type }) => type === 'bandpass').frequency.value - 150) < 1 &&
    window.audioProbe.convolvers.some((node) => node.buffer?.duration === 4.5))
  await page.evaluate(() => window.__rkv.setProgress(.98))

  const peak = await page.evaluate(async () => {
    let value = 0
    const samples = new Float32Array(4096)
    for (let count = 0; count < 30; count++) {
      await new Promise((resolve) => setTimeout(resolve, 30))
      for (const meter of window.audioProbe.analyzers) {
        meter.getFloatTimeDomainData(samples)
        for (const sample of samples) value = Math.max(value, Math.abs(sample))
      }
    }
    return value
  })
  assert.ok(peak > .001 && peak < .86, `Unexpected peak amplitude ${peak}`)

  const sound = page.getByRole('button', { name: 'Sound' })
  await sound.click()
  await page.waitForFunction(() => window.audioProbe.gains[2].gain.value < .001)
  await sound.click()
  await page.waitForFunction(() => window.audioProbe.gains[2].gain.value > .595)

  async function visibility(hidden) {
    await page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
    await page.waitForFunction((state) => window.audioProbe.contexts[0].state === state, hidden ? 'suspended' : 'running')
  }
  await visibility(true)
  await visibility(false)

  // A debug view without hud=1 must not publish the meter.
  await page.goto(new URL('?debug=1&skipGate=1&p=.74', url).href)
  await page.locator('canvas[data-draw-calls]').waitFor()
  assert.equal(await page.locator('.audio-meter').count(), 0)
  assert.equal(await page.evaluate(() => window.audioProbe.contexts.length), 0)
  assert.deepEqual(errors, [])
  console.log(JSON.stringify({ surface, deepWindHz: 150, deepImpulseSeconds: 4.5, peak, peakDbfs: 20 * Math.log10(peak) }, null, 2))
} finally {
  await browser.close()
}
