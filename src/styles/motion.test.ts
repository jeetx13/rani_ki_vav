import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { motionDuration } from '../lib/motion'

const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8')
const tokens = read('tokens.css')
const styles = ['global.css', 'hud.css', 'reading.css'].map(read).join('\n')

describe('motion system', () => {
  it('keeps application timings aligned with the CSS scale', () => {
    for (const duration of Object.values(motionDuration)) {
      expect(tokens).toContain(`--duration-${duration}: ${duration}ms`)
    }
    expect(tokens).toContain('--ease-spring: linear(')
  })

  it('uses balanced token-based motion declarations', () => {
    for (const [, value] of styles.matchAll(/(?:animation(?:-delay)?|transition):\s*([^;]+);/g)) {
      let depth = 0
      for (const char of value) {
        if (char === '(') depth++
        if (char === ')') depth--
        expect(depth).toBeGreaterThanOrEqual(0)
      }
      expect(depth).toBe(0)
      expect(value).not.toMatch(/\b\d+(?:ms|s)\b/)
    }
    expect([...styles.matchAll(/will-change:/g)].length).toBeLessThanOrEqual(6)
  })
})
