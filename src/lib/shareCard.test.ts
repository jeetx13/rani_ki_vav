import { describe, expect, it } from 'vitest'
import { sectionLayout, shareDepth, shareLayout, shareMessage } from './shareCard'

describe('share card layout', () => {
  it('uses exact portrait and preview dimensions', () => {
    expect(shareLayout(25)).toMatchObject({ width: 1080, height: 1350 })
    expect(shareLayout(25, true)).toMatchObject({ width: 1200, height: 630 })
  })

  it('rounds and clamps the maximum reached and maps it to the silhouette', () => {
    expect([shareDepth(-4), shareDepth(24.6), shareDepth(32), shareDepth(NaN)]).toEqual([0, 25, 30, 0])
    const section = sectionLayout(100, 300, 10, 24.6)
    expect(section.marker).toEqual({ x1: 480, x2: 830, y: 550 })
    expect(section.points.every(([x, y]) => x >= 100 && x <= 850 && y >= 300 && y < section.base)).toBe(true)
    expect(shareMessage(24.6, 'https://example.com/')).toContain('25 m into Rani ki Vav')
  })
})
