import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('hud.css', import.meta.url), 'utf8')

describe('HUD motion rules', () => {
  it('uses design tokens for animation and transition timing', () => {
    for (const [, declaration] of css.matchAll(/(?:animation(?:-delay)?|transition):\s*([^;]+);/g)) {
      expect(declaration).not.toMatch(/\b\d+(?:\.\d+)?(?:ms|s)\b|(?<![\w-])ease(?:-out|-in|-in-out)?\b/)
    }
    for (const [, transition] of css.matchAll(/transition:\s*([^;]+);/g)) {
      expect(transition).toMatch(/^(?:opacity|transform)\b/)
    }
  })

  it('restricts hover states to fine pointers and disables entry motion before activation', () => {
    const coarse = css.replace(/@media \(hover: hover\) and \(pointer: fine\) \{[\s\S]*?\n\}/g, '')
    expect(coarse).not.toContain(':hover')
    expect(css).toContain('.descent__hud--waiting .hud__enter { animation: none; }')
    expect(css).not.toContain('clip-path:')
  })
})
