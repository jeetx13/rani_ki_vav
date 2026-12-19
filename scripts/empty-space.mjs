import { readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { PNG } from 'pngjs'

export function emptySpace(buffer) {
  const { width, height, data } = PNG.sync.read(buffer)
  const cells = Array.from({ length: 64 }, (_, index) => {
    const column = index % 8, row = Math.floor(index / 8)
    let sum = 0, squares = 0, count = 0
    for (let y = Math.floor(row * height / 8); y < (row + 1) * height / 8; y += 3) {
      for (let x = Math.floor(column * width / 8); x < (column + 1) * width / 8; x += 3) {
        const i = (y * width + x) * 4
        const luminance = (.2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]) / 255
        sum += luminance
        squares += luminance * luminance
        count++
      }
    }
    const mean = sum / count
    return { column, row, mean, deviation: Math.sqrt(Math.max(0, squares / count - mean * mean)) }
  })
  const low = new Set(cells.map((cell, index) => cell.deviation < .025 ? index : -1).filter(index => index >= 0))
  const flags = []
  while (low.size) {
    const first = low.values().next().value
    const group = [first]
    low.delete(first)
    for (const index of group) {
      for (const next of [index % 8 > 0 ? index - 1 : -1, index % 8 < 7 ? index + 1 : -1, index - 8, index + 8]) {
        if (low.delete(next)) group.push(next)
      }
    }
    if (group.length >= 3) flags.push(group.map(index => cells[index]))
  }
  return { width, height, cells, flags }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const directory = process.argv[2] ?? 'docs/review/polish/baseline'
  const files = (await readdir(directory)).filter(name => /^(?:gate|reading|closing|about|sources|share|niche|photo)-.*\.png$/.test(name))
  const reports = []
  for (const file of files) reports.push({ file, ...emptySpace(await readFile(resolve(directory, file))) })
  await writeFile(resolve(directory, 'empty-space.json'), JSON.stringify(reports, null, 2) + '\n')
  console.log(JSON.stringify(reports.map(({ file, flags }) => ({ file, flags: flags.length })), null, 2))
}
