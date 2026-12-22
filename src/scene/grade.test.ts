import { expect, it } from 'vitest'
import { acts, gradeAt } from './grade'

it('uses the PRD endpoints and fades toward deep umber during Act II', () => {
  expect(gradeAt(0)).toMatchObject({ near: 40, far: 160, sunIntensity: 2.2, ambientStrength: 0.9 })
  expect(gradeAt(0.25).far).toBeGreaterThan(gradeAt(0.38).far)
  expect(gradeAt(0.52)).toMatchObject({ near: 9, far: 60, sunIntensity: 1.2, bloom: 0.40 })
  expect(gradeAt(0.75)).toMatchObject({ near: 7, far: 68, ambientStrength: 0.50, sunIntensity: 1.45, shaftOpacity: 0.55, bloom: 0.50 })
  expect(gradeAt(1).fog).toEqual(gradeAt(0).fog)
})

it('smoothsteps from 30 millipoints before each act boundary through 30 after', () => {
  expect(gradeAt(0.09).sunIntensity).toBeCloseTo(2.2, 10)
  expect(gradeAt(0.105).sunIntensity).toBeCloseTo(2.10625, 10)
  expect(gradeAt(0.12).sunIntensity).toBeCloseTo(1.9, 10)
  expect(gradeAt(0.15).sunIntensity).toBeCloseTo(1.6, 10)
  for (const { start } of acts.slice(1)) {
    for (const p of [start - 0.03, start, start + 0.03]) {
      const left = gradeAt(p - 1e-7)
      const right = gradeAt(p + 1e-7)
      expect(left.near).toBeCloseTo(right.near, 3)
      expect(left.fog[0]).toBeCloseTo(right.fog[0], 4)
    }
  }
})
