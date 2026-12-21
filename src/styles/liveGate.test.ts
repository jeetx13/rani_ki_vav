import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('live Gate design tokens', () => {
  it('uses tokens for colours, spacing and durations in the new transition rules', () => {
    const css = ['global.css', 'hud.css'].map(file => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n')
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, selector]) => /gate--live|gate__content::before|gate::before|descent__hud|gate--leaving/.test(selector))
    expect(rules.length).toBeGreaterThan(5)
    for (const [, selector, declarations] of rules) {
      expect(declarations, selector).not.toMatch(/#[\da-f]{3,8}\b|\brgba?\(|\b\d+(?:\.\d+)?(?:px|rem|ms|s)\b/i)
      expect(declarations, selector).not.toMatch(/transition:\s*(?:filter|color|box-shadow|mix-blend-mode)/)
    }
  })

  it('keeps the live Gate gradient full-screen with an unboxed footer', () => {
    const css = ['global.css', 'hud.css'].map(file => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n')
    expect(css).toMatch(/\.gate--live::before\s*\{\s*opacity:\s*1/)
    expect(css).not.toMatch(/\.gate--live \.gate__footer\s*\{[^}]*background:\s*color-mix/)
    expect(css).not.toMatch(/\.gate__content::before/)
  })
})
