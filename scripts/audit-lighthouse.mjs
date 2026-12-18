import { mkdir, writeFile } from 'node:fs/promises'
import lighthouse from 'lighthouse'
import { chromium } from 'playwright'

const address = process.argv[2] ?? 'http://127.0.0.1:4173/'
const pass = process.argv[3] ?? 'after'
const directory = process.argv[4] ?? 'docs/review/phase-8'
if (!['before', 'after'].includes(pass)) throw new Error('Expected before or after')
const port = 9228
const chrome = await chromium.launch({
  executablePath: chromium.executablePath(),
  args: [`--remote-debugging-port=${port}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const result = await lighthouse(address, {
    port,
    output: ['json', 'html'],
    logLevel: 'error',
    formFactor: 'mobile',
  })
  if (!result || result.lhr.runtimeError) throw new Error(JSON.stringify(result?.lhr.runtimeError))
  await mkdir(directory, { recursive: true })
  const [json, html] = result.report
  await writeFile(`${directory}/lighthouse-${pass}.json`, json)
  await writeFile(`${directory}/lighthouse-${pass}.html`, html)
  const { categories, audits, configSettings } = result.lhr
  console.log(JSON.stringify({
    scores: Object.fromEntries(Object.entries(categories).map(([key, item]) => [key, Math.round(item.score * 100)])),
    mode: configSettings.formFactor, throttling: configSettings.throttling,
    metrics: Object.fromEntries(['first-contentful-paint', 'largest-contentful-paint', 'speed-index',
      'total-blocking-time', 'cumulative-layout-shift'].map((key) => [key, audits[key].numericValue])),
    lowScores: Object.values(audits).filter(({ score }) => score !== null && score < .9)
      .map(({ id, title, score, displayValue }) => ({ id, title, score, displayValue })),
  }, null, 2))
} finally {
  await chrome.close()
}
