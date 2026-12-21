import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const [before = 'docs/review/polish/baseline', after = 'docs/review/polish/pol9/verified',
  output = 'docs/review/polish/release-3.0/sheets'] = process.argv.slice(2)
const states = ['gate', 'hud-0', 'hud-0.2', 'hud-0.45', 'hud-0.7', 'hud-0.9', 'niche', 'closing', 'share', 'sources', 'about', 'reading']
const sizes = ['320x700', '360x740', '390x844', '430x932', '768x1024', '1024x768', '1440x900', '1920x1080', '844x390']
await mkdir(output, { recursive: true })
const browser = await chromium.launch()
try {
  for (const state of states) {
    const pairs = []
    for (const size of sizes) {
      const images = []
      for (const [label, directory] of [['Before', before], ['After', after]]) {
        const png = await readFile(join(directory, `${state}-${size}.png`))
        images.push(`<figure><figcaption>${label}</figcaption><img src="data:image/png;base64,${png.toString('base64')}"></figure>`)
      }
      pairs.push(`<section><h2>${size}</h2><div>${images.join('')}</div></section>`)
    }
    const page = await browser.newPage({ viewport: { width: 1800, height: 900 } })
    await page.setContent(`<!doctype html><html><style>
      *{box-sizing:border-box}body{margin:20px;background:#1b120c;color:#f6ebdd;font:16px monospace}
      h1,h2,figure{margin:0}h1{margin-bottom:16px}h2,figcaption{font-size:16px;padding:8px}
      main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
      section{border:1px solid #8f6d48;padding:8px}section div{display:grid;grid-template-columns:1fr 1fr;gap:8px}
      img{display:block;width:100%;height:360px;object-fit:contain;object-position:top}
    </style><body><h1>${state}</h1><main>${pairs.join('')}</main></body></html>`)
    await page.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
    await page.screenshot({ path: join(output, `${state}.png`), fullPage: true })
    await page.close()
  }
} finally {
  await browser.close()
}
