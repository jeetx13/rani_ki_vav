/* global document, ShareArtwork */
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { build } from 'vite'

const index = await readFile(new URL('../index.html', import.meta.url), 'utf8')
const canonical = index.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
if (!canonical) throw new Error('The canonical URL is missing from index.html')

const [bundle] = await build({
  configFile: false,
  logLevel: 'silent',
  build: {
    write: false,
    lib: {
      entry: fileURLToPath(new URL('../src/lib/shareCard.ts', import.meta.url)),
      name: 'ShareArtwork',
      formats: ['iife'],
      fileName: 'share',
    },
  },
})

const fontCss = await Promise.all([
  ['Cormorant Garamond', 'cormorant-garamond', 600],
  ['Inter', 'inter', 400],
  ['IBM Plex Mono', 'ibm-plex-mono', 400],
].map(async ([family, name, weight]) => {
  const url = new URL(`../node_modules/@fontsource/${name}/files/${name}-latin-${weight}-normal.woff2`, import.meta.url)
  const bytes = await readFile(url)
  return `@font-face { font-family: "${family}"; font-weight: ${weight}; src: url(data:font/woff2;base64,${bytes.toString('base64')}); }`
}))

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.setContent(`<!doctype html><html lang="en"><style>
    ${fontCss.join('')}
    body { margin: 0; } canvas { display: block; }
  </style><canvas width="1200" height="630"></canvas></html>`)
  await page.addScriptTag({ content: bundle.output.find((item) => item.type === 'chunk').code })
  await page.evaluate(async (url) => {
    await Promise.all([
      document.fonts.load('600 90px "Cormorant Garamond"'),
      document.fonts.load('400 20px Inter'),
      document.fonts.load('400 16px "IBM Plex Mono"'),
    ])
    ShareArtwork.drawShareCard(document.querySelector('canvas'), 0, url, true)
  }, canonical)
  await page.locator('canvas').screenshot({ path: 'public/og-image.png' })
} finally {
  await browser.close()
}
