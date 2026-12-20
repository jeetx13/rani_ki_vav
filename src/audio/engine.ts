import { useStore } from '../state/store'
import { dripTime } from './dripClock'
import { dripsBetween } from './dripScheduler'
import { createReverb, fillImpulse } from './impulse'
import { createLayers, fillNoise } from './layers'
import { audioMix, reverbLengths } from './mix'

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext }
const masterLevel = .6
const lookahead = .16
let session: ReturnType<typeof createSession> | undefined
let unlocked = false
let resuming = false
let activation = 0
let silentHintShown = false
let preparedAudio: { noise: AudioBuffer; impulse: AudioBuffer } | undefined

function measureAudio(name: string, start: number) {
  try { performance.measure(name, { start, end: performance.now() }) } catch { /* Optional timing API. */ }
}

function createSession(context: AudioContext) {
  const dry = context.createGain()
  const wet = context.createGain()
  const master = context.createGain()
  const compressor = context.createDynamicsCompressor()
  const ceiling = context.createWaveShaper()
  const split = context.createChannelSplitter(2)
  const meters = [context.createAnalyser(), context.createAnalyser()]
  const samples = new Float32Array(4096)

  master.gain.value = 0
  compressor.threshold.value = -14
  compressor.knee.value = 0
  compressor.ratio.value = 20
  compressor.attack.value = .003
  compressor.release.value = .18
  // Bound both channels independently even during a compressor transient.
  ceiling.curve = Float32Array.from({ length: 2049 }, (_, index) => {
    const x = index / 1024 - 1
    return .86 * Math.tanh(x / .86)
  })
  dry.connect(master).connect(compressor).connect(ceiling).connect(context.destination)
  ceiling.connect(split)
  meters.forEach((meter, index) => {
    meter.fftSize = samples.length
    split.connect(meter, index)
  })

  const reverb = createReverb(context, wet, master, preparedAudio?.impulse)
  const layers = createLayers(context, dry, wet, preparedAudio?.noise)
  let scheduledThrough = 0

  function update() {
    const { depth, smooth, mode } = useStore.getState()
    if (mode !== 'experience') return
    const time = dripTime(smooth)
    if (time === undefined) scheduledThrough = 0
    if (context.state !== 'running') return
    const now = context.currentTime
    const mix = audioMix(depth, smooth)
    for (const [parameter, value] of [
      [layers.wind.frequency, mix.windFrequency], [layers.wind.gain, mix.windGain],
      [layers.water.frequency, mix.waterFrequency], [layers.water.gain, mix.waterGain],
      [layers.room, mix.roomGain], [layers.swell, mix.swellGain], [reverb.send, mix.reverbSend],
    ] as const) parameter.setTargetAtTime(value, now, .085)
    reverb.select(mix.reverbBucket, now)

    if (time === undefined) return
    const end = time + lookahead
    for (const event of dripsBetween(Math.max(time, scheduledThrough), end)) {
      if (mix.dripGain > 0) layers.drip(event, depth, mix.dripGain, now + event.time - time)
    }
    scheduledThrough = end
  }

  window.setInterval(update, 35)
  useStore.subscribe((state, previous) => {
    if (state.mode !== 'experience' && previous.mode === 'experience') {
      dripTime(0)
      scheduledThrough = 0
      void context.suspend().catch(() => {})
    }
    if (state.activeNiche !== null && previous.activeNiche === null &&
        state.audioOn && context.state === 'running') layers.tick(context.currentTime)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void context.suspend().catch(() => {})
    else if (unlocked && useStore.getState().mode === 'experience') void recoverAudio()
  })
  context.addEventListener('statechange', () => {
    if (document.hidden || useStore.getState().mode !== 'experience') return
    if (context.state === 'running') {
      unlocked = true
      useStore.setState({ audioStatus: 'ready' })
    } else if (!resuming) useStore.setState({ audioStatus: 'blocked' })
  })

  return {
    context,
    ramp(enabled: boolean, seconds: number) {
      const time = context.currentTime
      const parameter = master.gain
      if (typeof parameter.cancelAndHoldAtTime === 'function') parameter.cancelAndHoldAtTime(time)
      else {
        const gain = parameter.value
        parameter.cancelScheduledValues(time)
        parameter.setValueAtTime(gain, time)
      }
      parameter.linearRampToValueAtTime(enabled ? masterLevel : 0, time + seconds)
    },
    peak() {
      let peak = 0
      for (const meter of meters) {
        meter.getFloatTimeDomainData(samples)
        for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
      }
      return peak
    },
  }
}

