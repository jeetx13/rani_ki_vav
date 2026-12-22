/* global document, getComputedStyle */
import assert from 'node:assert/strict'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright'
import { checkDistAssets } from './check-dist-assets.mjs'

const distAssets = await checkDistAssets(resolve('dist'))
assert.deepEqual(distAssets.missing, [], `Missing dist assets: ${JSON.stringify(distAssets.missing)}`)

const address = new URL(process.argv[2] ?? 'http://127.0.0.1:4173/')
const directory = process.argv[3] ?? 'docs/review/phase-8'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const assets = await readdir('dist/assets')
assert.ok(!assets.some((name) => name.endsWith('.map')))
const report = {}
try {
  const staticContext = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 740 } })
  const staticPage = await staticContext.newPage()
  await staticPage.goto(address.href)
  assert.equal(await staticPage.getByRole('heading', { name: 'Rani ki Vav', exact: true }).isVisible(), true)
  assert.equal(await staticPage.getByRole('button', { name: 'Preparing the descent…' }).isDisabled(), true)
  await staticContext.close()

  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const session = await page.context().newCDPSession(page)
  await session.send('Network.enable')
  await session.send('Network.setCacheDisabled', { cacheDisabled: true })
  await session.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750,
  })
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const remote = []
  const consoleMessages = []
  const errors = []
  page.on('request', (request) => { if (!request.url().startsWith(address.origin)) remote.push(request.url()) })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (entry) => {
    consoleMessages.push({ type: entry.type(), message: entry.text() })
    if (entry.type() === 'error') errors.push(entry.text())
  })

  await page.goto(address.href, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Descend', exact: true }).waitFor({ timeout: 90_000 })
  await page.evaluate(() => document.fonts.ready)
  const timings = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0]
    const paints = performance.getEntriesByType('paint')
    const resources = performance.getEntriesByType('resource').map((item) => ({
      name: new URL(item.name).pathname, startTime: item.startTime, transferSize: item.transferSize,
      encodedBodySize: item.encodedBodySize, initiatorType: item.initiatorType,
    }))
    const scene = resources.find((item) => /\/(Scene|three)-[^/]+\.js$/.test(item.name))
    return { htmlBytes: navigation.encodedBodySize, paints: Object.fromEntries(paints.map((item) => [item.name, item.startTime])),
      sceneStart: scene?.startTime, resources }
  })
  assert.ok(timings.paints['first-contentful-paint'] > 0)
  assert.ok(timings.sceneStart >= timings.paints['first-contentful-paint'], 'Static Gate should paint before scene download')
  const criticalNames = timings.resources.filter((item) => item.startTime < timings.sceneStart ||
      /\.(woff2?|svg)$/.test(item.name)).map((item) => item.name.split('/').at(-1))
  const unique = [...new Set(criticalNames)]
  const fileSizes = []
  for (const file of ['index.html', ...unique]) {
    const directory = assets.includes(file) ? 'dist/assets' : 'dist'
    const bytes = await readFile(resolve(directory, file))
    const compressed = /\.(js|css|html|svg)$/.test(file) ? gzipSync(bytes).length : bytes.length
    fileSizes.push({ file, rawBytes: bytes.length, gzipOrFontBytes: compressed })
  }
  const gateRaw = fileSizes.reduce((sum, item) => sum + item.rawBytes, 0)
  const gateCompressed = fileSizes.reduce((sum, item) => sum + item.gzipOrFontBytes, 0)
  const lazyAssets = assets.filter((name) => /^(Scene|three)-.*\.js$/.test(name))
  const lazyGzip = (await Promise.all(lazyAssets.map(async (name) => gzipSync(await readFile(`dist/assets/${name}`)).length)))
    .reduce((sum, bytes) => sum + bytes, 0)
  report.gate = { ...timings, gateRaw, gateCompressed, fileSizes, lazyAssets, lazyGzip }
  assert.ok(gateRaw < 300_000, `Uncompressed Gate assets total ${gateRaw} bytes`)
  assert.ok(lazyGzip < 1_500_000)
  assert.ok(timings.paints['first-contentful-paint'] < 2000, 'Fast 4G Gate FCP should be under 2 s')
  assert.deepEqual(remote, [])
  assert.deepEqual(errors, [])
  report.consoleMessages = consoleMessages
  await page.close()

  const keys = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const url = new URL(address)
  url.search = 'debug=1&skipGate=1&quality=medium&p=.12'
  await keys.goto(url.href)
  await keys.locator('canvas[data-camera-progress]').waitFor()
  const stageBounds = await keys.locator('.descent__stage canvas').boundingBox()
  assert.equal(Math.round(stageBounds.width), 390)
  assert.equal(Math.round(stageBounds.height), 844)
  const tabOrder = []
  for (let i = 0; i < 5; i++) {
    await keys.keyboard.press('Tab')
    tabOrder.push(await keys.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent?.trim() || document.activeElement.id))
  }
  assert.deepEqual(tabOrder, ['Auto', 'Sound', 'Reading mode', 'More', 'sun'])
  assert.equal(await keys.locator('#sun').evaluate((input) => getComputedStyle(input).outlineWidth), '2px')
  const sunBefore = await keys.locator('#sun').inputValue()
  await keys.keyboard.press('ArrowRight')
  const sunAfter = await keys.locator('#sun').inputValue()
  assert.notEqual(sunBefore, sunAfter)
  await keys.locator(`canvas[data-sun="${sunAfter}"]`).waitFor()
  await keys.keyboard.press('Shift+Tab')
  await keys.keyboard.press('Shift+Tab')
  await keys.keyboard.press('Enter')
  await keys.getByRole('heading', { name: 'Rani ki Vav', exact: true }).waitFor()
  report.keyboard = { tabOrder, sunBefore, sunAfter, readingActivated: true }
  await keys.close()

  // A strict static mount supplies only actual release files. Direct fragment links require no SPA rewrite.
  const mount = new URL('/stepwell/', address)
  const nested = await browser.newPage({ viewport: { width: 360, height: 740 } })
  const failures = []
  const responses = []
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
    '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml' }
  await nested.route(`${mount.origin}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname
    if (!path.startsWith(mount.pathname)) {
      failures.push(path)
      return route.fulfill({ status: 404, body: 'Not found' })
    }
    const relative = path.slice(mount.pathname.length) || 'index.html'
    try {
      const body = await readFile(resolve('dist', relative))
      responses.push(relative)
      return route.fulfill({ body, contentType: types[extname(relative)] ?? 'application/octet-stream' })
    } catch {
      return route.fulfill({ status: 404, body: 'Not found' })
    }
  })
  await nested.goto(mount.href + '#reading')
  await nested.getByRole('heading', { name: 'Rani ki Vav', exact: true }).waitFor()
  await nested.goto(mount.href + '?debug=1&skipGate=1&quality=lite&p=.12')
  await nested.locator('canvas[data-camera-progress]').waitFor()
  assert.equal(await nested.evaluate(async () => (await fetch('assets/missing.png')).status), 404)
  assert.deepEqual(failures, [])
  assert.ok(responses.some((file) => /assets\/Scene-/.test(file)))
  report.distAssets = distAssets
  report.relativeMount = { url: mount.href, requests: responses, missingStatus: 404 }
  await nested.close()
  await mkdir(directory, { recursive: true })
  await writeFile(`${directory}/release-check.json`, JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ firstContentfulPaint: timings.paints['first-contentful-paint'],
    sceneStart: timings.sceneStart, gateRaw, gateCompressed, lazyGzip, keyboard: report.keyboard, nested: 'passed' }, null, 2))
} finally {
  await browser.close()
}
