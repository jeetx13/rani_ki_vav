import { readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import postcss from 'postcss'

export async function styleDeclarations() {
  const names = (await readdir('src/styles')).filter(name => name.endsWith('.css'))
  const declarations = []
  for (const file of names) {
    const path = `src/styles/${file}`
    const tree = postcss.parse(await readFile(path, 'utf8'), { from: path })
    tree.walkDecls(declaration => {
      declarations.push({
        file: path,
        line: declaration.source.start.line,
        selector: declaration.parent.selector ?? declaration.parent.name,
        property: declaration.prop,
        value: declaration.value,
      })
    })
  }
  return declarations
}

export function categories(property, value) {
  const names = []
  if (property === 'font' || property === 'font-size') names.push('font-size')
  if (property === 'font' || property === 'line-height') names.push('line-height')
  if (property === 'letter-spacing') names.push('letter-spacing')
  if (/color|background|border|shadow|fill|stroke|outline/.test(property) ||
      /#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i.test(value)) names.push('colour')
  if (/^(?:margin|padding|gap|row-gap|column-gap|inset|top|bottom|left|right|text-underline-offset)/.test(property)) names.push('spacing')
  if (/^(?:animation|transition)/.test(property)) names.push('duration', 'easing')
  return names
}

export function inventory(declarations) {
  const counts = new Map()
  for (const declaration of declarations) {
    for (const category of categories(declaration.property, declaration.value)) {
      const key = JSON.stringify([category, declaration.property, declaration.value])
      const current = counts.get(key) ?? { category, property: declaration.property, value: declaration.value, count: 0 }
      current.count++
      counts.set(key, current)
    }
  }
  return [...counts.values()].sort((a, b) => a.category.localeCompare(b.category) || b.count - a.count || a.value.localeCompare(b.value))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const output = process.argv[2] ?? 'docs/review/polish/baseline/style-inventory.json'
  const declarations = await styleDeclarations()
  await writeFile(output, JSON.stringify({ inventory: inventory(declarations), declarations }, null, 2) + '\n')
  console.log(`Inventoried ${declarations.length} authored CSS declarations in ${output}`)
}
