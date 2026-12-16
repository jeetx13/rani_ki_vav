type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext }
let muted = false
let playback: { context: AudioContext; output: GainNode } | undefined

export function setDescentMuted(next: boolean) {
  muted = next
  if (!playback) return
  const { context, output } = playback
  const now = context.currentTime
  const level = output.gain.value
  output.gain.cancelScheduledValues(now)
  output.gain.setValueAtTime(level, now)
  output.gain.linearRampToValueAtTime(next ? 0 : 1, now + 0.4)
}

export async function playDescentTone() {
  const Context = window.AudioContext ?? (window as AudioWindow).webkitAudioContext
  if (!Context) return

  let context: AudioContext | undefined
  try {
    // Create and resume within the user's tap.
    context = new Context()
    await context.resume()

    const tone = context.createOscillator()
    const volume = context.createGain()
    const output = context.createGain()
    const start = context.currentTime
    playback = { context, output }

    tone.frequency.value = 220
    output.gain.value = muted ? 0 : 1
    volume.gain.setValueAtTime(0, start)
    volume.gain.linearRampToValueAtTime(0.08, start + 1.2)
    volume.gain.linearRampToValueAtTime(0, start + 2)
    tone.connect(volume).connect(output).connect(context.destination)
    tone.onended = () => {
      if (playback?.context === context) playback = undefined
      void context?.close().catch(() => {})
    }
    tone.start(start)
    tone.stop(start + 2)
  } catch {
    if (playback?.context === context) playback = undefined
    await context?.close().catch(() => {})
  }
}
