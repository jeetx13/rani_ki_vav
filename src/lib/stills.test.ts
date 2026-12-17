import { expect, it } from 'vitest'
import { captions } from '../content/copy'
import { stillAt } from './stills'

it('holds a fixed pose through each caption and ends on the upward view', () => {
  for (const { start, end } of captions) {
    expect(stillAt(start)).toBe(start)
    expect(stillAt(end)).toBe(start)
  }
  expect(stillAt(0)).toBe(0)
  expect(stillAt(.97)).toBe(.93)
  expect(stillAt(1)).toBe(1)
})
