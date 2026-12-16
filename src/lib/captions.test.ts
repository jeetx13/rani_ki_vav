import { expect, it } from 'vitest'
import { captions } from '../content/copy'
import { captionAt } from './captions'

const windows = [
  ['C1', 0.01, 0.04], ['C2', 0.045, 0.08], ['C3', 0.085, 0.12],
  ['C4', 0.15, 0.2], ['C5', 0.22, 0.28], ['C6', 0.30, 0.36],
  ['H3', 0.44, 0.48], ['C7', 0.66, 0.70], ['C8', 0.72, 0.78],
  ['C9', 0.80, 0.85], ['C10', 0.86, 0.90],
] as const

it.each(windows)('%s owns both of its endpoints and clears outside the window', (id, start, end) => {
  for (const progress of [start, (start + end) / 2, end]) {
    expect(captionAt(progress)?.id).toBe(id)
    expect(captions.filter((line) => progress >= line.start && progress <= line.end)).toHaveLength(1)
  }
  expect(captionAt(start - 0.00001)).toBeNull()
  expect(captionAt(end + 0.00001)).toBeNull()
})

it('jumps directly to the current window on fast scroll', () => {
  expect(captionAt(0)?.id).toBeUndefined()
  expect(captionAt(0.8)?.id).toBe('C9')
  expect(captionAt(0.46)?.id).toBe('H3')
  expect(captionAt(0.5)).toBeNull()
})
