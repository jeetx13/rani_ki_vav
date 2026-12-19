import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const [directory = 'docs/review/polish/baseline'] = process.argv.slice(2)
const states = ['gate', 'hud-0', 'hud-0.2', 'hud-0.45', 'hud-0.7', 'hud-0.9', 'niche', 'closing', 'share', 'sources', 'about', 'reading']
const files = await readdir(directory)
const sizes = files.filter(file => /^audit-\d+x\d+\.json$/.test(file)).map(file => file.slice(6, -5))
const browser = await chromium.launch()
try {
  for (const size of sizes) {
    const tiles = []
    for (const state of states) {
      const file = state + '-' + size + '.png'
      if (!files.includes(file)) continue
      const data = await readFile(join(directory, file))
      tiles.push('<figure><figcaption>' + state + '</figcaption><img src="data:image/png;base64,' + data.toString('base64') + '"></figure>')
    }
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
    await page.setContent('<html><style>body{background:#1b120c;color:#f6ebdd;font:16px monospace;margin:12px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}figure{margin:0;min-width:0}img{width:100%;height:auto;max-height:470px;object-fit:contain;object-position:center;display:block}figcaption{padding:4px}</style><body><h1>' + size + '</h1><main>' + tiles.join('') + '</main></body></html>')
    await page.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
    await page.screenshot({ path: join(directory, 'contact-' + size + '.png'), fullPage: true })
    await page.close()
  }
} finally {
  await browser.close()
}