function offerSilentModeHint() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (!ios || silentHintShown) return
  silentHintShown = true
  try {
    if (sessionStorage.getItem('rkv-silent-hint')) return
    sessionStorage.setItem('rkv-silent-hint', '1')
  } catch { /* Private browsing can deny storage. */ }
  useStore.setState({ audioSilentHint: true })
}

async function resumeAudio(seconds: number) {
  const current = session
  if (!current) return
  const attempt = ++activation
  resuming = true
  useStore.setState({ audioStatus: 'starting' })
  const timer = window.setTimeout(() => {
    if (activation === attempt && current.context.state !== 'running' && !document.hidden) {
      useStore.setState({ audioStatus: 'blocked' })
    }
  }, 900)
  try {
    await current.context.resume()
    if (activation !== attempt) return
    unlocked = current.context.state === 'running'
    if (unlocked && useStore.getState().mode === 'experience' && !document.hidden) {
      current.ramp(useStore.getState().audioOn, seconds)
      useStore.setState({ audioStatus: 'ready' })
    } else if (!document.hidden) useStore.setState({ audioStatus: 'blocked' })
  } catch {
    if (activation === attempt && !document.hidden) useStore.setState({ audioStatus: 'blocked' })
  } finally {
    clearTimeout(timer)
    if (activation === attempt) resuming = false
  }
}

export function prepareDescentAudio() {
  if (session) return
  if (!preparedAudio && typeof AudioBuffer !== 'undefined') {
    const sampleRate = 48_000
    try {
      const noise = fillNoise(new AudioBuffer({ numberOfChannels: 1, length: sampleRate * 5, sampleRate }))
      const impulse = fillImpulse(new AudioBuffer({ numberOfChannels: 2, length: Math.ceil(sampleRate * reverbLengths[0]), sampleRate }))
      preparedAudio = { noise, impulse }
    } catch { /* Older browsers bake into the actual session's buffers. */ }
  }
  createAudioSession(true)
}

function createAudioSession(preparing: boolean) {
  if (!session) {
    const Context = window.AudioContext ?? (window as AudioWindow).webkitAudioContext
    let context: AudioContext | undefined
    try {
      if (Context) {
        const started = performance.now()
        context = new Context()
        measureAudio('rkv-audio-context', started)
        // The prepared graph has a zero master gain and no audio is resumed
        // until Descend. Suspending also protects browsers with autoplay permission.
        if (preparing) void context.suspend().catch(() => {})
        const building = performance.now()
        session = createSession(context)
        measureAudio('rkv-audio-graph', building)
        preparedAudio = undefined
      }
    } catch {
      void context?.close().catch(() => {})
    }
  }
}

export function startDescentAudio() {
  if (useStore.getState().audioOn) offerSilentModeHint()
  // A browser that denied context creation before activation can retry here,
  // and every successful session is resumed directly from the user's gesture.
  createAudioSession(false)
  if (!session) {
    useStore.setState({ audioStatus: 'blocked' })
    return
  }
  void resumeAudio(1.2)
}

export function recoverAudio() {
  return resumeAudio(.4)
}

export function setDescentMuted(muted: boolean) {
  if (!muted && useStore.getState().mode === 'experience') offerSilentModeHint()
  session?.ramp(!muted, .4)
}

export function readAudioPeak() {
  return session?.context.state === 'running' ? session.peak() : 0
}

export function audioSessionStarted() {
  return session !== undefined
}
