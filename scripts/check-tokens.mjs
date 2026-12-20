import { writeFile } from 'node:fs/promises'
import { styleDeclarations } from './style-inventory.mjs'

const declarations = await styleDeclarations()
const violations = []
const literalColour = /#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab|lab|lch)a?\(|\b(?:black|white)\b/i
const literalLength = /(?<![\w-])-?(?:\d*\.)?\d+(?:px|rem|em|vw|vh|svh|dvh)\b/i
const literalDuration = /(?<![\w-])(?:\d*\.)?\d+(?:ms|s)\b/
const literalEasing = /(?<![\w-])(?:ease(?:-in-out|-in|-out)?\b|linear\b|(?:cubic-bezier|steps)\s*\()/i

for (const declaration of declarations) {
  const { property, value, file } = declaration
  if (property.startsWith('--')) continue
  // Inline procedural SVG paint is an independently authored asset. Inspect the
  // CSS surrounding it, rather than interpreting the URL as CSS declarations.
  const css = value.replace(/url\(["']?[^)]*\)/gi, 'url()').replace(/(?<![\w.-])0(?:px|rem|em|vw|vh|svh|dvh)\b/g, '0')
  const reasons = []
  if (literalColour.test(css)) reasons.push('off-token colour')
  if ((property === 'font' || property === 'font-size') && literalLength.test(css)) reasons.push('off-scale font size')
  if ((property === 'line-height' || property === 'letter-spacing') && css !== '0' && css !== 'normal' && !/^var\(--(?:leading|tracking)-[\w-]+\)$/.test(css)) reasons.push('untokened type metrics')
  if (/^(?:margin|padding|gap|row-gap|column-gap|text-underline-offset|inset|top|bottom|left|right)(?:-|$)/.test(property) &&
      literalLength.test(css)) reasons.push('untokened spacing')
  if (/^(?:animation|transition)(?:-|$)/.test(property)) {
    if (literalDuration.test(css) && !/^0(?:ms|s)$/.test(css)) reasons.push('untokened duration')
    if (literalEasing.test(css)) reasons.push('untokened easing')
  }
  if (reasons.length) violations.push({ ...declaration, file, reasons })
}

const output = process.argv[2]
if (output) await writeFile(output, JSON.stringify({ count: violations.length, violations }, null, 2) + '\n')
console.log(JSON.stringify({ count: violations.length, sample: violations.slice(0, 12) }, null, 2))
if (violations.length) process.exitCode = 1
