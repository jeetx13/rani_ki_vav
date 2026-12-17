import { expect, it } from 'vitest'
import { audioMix, dripFrequency, roomFrequencies } from './mix'

it('glides wind from 400 to 150 Hz, stops it at Act IV and deepens the room', () => {
  expect(audioMix(0, 0)).toMatchObject({ windFrequency: 400, waterGain: 0, dripGain: 0, reverbLength: .8 })
  expect(audioMix(25, .64)).toMatchObject({ windFrequency: 150, windGain: 0, reverbLength: 4.5 })
  expect(audioMix(12, .20).windFrequency).toBeLessThan(audioMix(0, 0).windFrequency)
  expect(audioMix(20, .65).roomGain).toBeGreaterThan(audioMix(2, .65).roomGain)
  expect(roomFrequencies).toEqual([55, 82.4])
})

it('introduces drips in Act III, water in Act IV and the swell during ascent', () => {
  expect(audioMix(10, .429).dripGain).toBe(0)
  expect(audioMix(10, .43).dripGain).toBeGreaterThan(0)
  expect(audioMix(16, .64).waterGain).toBe(0)
  expect(audioMix(20, .74).waterGain).toBeGreaterThan(0)
  expect(audioMix(25, .88).roomGain).toBeLessThan(audioMix(25, .81).roomGain)
  expect(audioMix(25, .88).dripGain).toBeLessThan(audioMix(25, .81).dripGain)
  expect(audioMix(20, .97).swellGain).toBeGreaterThan(audioMix(25, .90).swellGain)
  expect(audioMix(16, 1).waterGain).toBe(0)
})

it('uses bounded reverb buckets and pitches throughout the depth range', () => {
  expect([0, 6, 12, 18, 25].map((depth) => audioMix(depth, 0).reverbBucket)).toEqual([0, 1, 2, 3, 4])
  expect(audioMix(-10, 0).reverbLength).toBe(.8)
  expect(audioMix(80, 0).reverbLength).toBe(4.5)
  expect(dripFrequency(0, 25)).toBe(1200)
  expect(dripFrequency(1, 0)).toBe(2500)
})
