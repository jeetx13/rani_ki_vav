import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { expect, it } from 'vitest'
import * as strings from './copy'
import { sourceCredits } from './sources'
import { factNotes } from './facts'

const banned = /\b(?:1063|1032|widow\w*|sandstone|limestone|brick\w*|cooler|degrees?|align\w*|solstice\w*|ticket\w*|opening\s+hours)\b/i

it('keeps banned claims out of the public copy deck, HTML and inline JSX', () => {
  expect(JSON.stringify({ ...strings, sourceCredits, factNotes })).not.toMatch(banned)
  const index = readFileSync('index.html', 'utf8')
  expect(index).not.toMatch(banned)
  expect(index).toContain(strings.metaCopy.title)
  expect(index).toContain(strings.metaCopy.description)

  for (const file of ts.sys.readDirectory('src', ['.tsx'])) {
    const jsx = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.ESNext, true)
    function visit(node: ts.Node) {
      if (ts.isJsxText(node)) expect(node.text, file).not.toMatch(banned)
      if (ts.isStringLiteral(node) && ts.isJsxAttribute(node.parent)) {
        const attr = node.parent.name.getText(jsx)
        if (['aria-label', 'aria-description', 'alt', 'title', 'placeholder'].includes(attr)) {
          expect(node.text, file).not.toMatch(banned)
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(jsx)
  }
})
