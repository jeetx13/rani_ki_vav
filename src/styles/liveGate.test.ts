import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('live Gate design tokens', () => {
  it('uses tokens for colours, spacing and durations in the new transition rules', () => {
    const css = readFileSync(new URL('./global.css', import.meta.url), 'utf8')
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, selector]) => /gate--live|gate__content::before|gate::before|descent__hud|gate--leaving/.test(selector))
    expect(rules.length).toBeGreaterThan(5)
    for (const [, selector, declarations] of rules) {
      expect(declarations, selector).not.toMatch(/#[\da-f]{3,8}\b|\brgba?\(|\b\d+(?:\.\d+)?(?:px|rem|ms|s)\b/i)
      expect(declarations, selector).not.toMatch(/transition:\s*(?:filter|color|box-shadow|mix-blend-mode)/)
    }
  })
})
