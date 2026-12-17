import { expect, it } from 'vitest'
import { autoProgress, autoTimeAt } from './autoDescent'

it('covers the route and slows to 40% through the carving section', () => {
  expect(autoProgress(0)).toBe(0)
  expect(autoProgress(1)).toBe(1)
  const velocity = (progress: number) => {
    const t = autoTimeAt(progress)
    expect(autoProgress(t)).toBeCloseTo(progress, 5)
    return (autoProgress(t + .001) - autoProgress(t - .001)) / .002
  }
  expect(velocity(.52) / velocity(.30)).toBeCloseTo(.4, 6)
  expect(velocity(.04)).toBeGreaterThan(0)
})
