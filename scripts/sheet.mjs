import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { imageMetrics } from './image-metrics.mjs'

const address = process.argv[2] ?? 'http://127.0.0.1:4173/'
const phase = process.argv[3] ?? 'r2'
if (!/^(r[0123]|r[45][ab]|p3|release-2\.1)$/.test(phase)) throw new Error('Expected a review phase')
const directory = resolve('docs/review', phase)
const reference = address === '--reference'
const source = reference ? resolve('docs/review', process.argv[4] ?? (phase === 'r2' ? 'r1' : phase === 'r1' ? 'r0' : 'final')) : directory
const prefix = reference ? 'before-' : ''
if (!reference) execFileSync(process.execPath, ['scripts/shots.mjs', address, phase], { stdio: 'inherit' })

const tiles = []
const metrics = {}
for (let shot = 1; shot <= 12; shot++) {
  const images = []
  for (const size of ['390x844', '1440x900']) {
    const name = `s${shot}-${size}.png`
    const path = resolve(source, name)
    const data = await readFile(path)
    images.push(`<figure><img src="data:image/png;base64,${data.toString('base64')}"><figcaption>${size}</figcaption></figure>`)
    if ([1, 3, 5, 6, 7].includes(shot)) metrics[name] = await imageMetrics(path)
  }
  tiles.push(`<section><h2>S${shot}</h2><div>${images.join('')}</div></section>`)
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1812, height: 900 }, deviceScaleFactor: 1 })
  await page.setContent(`<!doctype html><html><head><style>
    *{box-sizing:border-box}body{background:#201812;color:#f6ebdd;font:14px monospace;margin:16px}
    main{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
    section{background:#35271e;padding:10px}h2{font-size:15px;margin:0 0 6px}
    section div{display:grid;grid-template-columns:143px 1fr;align-items:start;gap:8px}
    figure{margin:0}img{width:100%;height:auto;display:block}figcaption{margin-top:4px}
    </style></head><body><main>${tiles.join('')}</main></body></html>`)
  await page.locator('img').evaluateAll(async (images) => Promise.all(images.map((img) => img.decode())))
  await page.screenshot({ path: resolve(directory, `${prefix}contact-sheet.png`), fullPage: true })
} finally {
  await browser.close()
}
await writeFile(resolve(directory, `${prefix}image-metrics.json`), JSON.stringify(metrics, null, 2) + '\n')
