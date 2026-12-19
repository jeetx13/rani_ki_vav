import type { Drip } from './dripScheduler'
import { dripFrequency, roomFrequencies } from './mix'

function sine(context: AudioContext, frequency: number, amplitude: number, target: AudioNode | AudioParam) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.frequency.value = frequency
  gain.gain.value = amplitude
  oscillator.connect(gain)
  if (target instanceof AudioParam) gain.connect(target)
  else gain.connect(target)
  oscillator.start()
}

export function fillNoise(buffer: AudioBuffer) {
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  return buffer
}

export function createLayers(context: AudioContext, dry: AudioNode, wet: AudioNode, preparedNoise?: AudioBuffer) {
  const noise = preparedNoise ?? fillNoise(context.createBuffer(1, context.sampleRate * 5, context.sampleRate))

  function noiseBed(type: BiquadFilterType, frequency: number, offset: number) {
    const source = context.createBufferSource()
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    const pulse = context.createGain()
    source.buffer = noise
    source.loop = true
    filter.type = type
    filter.frequency.value = frequency
    filter.Q.value = type === 'bandpass' ? .7 : .5
    gain.gain.value = 0
    pulse.gain.value = type === 'lowpass' ? .78 : 1
    source.connect(filter).connect(pulse).connect(gain).connect(dry)
    source.start(0, offset)
    if (type === 'lowpass') sine(context, .17, .22, pulse.gain)
    return { frequency: filter.frequency, gain: gain.gain }
  }

  const wind = noiseBed('bandpass', 400, 0)
  const water = noiseBed('lowpass', 308, 1.6)
  const room = context.createGain()
  const breathing = context.createGain()
  room.gain.value = 0
  breathing.gain.value = .81
  for (const frequency of roomFrequencies) sine(context, frequency, .5, breathing)
  sine(context, .13, .19, breathing.gain)
  breathing.connect(room).connect(dry)

  const swell = context.createGain()
  swell.gain.value = 0
  sine(context, 110, .68, swell)
  sine(context, 165, .32, swell)
  swell.connect(dry)

  function blip(frequency: number, strength: number, at: number, decay: number, pan: number, reverberate: boolean) {
    const oscillator = context.createOscillator()
    const volume = context.createGain()
    oscillator.frequency.value = frequency
    volume.gain.setValueAtTime(.0001, at)
    volume.gain.exponentialRampToValueAtTime(strength, at + .006)
    volume.gain.exponentialRampToValueAtTime(.0001, at + decay)
    oscillator.connect(volume)
    const panner = context.createStereoPanner()
    panner.pan.value = pan
    volume.connect(panner).connect(dry)
    if (reverberate) panner.connect(wet)
    oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); panner.disconnect() }
    oscillator.start(at)
    oscillator.stop(at + decay + .006)
  }

  return {
    wind, water, room: room.gain, swell: swell.gain,
    drip(event: Drip, depth: number, gain: number, when: number) {
      blip(dripFrequency(event.strength, depth), gain * event.strength, when, .12, event.z * .78, true)
    },
    tick(when: number) { blip(720, .035, when, .045, 0, false) },
  }
}
