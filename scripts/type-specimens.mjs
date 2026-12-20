/* global document, window, getComputedStyle, FontFace */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { measureContrast } from './contrast.mjs'

const [address = 'http://127.0.0.1:4173/', directory = 'docs/review/polish/pol3/specimens'] = process.argv.slice(2)
await mkdir(directory, { recursive: true })
const alternatives = [
  { name: 'fraunces', family: 'Fraunces Specimen', weight: 500, file: 'fraunces-latin-500-normal.woff2' },
  { name: 'instrument-serif', family: 'Instrument Serif Specimen', weight: 400, file: 'instrument-serif-latin-400-normal.woff2' },
]
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const reportPath = join(directory, 'metrics.json')
let results = []
try {
  results = JSON.parse(await readFile(reportPath, 'utf8'))
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
  page.setDefaultTimeout(180000)
  await page.goto(new URL('?debug=1&skipGate=1&p=.12&quality=medium', address).href)
  await page.locator('canvas[data-camera-progress="0.12000"]').waitFor()
  for (const alternative of alternatives) {
    const data = await readFile(join(directory, 'fonts', alternative.file))
    alternative.bytes = data.length
    await page.evaluate(async ({ family, weight, base64 }) => {
      const face = new FontFace(family, `url(data:font/woff2;base64,${base64})`, { weight: String(weight) })
      document.fonts.add(await face.load())
    }, { ...alternative, base64: data.toString('base64') })
  }
  for (const [shot, progress] of [['s3', .12], ['s7', .461], ['s11', .88]]) {
    await page.evaluate(value => window.__rkv.setProgress(value), progress)
    await page.locator(`canvas[data-camera-progress="${progress.toFixed(5)}"]`).waitFor()
    await page.locator('.caption__words').waitFor()
    await page.waitForTimeout(1000)
    for (const face of [{ name: 'cormorant-garamond' }, ...alternatives]) {
      if (results.some(result => result.shot === shot && result.face === face.name)) continue
      const style = face.family ? await page.addStyleTag({ content: `.caption { font-family: '${face.family}'; font-weight: ${face.weight}; }` }) : undefined
      await page.evaluate(() => document.fonts.ready)
      const metrics = await page.evaluate(() => {
        const words = document.querySelector('.caption__words')
        const runs = [...words.children].map(element => {
          const style = getComputedStyle(element)
          const { x, y, width, height } = element.getBoundingClientRect()
          return { text: element.textContent, x, y, width, height, color: style.color.match(/\d+(?:\.\d+)?/g).map(Number),
            opacity: Number(style.opacity), size: parseFloat(style.fontSize), weight: Number(style.fontWeight), disabled: false }
        })
        const style = getComputedStyle(words)
        const context = document.createElement('canvas').getContext('2d')
        context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
        return { text: words.textContent, fontSize: parseFloat(style.fontSize), fontFamily: style.fontFamily,
          xHeight: context.measureText('x').actualBoundingBoxAscent,
          lines: new Set(runs.map(run => Math.round(run.y))).size, runs }
      })
      const foreground = await page.screenshot({ path: join(directory, `${shot}-${face.name}.png`), animations: 'disabled' })
      const hide = await page.addStyleTag({ content: '.caption__words span { -webkit-text-fill-color: transparent !important; }' })
      const background = await page.screenshot({ animations: 'disabled' })
      await hide.evaluate(node => node.remove())
      const contrast = measureContrast(foreground, background, metrics.runs)
      delete metrics.runs
      results.push({ shot, face: face.name, ...metrics, bytes: face.bytes ?? null, contrast })
      if (style) await style.evaluate(node => node.remove())
      await writeFile(reportPath, JSON.stringify(results, null, 2) + '\n')
      console.log(`${shot} ${face.name}: ${metrics.lines} lines, ${metrics.xHeight.toFixed(1)}px x-height`)
    }
  }
} finally {
  await browser.close()
}
