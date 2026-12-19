import { reverbLengths } from './mix'

export function createImpulse(context: AudioContext, seconds: number) {
  const buffer = context.createBuffer(2, Math.ceil(context.sampleRate * seconds), context.sampleRate)
  return fillImpulse(buffer)
}

export function fillImpulse(buffer: AudioBuffer) {
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel)
    for (let index = 0; index < samples.length; index++) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / (samples.length - 1)) ** 3
    }
  }
  return buffer
}

export function createReverb(context: AudioContext, input: AudioNode, output: AudioNode, preparedImpulse?: AudioBuffer) {
  const send = context.createGain()
  input.connect(send)
  const pair = [0, 1].map((index) => {
    const convolver = context.createConvolver()
    const level = context.createGain()
    level.gain.value = 1 - index
    send.connect(convolver).connect(level).connect(output)
    return { convolver, level: level.gain }
  })
  const impulses = new Map<number, AudioBuffer>()
  if (preparedImpulse) impulses.set(0, preparedImpulse)

  function impulse(bucket: number) {
    let buffer = impulses.get(bucket)
    if (!buffer) {
      buffer = createImpulse(context, reverbLengths[bucket])
      impulses.set(bucket, buffer)
    }
    return buffer
  }

  let active = 0
  let current = 0
  let fadeEnds = 0
  pair[active].convolver.buffer = impulse(current)
  return {
    send: send.gain,
    select(bucket: number, time: number) {
      if (bucket === current || time < fadeEnds) return
      const next = 1 - active
      pair[next].convolver.buffer = impulse(bucket)
      fadeEnds = time + .48
      for (const index of [active, next]) {
        const gain = pair[index].level
        gain.cancelScheduledValues(time)
        gain.setValueAtTime(Number(index === active), time)
        gain.linearRampToValueAtTime(Number(index === next), fadeEnds)
      }
      active = next
      current = bucket
    },
  }
}
